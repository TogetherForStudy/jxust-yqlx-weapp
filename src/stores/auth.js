import { defineStore } from 'pinia'
import Taro from '@tarojs/taro'
import { showNativeModal } from '../utils/modal'
import { authAPI, userAPI } from '../api'
import { getSafeErrorMessage, isTechnicalErrorMessage } from '../utils/errorMessage'
import { clearCredentials, readCredentials, saveCredentials } from '../utils/authStorage'

const STORAGE_KEYS = {
  userInfo: 'userInfo',
  features: 'userFeatures'
}

// 两枚凭据均留在认证模块内，避免被 Pinia 状态快照持久化。
let credentials = null
let restoring = null

export function getAccessToken() {
  return credentials?.token || null
}

const normalizeTimestampToMs = (timestamp) => {
  if (timestamp === null || timestamp === undefined || timestamp === '') {
    return null
  }

  const numericTimestamp = Number(timestamp)
  if (Number.isNaN(numericTimestamp) || numericTimestamp <= 0) {
    return null
  }

  return numericTimestamp > 1e12 ? numericTimestamp : numericTimestamp * 1000
}

let ongoingRefresh = null
const DEFAULT_AUTH_EXPIRED_TITLE = '请重新登录'

const normalizeExpireTokenTitle = (title) => {
  const normalizedTitle = typeof title === 'string' ? title.trim() : ''

  if (!normalizedTitle || isTechnicalErrorMessage(normalizedTitle)) {
    return DEFAULT_AUTH_EXPIRED_TITLE
  }

  return normalizedTitle
}

// 续签凭据不经过 Pinia action 的参数或返回值，避免被调试插件记录。
async function applyCredentials(store, result, renewing = false) {
  const { token, refresh_token: refreshToken, access_token_expires_at: accessTokenExpiresAt, user_info: userInfo } = result
  if (!renewing) {
    store.sessionVersion++
    clearCredentials()
    store.features = []
    store.featuresLoaded = false
  }
  const version = store.sessionVersion
  credentials = { userId: userInfo.id, token, refreshToken, accessTokenExpiresAt }
  store.userInfo = userInfo
  store.isLoggedIn = true
  try {
    if (!renewing) Taro.removeStorageSync(STORAGE_KEYS.features)
    Taro.setStorageSync(STORAGE_KEYS.userInfo, userInfo)
  } catch {
    console.warn('保存用户信息失败')
  }
  await saveCredentials(credentials)
  if (version !== store.sessionVersion) throw new Error('登录状态已变化')
}

export const useAuthStore = defineStore('auth', {
  state: () => ({
    userInfo: null,
    isLoggedIn: false,
    sessionVersion: 0,
    loginDestination: '',
    // 内测/灰度功能开关列表，来自 /api/v0/user/features
    features: [],
    featuresLoaded: false
  }),

  getters: {
    userId: (state) => {
      return state.userInfo?.id
    },

    userClass: (state) => {
      return state.userInfo?.class_id
    },

    hasFeature: (state) => (featureKey) => {
      return state.features.includes(featureKey)
    }
  },

  actions: {
    // 同步恢复账号信息，保留首页和离线课表的初始化顺序。发请求前等待凭据解密。
    initAuth() {
      if (restoring) return restoring
      const version = this.sessionVersion
      try {
        const userInfo = Taro.getStorageSync(STORAGE_KEYS.userInfo)
        if (!userInfo?.id) {
          clearCredentials()
          return
        }
        const features = Taro.getStorageSync(STORAGE_KEYS.features)
        this.userInfo = userInfo
        this.isLoggedIn = true
        this.features = Array.isArray(features) ? features : []
        this.featuresLoaded = Array.isArray(features)
        restoring = readCredentials(userInfo.id).then(pair => {
          if (version !== this.sessionVersion) return
          if (!pair) throw new Error('登录凭据不可用')
          credentials = pair
        }).catch(() => {
          if (version === this.sessionVersion) this.expireToken({ showToast: false, navigate: false })
        }).finally(() => { restoring = null })
        return restoring
      } catch {
        console.warn('初始化认证状态失败')
        this.clearAuthState()
        clearCredentials()
      }
    },

    waitForCredentials() {
      return restoring
    },

    canRefresh() {
      return Boolean(credentials?.refreshToken)
    },

    // 微信登录
    async wechatLogin() {
      if (restoring) await restoring
      const version = this.sessionVersion
      try {
        // 获取微信登录code
        const { code } = await Taro.login()
        if (!code) {
          throw new Error('获取微信登录code失败')
        }

        // 调用后端登录接口
        const result = await authAPI.wechatLogin(code)
        if (version !== this.sessionVersion) throw new Error('登录状态已变化')
        if (!result?.token || !result.refresh_token || !result.user_info?.id) {
          throw new Error('登录响应数据异常')
        }
        await applyCredentials(this, result)
        Taro.showToast({ title: '登录成功', icon: 'success' })
        return result.user_info
      } catch (error) {
        await showNativeModal({
          title: '登录失败',
          content: getSafeErrorMessage(error, '登录失败，请稍后重试'),
          showCancel: false,
          confirmText: '知道了'
        })

        throw error
      }
    },

    clearAuthState() {
      this.sessionVersion++
      credentials = null
      this.userInfo = null
      this.isLoggedIn = false
      this.features = []
      this.featuresLoaded = false
    },

    clearAuthStorage() {
      clearCredentials()
      Taro.removeStorageSync(STORAGE_KEYS.userInfo)
      Taro.removeStorageSync(STORAGE_KEYS.features)
    },

    isAccessTokenExpiringSoon(bufferMs = 60 * 1000) {
      const expiresAtMs = normalizeTimestampToMs(credentials?.accessTokenExpiresAt)
      if (!credentials?.refreshToken || !expiresAtMs) {
        return false
      }

      return expiresAtMs - Date.now() <= bufferMs
    },

    async refreshAccessToken(options = {}) {
      const {
        silent = true,
        force = false
      } = options

      if (!credentials?.refreshToken) {
        throw new Error('缺少刷新令牌，请重新登录')
      }

      if (!force && !this.isAccessTokenExpiringSoon()) {
        return
      }

      const version = this.sessionVersion
      if (ongoingRefresh?.version === version) {
        return ongoingRefresh.promise
      }

      const currentRefreshToken = credentials.refreshToken
      const promise = (async () => {
        const result = await authAPI.refresh(currentRefreshToken, { silent })
        if (version !== this.sessionVersion || currentRefreshToken !== credentials?.refreshToken) {
          throw new Error('登录状态已变化')
        }
        if (!result?.token || !result.refresh_token || !result.user_info?.id || result.user_info.id !== this.userId) {
          throw new Error('刷新登录态失败')
        }

        await applyCredentials(this, result, true)
      })()

      ongoingRefresh = { version, promise }
      try {
        return await promise
      } finally {
        if (ongoingRefresh?.promise === promise) ongoingRefresh = null
      }
    },

    async ensureValidAccessToken(bufferMs = 60 * 1000) {
      if (this.isAccessTokenExpiringSoon(bufferMs)) {
        await this.refreshAccessToken({ silent: true, force: true })
      }
    },

    // 退出登录
    async logout(options = {}) {
      const {
        remote = true,
        showToast = true
      } = options

      const version = this.sessionVersion
      if (restoring) await restoring
      if (version !== this.sessionVersion) return
      const accessToken = getAccessToken()

      this.clearAuthState()
      this.clearAuthStorage()

      if (showToast) {
        Taro.showToast({
          title: '已退出登录',
          icon: 'success'
        })
      }

      try {
        if (remote && accessToken) {
          authAPI.logout({
            authToken: accessToken,
            silent: true
          }).catch(() => {
            console.warn('服务端退出登录失败')
          })
        }
      } catch {
        console.warn('服务端退出登录失败')
      }
    },

    expireToken(options = {}) {
      const normalizedOptions = typeof options === 'string'
        ? { title: options }
        : options

      const {
        title = DEFAULT_AUTH_EXPIRED_TITLE,
        showToast = true,
        navigate = true
      } = normalizedOptions
      const safeTitle = normalizeExpireTokenTitle(title)

      if (!this.isLoggedIn && !credentials) {
        return
      }

      this.clearAuthState()

      try {
        this.clearAuthStorage()

        if (showToast) {
          Taro.showToast({
            title: safeTitle,
            icon: 'error'
          })
        }

        if (navigate) {
          Taro.navigateTo({ url: '/pages/login/index' })
        }
      } catch {
        console.warn('清理过期登录状态失败')
      }
    },

    // 绑定接口或课表接口已返回的班级，仅同步本机登录信息。
    setBoundClass(classId) {
      this.userInfo = { ...this.userInfo, class_id: classId }
      try {
        Taro.setStorageSync(STORAGE_KEYS.userInfo, this.userInfo)
      } catch (error) {
        console.error('保存班级信息失败:', error)
      }
    },

    // 更新用户信息
    async updateUserInfo(data) {
      try {
        await userAPI.updateProfile(data)

        // 更新本地用户信息
        const updatedUserInfo = { ...this.userInfo, ...data }
        this.userInfo = updatedUserInfo
        Taro.setStorageSync(STORAGE_KEYS.userInfo, updatedUserInfo)

        Taro.showToast({
          title: '更新成功',
          icon: 'success'
        })

        return updatedUserInfo
      } catch (error) {
        console.error('更新用户信息失败:', error)
        throw error
      }
    },

    // 获取最新用户信息
    async fetchUserInfo(options = {}) {
      const currentUserId = this.userId
      try {
        const userInfo = await userAPI.getProfile(options)
        if (!this.isLoggedIn || (currentUserId != null && this.userId !== currentUserId)) {
          return this.userInfo
        }
        this.userInfo = userInfo
        Taro.setStorageSync(STORAGE_KEYS.userInfo, userInfo)
        return userInfo
      } catch (error) {
        console.error('获取用户信息失败:', error)
        throw error
      }
    },

    // 拉取当前用户的内测/灰度功能开关列表
    // 失败时保留上一次结果，避免网络抖动把内测功能误判为不可用
    async fetchFeatures() {
      if (!this.isLoggedIn) {
        this.features = []
        this.featuresLoaded = false
        return []
      }

      const version = this.sessionVersion
      try {
        const res = await userAPI.getFeatures()
        if (version !== this.sessionVersion) return this.features
        const list = Array.isArray(res?.features) ? res.features : []
        this.features = list
        this.featuresLoaded = true
        Taro.setStorageSync(STORAGE_KEYS.features, list)
        return list
      } catch (error) {
        console.error('获取功能开关失败:', error)
        return this.features
      }
    },

    // 检查是否需要登录
    requireAuth(destination = '') {
      if (!this.isLoggedIn) {
        // 目标仅由应用内的入口指定，取消登录时随页面清除。
        this.loginDestination = destination
        Taro.navigateTo({
          url: '/pages/login/index',
          fail: () => { this.loginDestination = '' }
        })
        return false
      }
      return true
    }
  }
})
