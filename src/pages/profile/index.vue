<!-- eslint-disable vue/multi-word-component-names -->
<template>
  <page-meta
    :page-style="themeStore.pageStyle"
    :background-color="themeStore.nativeTheme.pageBg"
    :background-text-style="themeStore.nativeTheme.backgroundTextStyle"
  />
  <view class="min-h-screen bg-page flex flex-col justify-between text-fg" :class="[themeStore.rootClass]">
    <!-- 主要内容区域 -->
    <view>
      <!-- 用户信息头部 -->
      <view
        class="px-4 pt-4"
        :class="[authStore.isLoggedIn ? 'pb-5' : 'pb-2 active:opacity-75']"
        @tap="!authStore.isLoggedIn && goToLogin()"
      >
        <view class="flex items-center gap-3">
          <image
            v-if="authStore.isLoggedIn && userInfo?.avatar"
            :src="userInfo.avatar"
            mode="aspectFill"
            class="w-12 h-12 rounded-full bg-surface-muted shrink-0"
          />
          <view
            v-else-if="authStore.isLoggedIn && avatarText"
            class="w-12 h-12 rounded-full bg-brand-soft text-brand flex items-center justify-center shrink-0 text-lg font-semibold"
          >
            <text class="leading-none">{{ avatarText }}</text>
          </view>
          <view v-else class="w-12 h-12 rounded-full bg-surface-muted flex items-center justify-center shrink-0">
            <text class="i-lucide-user text-fg-subtle w-6 h-6"></text>
          </view>

          <view v-if="!authStore.isLoggedIn" class="min-w-0 flex-1">
            <text class="text-fg text-xl font-semibold block truncate">未登录</text>
            <text class="text-fg-subtle text-sm block mt-0.5">点击登录查看更多</text>
          </view>
          <view v-else class="min-w-0 flex-1">
            <text class="text-fg text-xl font-semibold block truncate">
              {{ userInfo?.nickname || '江理一起来学' }}
            </text>
          </view>

          <text v-if="!authStore.isLoggedIn" class="i-lucide-chevron-right w-4 h-4 text-fg-subtle shrink-0"></text>
        </view>
      </view>

      <!-- 个人信息卡片 -->
      <view v-if="authStore.isLoggedIn" class="px-4">
        <view class="bg-surface rounded-xl p-4 shadow-sm mb-4">
          <view class="flex flex-col gap-3">
            <view
              class="flex justify-between items-center gap-3"
              :class="userInfo?.id ? 'active:opacity-70' : ''"
              @tap="copyUserId"
            >
              <text class="text-fg-muted shrink-0">账号</text>
              <view class="flex items-center gap-1.5 min-w-0">
                <text class="text-fg tabular-nums truncate">{{ userInfo?.id ?? '无' }}</text>
                <text v-if="userInfo?.id" class="i-lucide-copy w-3.5 h-3.5 text-fg-subtle shrink-0"></text>
              </view>
            </view>

            <view
              class="flex justify-between items-center gap-3 active:opacity-70"
              @tap="showLoginDaysProgress"
            >
              <text class="text-fg-muted shrink-0">等级</text>
              <view class="flex items-center gap-1 shrink-0">
                <view class="px-2 py-0.5 rounded-full flex items-center gap-1" :class="roleBadge.class">
                  <text class="w-3.5 h-3.5" :class="roleBadge.icon"></text>
                  <text class="text-xs font-medium">{{ roleBadge.text }}</text>
                </view>
                <text class="i-lucide-chevron-right w-4 h-4 text-fg-subtle shrink-0"></text>
              </view>
            </view>

            <view
              class="flex justify-between items-center gap-3 active:opacity-70"
              @tap="goToBindClass"
            >
              <text class="text-fg-muted shrink-0">班级</text>
              <view class="flex items-center gap-1 min-w-0">
                <text
                  class="truncate"
                  :class="userInfo?.class_id ? 'text-fg' : 'text-brand'"
                >
                  {{ userInfo?.class_id || '去绑定' }}
                </text>
                <text class="i-lucide-chevron-right w-4 h-4 text-fg-subtle shrink-0"></text>
              </view>
            </view>
          </view>
        </view>
      </view>

      <!-- 功能菜单 -->
      <view class="px-4" :class="authStore.isLoggedIn ? '' : 'mt-3'">
        <!-- 我的积分 -->
        <view v-if="authStore.isLoggedIn" class="bg-surface rounded-xl shadow-sm mb-4 overflow-hidden">
          <view
            class="px-4 py-3 text-base flex items-center justify-between active:bg-page"
            @tap="goToMyPoints"
          >
            <view class="flex items-center gap-3">
              <text class="i-lucide-coins w-5 h-5 text-fg-muted shrink-0"></text>
              <text class="text-fg">我的积分</text>
            </view>
            <view class="flex items-center gap-1.5">
              <view
                v-if="!pointsLoaded && pointsLoadFailed"
                class="flex items-center gap-1 text-xs text-fg-subtle py-0.5 px-1.5 rounded active:opacity-70"
                @tap.stop="fetchUserPoints(true)"
              >
                <text class="i-lucide-refresh-cw w-3 h-3"></text>
                <text>重试</text>
              </view>
              <text v-else-if="!pointsLoaded" class="i-lucide-loader-circle w-4 h-4 text-fg-subtle animate-spin"></text>
              <text v-else class="text-fg-muted tabular-nums font-medium">{{ userPoints }}</text>
              <text class="i-lucide-chevron-right w-4 h-4 text-fg-subtle shrink-0"></text>
            </view>
          </view>
        </view>

        <!-- 我的功能 -->
        <view class="bg-surface rounded-xl shadow-sm mb-4 overflow-hidden divide-y divide-line">
          <view
            v-if="showMcpEntry"
            class="px-4 py-3 text-base flex items-center justify-between active:bg-page"
            @tap="goToMcp"
          >
            <view class="flex items-center gap-3">
              <text class="i-lucide-bot w-5 h-5 text-fg-muted shrink-0"></text>
              <text class="text-fg">MCP</text>
            </view>
            <text class="i-lucide-chevron-right w-4 h-4 text-fg-subtle shrink-0"></text>
          </view>

          <view>
            <button
              class="profile-contact-btn px-4 py-3 text-base text-fg"
              hover-class="profile-contact-btn-hover"
              open-type="contact"
            >
              <view class="flex items-center gap-3">
                <text class="i-lucide-headset w-5 h-5 text-fg-muted shrink-0"></text>
                <text class="text-fg">客服反馈</text>
              </view>
              <text class="i-lucide-chevron-right w-4 h-4 text-fg-subtle shrink-0"></text>
            </button>
          </view>

          <view
            class="px-4 py-3 text-base flex items-center justify-between active:bg-page"
            @tap="goToTermsOfService"
          >
            <view class="flex items-center gap-3">
              <text class="i-lucide-file-text w-5 h-5 text-fg-muted shrink-0"></text>
              <text class="text-fg">使用条款</text>
            </view>
            <text class="i-lucide-chevron-right w-4 h-4 text-fg-subtle shrink-0"></text>
          </view>
        </view>

        <!-- 退出登录 / 登录 -->
        <view
          v-if="authStore.isLoggedIn"
          @tap="handleLogout"
          class="w-full text-center bg-surface text-base font-medium text-danger rounded-xl py-3 shadow-sm active:bg-page"
        >
          退出登录
        </view>

        <view
          v-else
          @tap="goToLogin"
          class="w-full text-center bg-brand text-base font-medium text-white rounded-xl py-3 shadow-sm active:opacity-90"
        >
          登录
        </view>
      </view>
    </view>
    <!-- 主要内容区域结束 -->

    <!-- 底部开源项目信息 -->
    <view class="p-4 mt-4">
      <view class="flex flex-col gap-1 justify-center items-center">
        <text class="text-xs text-fg-subtle">
          江理一起来学开源项目{{ appVersion ? ` · v${appVersion}` : '' }}
        </text>
        <text
          class="text-xs text-fg-subtle py-0.5 active:opacity-60"
          @tap="copyRepo('TogetherForStudy/jxust-yqlx-weapp')"
        >
          TogetherForStudy/jxust-yqlx-weapp
        </text>
        <text
          class="text-xs text-fg-subtle py-0.5 active:opacity-60"
          @tap="copyRepo('TogetherForStudy/jxust-yqlx-server')"
        >
          TogetherForStudy/jxust-yqlx-server
        </text>
      </view>
    </view>

    <AppModal v-if="loginDaysModal" sheet title="用户等级" @close="loginDaysModal = false">
      <template #actions>
        <view class="flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium" :class="roleBadge.class">
          <text class="w-3.5 h-3.5" :class="roleBadge.icon"></text>
          <text>{{ roleBadge.text }}</text>
        </view>
      </template>
      <scroll-view :scroll-y="true" :enhanced="true" :show-scrollbar="false" style="max-height: 70vh;">
        <view class="p-4">
          <view v-if="loginDaysLoaded" class="p-4 rounded-xl" :class="activeDaysLeft ? 'bg-brand-soft' : 'bg-success-soft'">
            <view class="flex justify-between items-center gap-3 text-sm">
              <text class="font-medium">近 {{ loginDaysData.pastDays }} 天登录</text>
              <text class="text-xs" :class="activeDaysLeft ? 'text-brand' : 'text-success'">
                {{ activeDaysLeft ? `再登录 ${activeDaysLeft} 天达标` : '活跃登录已达标' }}
              </text>
            </view>
            <view class="flex items-baseline gap-1 mt-2 mb-3">
              <text class="text-3xl leading-tight font-semibold tabular-nums">{{ loginDaysData.loginDays }}</text>
              <text class="text-sm text-fg-muted">天 · 活跃目标 {{ activeTargetDays }} 天</text>
            </view>
            <view class="h-1.5 rounded-full bg-surface overflow-hidden">
              <view
                class="level-progress h-full rounded-full"
                :class="activeDaysLeft ? 'bg-brand' : 'bg-success'"
                :style="{ width: (1 - activeDaysLeft / activeTargetDays) * 100 + '%' }"
              ></view>
            </view>
          </view>
          <view v-else-if="loginDaysLoading" class="py-5 text-center text-sm text-fg-muted">正在加载登录进度…</view>
          <view v-else class="py-5 text-center text-sm text-brand" @tap="fetchLoginDays(true)">登录进度加载失败，点击重试</view>

          <text class="block mt-5 mb-1 font-semibold">等级与权益</text>
          <view
            v-for="(level, index) in levelList"
            :key="level.key"
            class="flex gap-3 py-3"
            :class="{ 'border-t border-line': index > 0 }"
          >
            <view class="w-9 h-9 flex items-center justify-center rounded-full shrink-0" :class="level.badgeClass">
              <text class="w-5 h-5" :class="level.icon"></text>
            </view>
            <view class="flex-1 min-w-0">
              <view class="flex items-center gap-2 mb-1">
                <text class="text-sm font-semibold">{{ level.text }}</text>
                <text v-if="level.isCurrent" class="rounded-full px-2 py-0.5 text-xs text-brand bg-brand-soft">当前等级</text>
              </view>
              <text class="block text-xs leading-relaxed text-fg-muted">{{ level.requirement }}</text>
              <view v-for="(item, i) in level.benefit" :key="i" class="flex items-start gap-1 mt-1.5">
                <text class="i-lucide-check w-3.5 h-3.5 mt-0.5 shrink-0 text-success"></text>
                <text class="flex-1 text-sm">{{ item }}</text>
              </view>
              <text v-if="!level.benefit.length" class="mt-1 block text-xs text-fg-muted">暂无权益</text>
            </view>
          </view>
        </view>
      </scroll-view>
    </AppModal>
  </view>
</template>

<script setup>
import AppModal from '../../components/AppModal.vue'
import { useThemePage } from '../../composables/useThemePage'
import { ref, computed } from 'vue'
import { useAuthStore } from '../../stores/auth'
import Taro from '@tarojs/taro'
import { showNativeModal } from '../../utils/modal'
import { pointsAPI, userAPI } from '../../api/index'
import { FEATURE_KEYS } from '../../utils/constants'
import { DEFAULT_USER_LEVELS, loadUserLevels } from '../../utils/userLevels'

const themeStore = useThemePage()

const authStore = useAuthStore()
const userPoints = ref(0)
const pointsLoaded = ref(false)
const pointsLoadFailed = ref(false)
const loginDaysModal = ref(false)
const loginDaysData = ref({ loginDays: 0, pastDays: 100 })
const loginDaysLoaded = ref(false)
const loginDaysLoading = ref(false)
const activeTargetDays = 25
// 等级体系文案来自系统配置 userLevels，加载失败时回落到内置默认值
const userLevels = ref(DEFAULT_USER_LEVELS)
const LOGIN_DAYS_TTL_MS = 10 * 60 * 1000
const FEATURES_TTL_MS = 5 * 60 * 1000
const PROFILE_TTL_MS = 5 * 60 * 1000
const POINTS_DEBOUNCE_MS = 3 * 1000
let lastFetchedUserId = null
let lastLoginDaysAt = 0
let lastFeaturesAt = 0
let lastProfileAt = 0
let lastPointsAt = 0

// 计算属性
const userInfo = computed(() => authStore.userInfo)

const avatarText = computed(() => {
  const name = (userInfo.value?.nickname || '').trim()
  return name ? Array.from(name)[0] : ''
})

const appVersion = computed(() => {
  try {
    return Taro.getAccountInfoSync()?.miniProgram?.version || ''
  } catch {
    return ''
  }
})

// MCP 处于内测：仅在功能开关已加载且命中白名单时展示入口
const showMcpEntry = computed(() => {
  return authStore.isLoggedIn && authStore.featuresLoaded && authStore.hasFeature(FEATURE_KEYS.BETA_MCP)
})

// 角色标签映射：优先级 admin > operator > user_verified > user_active > user_basic
// 只放标签样式，等级体系文案（名称/权益/获取方式）来自系统配置 userLevels
const roleTagMap = {
  admin: { text: '管理员', class: 'bg-danger-soft text-danger', icon: 'i-lucide-shield-check' },
  operator: { text: '运营', class: 'bg-warning-soft text-warning', icon: 'i-lucide-settings-2' },
  user_verified: { text: '认证用户', class: 'bg-success-soft text-success', icon: 'i-lucide-badge-check' },
  user_active: { text: '活跃用户', class: 'bg-brand-soft text-brand', icon: 'i-lucide-flame' },
  user_basic: { text: '基本用户', class: 'bg-surface-muted text-fg-muted', icon: 'i-lucide-user' }
}

const roleTagPriority = ['admin', 'operator', 'user_verified', 'user_active', 'user_basic']

// 当前角色对应的徽章信息（图标、配色、描述）
const currentRoleKey = computed(() => {
  const roleTags = userInfo.value?.role_tags || []
  for (const tag of roleTagPriority) {
    if (roleTags.includes(tag)) return tag
  }
  return 'user_basic'
})

const roleBadge = computed(() => roleTagMap[currentRoleKey.value])

const activeDaysLeft = computed(() => Math.max(0, activeTargetDays - loginDaysData.value.loginDays))

// 等级体系列表（面向普通用户，不列运营与管理员）
const levelList = computed(() => {
  return userLevels.value.map(level => {
    const style = roleTagMap[level.key] || {}
    return {
      key: level.key,
      text: level.text,
      benefit: level.benefit,
      requirement: level.requirement,
      icon: style.icon || 'i-lucide-user',
      badgeClass: style.class || 'bg-surface-muted text-fg-muted',
      isCurrent: level.key === currentRoleKey.value
    }
  })
})

// 方法
const goToLogin = () => {
  Taro.navigateTo({ url: '/pages/login/index' })
}

const goToMyPoints = () => {
  Taro.navigateTo({ url: '/pages/points/index' })
}

const goToBindClass = () => {
  if (!authStore.requireAuth()) return
  Taro.navigateTo({ url: '/pages/schedule/schedule-bind/index' })
}

const copyUserId = () => {
  const id = userInfo.value?.id
  if (id == null || id === '') return
  Taro.setClipboardData({
    data: String(id),
    success: () => {
      Taro.showToast({
        title: '账号 ID 已复制',
        icon: 'success'
      })
    }
  })
}

const copyRepo = (repo) => {
  Taro.setClipboardData({
    data: `https://github.com/${repo}`,
    success: () => {
      Taro.showToast({
        title: '仓库地址已复制',
        icon: 'success'
      })
    }
  })
}

const handleLogout = () => {
  showNativeModal({
    title: '提示',
    destructive: true,
    content: '确定要退出登录吗？',
    success: (res) => {
      if (res.confirm) {
        authStore.logout()
      }
    }
  })
}

const goToTermsOfService = () => {
  Taro.navigateTo({ url: '/pages/terms-of-service/index' })
}

const goToMcp = () => {
  if (!authStore.requireAuth()) return
  Taro.navigateTo({ url: '/pages/mcp/index' })
}

// 加载等级体系文案（后台配置优先，失败用默认文案）
const fetchUserLevels = async () => {
  const levels = await loadUserLevels()
  userLevels.value = levels
}

// 按 TTL 静默刷新个人资料，确保等级标签、班级等变更及时同步
const fetchProfileIfNeeded = async () => {
  if (!authStore.isLoggedIn) return
  if (Date.now() - lastProfileAt < PROFILE_TTL_MS) return
  const userId = authStore.userId
  lastProfileAt = Date.now()
  try {
    await authStore.fetchUserInfo({ silent: true })
  } catch {
    if (authStore.userId === userId) {
      lastProfileAt = 0
    }
  }
}

// 拉取登录活跃天数：按 userId 隔离 10 分钟 TTL 缓存
const fetchLoginDays = async (force = false) => {
  if (!authStore.isLoggedIn) {
    loginDaysData.value = { loginDays: 0, pastDays: 100 }
    loginDaysLoaded.value = false
    lastLoginDaysAt = 0
    return
  }
  if (!force && loginDaysLoaded.value && Date.now() - lastLoginDaysAt < LOGIN_DAYS_TTL_MS) {
    return
  }
  if (loginDaysLoading.value) return
  const userId = authStore.userId
  loginDaysLoading.value = true
  try {
    const res = await userAPI.getLoginDays()
    if (authStore.userId !== userId) return
    loginDaysData.value = {
      loginDays: res.login_days || 0,
      pastDays: res.past_days || 100
    }
    loginDaysLoaded.value = true
    lastLoginDaysAt = Date.now()
  } catch (error) {
    console.error('获取活跃天数失败:', error)
  } finally {
    if (authStore.userId === userId) loginDaysLoading.value = false
  }
}

// 显示登录活跃度进度
const showLoginDaysProgress = () => {
  loginDaysModal.value = true
  fetchLoginDays()
}

// 获取用户积分（3s 防抖避免极短时间重复进入双发）
const fetchUserPoints = async (force = false) => {
  if (!authStore.isLoggedIn) {
    userPoints.value = 0
    pointsLoaded.value = false
    pointsLoadFailed.value = false
    lastPointsAt = 0
    return
  }
  if (!force && pointsLoaded.value && Date.now() - lastPointsAt < POINTS_DEBOUNCE_MS) {
    return
  }
  if (force) {
    pointsLoadFailed.value = false
  }
  const userId = authStore.userId
  try {
    const res = await pointsAPI.getPoints()
    if (authStore.userId !== userId) return
    userPoints.value = res.points || 0
    pointsLoaded.value = true
    pointsLoadFailed.value = false
    lastPointsAt = Date.now()
  } catch (error) {
    console.error('获取积分失败:', error)
    if (authStore.userId === userId && !pointsLoaded.value) {
      pointsLoadFailed.value = true
    }
  }
}

// 每次页面显示时按 TTL 刷新（tab 页面切换不会触发 onMounted，需用 useDidShow）
Taro.useDidShow(() => {
  const currentUid = authStore.isLoggedIn ? authStore.userId : null
  if (currentUid !== lastFetchedUserId) {
    lastFetchedUserId = currentUid
    lastLoginDaysAt = 0
    lastFeaturesAt = 0
    lastProfileAt = 0
    lastPointsAt = 0
    loginDaysLoaded.value = false
    loginDaysLoading.value = false
    loginDaysModal.value = false
    pointsLoaded.value = false
    pointsLoadFailed.value = false
  }

  fetchProfileIfNeeded()
  fetchUserPoints()
  fetchLoginDays()
  fetchUserLevels()
  if (authStore.isLoggedIn && (!authStore.featuresLoaded || Date.now() - lastFeaturesAt >= FEATURES_TTL_MS)) {
    lastFeaturesAt = Date.now()
    authStore.fetchFeatures()
  }
})

Taro.useShareAppMessage(() => ({
  title: '江理一起来学小程序',
  path: '/pages/home/index'
}))

Taro.useShareTimeline(() => ({
  title: '江理一起来学小程序',
  path: '/pages/home/index'
}))
</script>

<style>
.profile-contact-btn {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  margin: 0;
  border: 0;
  border-radius: 0;
  background: transparent;
  line-height: inherit;
  text-align: left;
  font-weight: normal;
}

.profile-contact-btn::after {
  border: 0;
}

.profile-contact-btn-hover {
  background-color: var(--theme-page) !important;
}
</style>
