/* global wx */
import Taro from '@tarojs/taro'

const CREDENTIALS = 'auth.credentials.v1'
const OLD_KEYS = ['token', 'refreshToken', 'accessTokenExpiresAt']
let revision = 0
let pendingWrite = Promise.resolve()

// 微信基础库 2.21.3 起只有异步存储支持 encrypt。旧环境只保留在内存中。
function supportsEncryption() {
  if (typeof wx === 'undefined') return false
  try {
    const sdk = wx.getAppBaseInfo?.().SDKVersion || wx.getSystemInfoSync?.().SDKVersion
    if (!sdk) return false
    const [major, minor, patch] = sdk.split('.').map(Number)
    return major > 2 || (major === 2 && (minor > 21 || (minor === 21 && patch >= 3)))
  } catch {
    return false
  }
}

function remove(key) {
  try {
    Taro.removeStorageSync(key)
  } catch {
    console.warn('清理登录凭据失败')
  }
}

export function clearCredentials() {
  revision++
  remove(CREDENTIALS)
  OLD_KEYS.forEach(remove)
}

// 同一条记录保存一对凭据。按顺序完成写入，退出或换号时使旧写入失效。
export function saveCredentials(pair) {
  const current = ++revision
  pendingWrite = pendingWrite.then(async () => {
    if (current !== revision) return
    if (!supportsEncryption()) {
      remove(CREDENTIALS)
      return
    }
    try {
      await Taro.setStorage({ key: CREDENTIALS, data: pair, encrypt: true })
      if (current !== revision) remove(CREDENTIALS)
    } catch {
      remove(CREDENTIALS)
      console.warn('加密存储不可用，登录凭据仅在本次运行中有效')
    }
  })
  return pendingWrite
}

export async function readCredentials(userId) {
  const token = Taro.getStorageSync('token')
  const refreshToken = Taro.getStorageSync('refreshToken')
  if (typeof token === 'string' && token) {
    const pair = {
      userId,
      token,
      refreshToken: typeof refreshToken === 'string' ? refreshToken : null,
      accessTokenExpiresAt: Taro.getStorageSync('accessTokenExpiresAt') || null
    }
    clearCredentials()
    await saveCredentials(pair)
    return pair
  }
  if (refreshToken || token) OLD_KEYS.forEach(remove)

  if (!supportsEncryption()) return null
  const { data } = await Taro.getStorage({ key: CREDENTIALS, encrypt: true })
  if (data?.userId !== userId || typeof data.token !== 'string' || !data.token) return null
  if (data.refreshToken != null && typeof data.refreshToken !== 'string') return null
  return data
}
