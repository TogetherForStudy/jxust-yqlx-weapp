<template>
  <page-meta
    :page-style="themeStore.pageStyle"
    :background-color="themeStore.nativeTheme.pageBg"
    :background-text-style="themeStore.nativeTheme.backgroundTextStyle"
  />
  <view
    class="min-h-screen bg-page px-4 pt-4 text-fg box-border flex flex-col gap-3"
    :class="[themeStore.rootClass]"
    :style="{ paddingBottom: 'calc(20px + env(safe-area-inset-bottom))' }"
  >
    <!-- 搜索框 -->
    <view v-if="canSelectClass" class="flex items-center gap-2">
      <view class="flex-1 flex items-center bg-surface rounded-xl px-3 h-10 shadow-sm min-w-0">
        <text class="i-lucide-search text-fg-subtle w-4 h-4 mr-2 shrink-0"></text>
        <input
          :value="searchKeyword"
          placeholder="搜索班级名称（如 25软件1班）"
          class="flex-1 bg-transparent text-sm outline-none h-full min-w-0"
          confirm-type="search"
          @input="handleSearchInput"
          @confirm="handleSearchConfirm"
        />
        <view
          v-if="searchKeyword"
          class="w-6 h-6 flex items-center justify-center rounded-full text-fg-subtle active:opacity-60 shrink-0"
          @tap="clearSearch"
        >
          <text class="i-lucide-x w-3.5 h-3.5"></text>
        </view>
      </view>
      <view
        class="h-10 px-4 rounded-xl bg-brand text-white text-sm font-medium flex items-center justify-center shrink-0 active:opacity-85"
        @tap="triggerSearch"
      >
        <text class="leading-none">搜索</text>
      </view>
    </view>
    <view v-else-if="!bindCountLoaded && !bindCountFailed" class="h-10 rounded-xl bg-surface-muted flex items-center justify-center text-xs text-fg-muted">
      正在查询绑定次数…
    </view>

    <!-- 当前绑定状态概览 -->
    <view v-if="authStore.userClass || showBindCount" class="bg-surface rounded-xl px-4 py-3 shadow-sm flex flex-col gap-2.5">
      <view v-if="authStore.userClass" class="flex items-center justify-between gap-3">
        <view class="flex items-center gap-2 min-w-0">
          <text class="i-lucide-graduation-cap w-4 h-4 text-brand shrink-0"></text>
          <text class="text-xs text-fg-muted shrink-0">当前班级</text>
          <text class="text-sm font-semibold text-fg truncate">{{ authStore.userClass }}</text>
        </view>
        <view
          v-if="showBindCount"
          class="text-xs px-2 py-0.5 rounded-full shrink-0 tabular-nums"
          :class="limitReached ? 'bg-warning-soft text-warning' : 'bg-surface-muted text-fg-muted'"
        >
          已绑定 {{ bindCount }}/{{ bindLimit }} 次
        </view>
      </view>

      <view
        v-else-if="showBindCount"
        class="flex items-center justify-between gap-2 text-xs text-fg-muted"
      >
        <text>基础用户可绑定 {{ bindLimit }} 次，活跃用户不限次数</text>
        <text class="tabular-nums font-medium shrink-0">{{ bindCount }}/{{ bindLimit }}</text>
      </view>

      <view v-if="limitReached" class="flex flex-col gap-3">
        <text class="text-sm text-fg">已达 {{ bindLimit }} 次绑定上限，请将账号发给客服申请重置。</text>
        <view class="flex items-center gap-2 text-sm text-brand" @tap="copyAccount">
          <text>账号 {{ authStore.userId }}</text>
          <text class="i-lucide-copy w-4 h-4"></text>
        </view>
        <button
          open-type="contact"
          class="w-full bg-brand text-white text-sm font-medium rounded-xl py-2.5 leading-snug after:border-0"
          style="border: none;"
          @tap="recordContact"
        >联系客服申请重置</button>
      </view>
    </view>

    <view v-if="bindCountFailed" class="flex items-center justify-between rounded-xl bg-surface p-4 text-sm shadow-sm">
      <text>获取绑定次数失败</text>
      <text class="text-brand font-medium" @tap="fetchBindCount">重试</text>
    </view>
    <!-- 加载中 -->
    <view v-else-if="!canSelectClass"></view>
    <view v-else-if="isLoading && searchResults.length === 0" class="bg-surface rounded-xl shadow-sm py-12 flex flex-col items-center justify-center gap-2">
      <text class="i-lucide-loader-circle w-5 h-5 text-brand animate-spin"></text>
      <text class="text-sm text-fg-muted">正在搜索班级...</text>
    </view>

    <!-- 搜索失败 -->
    <view v-else-if="searchError" class="bg-surface rounded-xl shadow-sm p-8 flex flex-col items-center text-center">
      <text class="i-lucide-wifi-off text-3xl text-fg-subtle mb-2"></text>
      <text class="text-sm text-fg-muted mb-3">班级搜索失败，请检查网络</text>
      <view
        class="px-4 py-1.5 rounded-full bg-brand-soft text-brand text-xs font-medium active:opacity-75"
        @tap="triggerSearch"
      >
        重试
      </view>
    </view>

    <!-- 搜索结果 -->
    <view v-else-if="canSelectClass && searchResults.length > 0" class="bg-surface rounded-xl shadow-sm overflow-hidden">
      <view class="px-4 py-2.5 border-b border-line flex items-center justify-end">
        <text class="text-xs text-fg-subtle tabular-nums">共 {{ totalCount }} 个班级</text>
      </view>

      <view class="divide-y divide-line">
        <view
          v-for="classItem in searchResults"
          :key="classItem.class_id"
          class="px-4 py-3.5 flex items-center justify-between gap-3 active:bg-page"
          @tap="selectClass(classItem)"
        >
          <view class="flex-1 min-w-0">
            <view class="flex items-center gap-2">
              <text class="font-medium text-fg text-base truncate">{{ classItem.class_id }}</text>
            </view>
            <text v-if="classItem.semester" class="text-xs text-fg-muted mt-1 block">{{ classItem.semester }}</text>
          </view>
          <text class="text-brand text-sm font-medium shrink-0">
            {{ classItem.class_id === authStore.userClass ? '当前班级' : '选择' }}
          </text>
        </view>
      </view>

      <!-- 分页控制 -->
      <view v-if="totalPages > 1" class="px-4 py-3 border-t border-line flex items-center justify-center gap-3">
        <view
          @tap="previousPage"
          class="px-3.5 py-1.5 text-xs font-medium rounded-lg"
          :class="currentPage <= 1 || isLoading ? 'bg-surface-muted text-fg-subtle' : 'bg-brand-soft text-brand active:opacity-75'"
        >
          上一页
        </view>
        <text class="text-xs text-fg-muted tabular-nums">
          {{ currentPage }} / {{ totalPages }}
        </text>
        <view
          @tap="nextPage"
          class="px-3.5 py-1.5 text-xs font-medium rounded-lg"
          :class="currentPage >= totalPages || isLoading ? 'bg-surface-muted text-fg-subtle' : 'bg-brand-soft text-brand active:opacity-75'"
        >
          下一页
        </view>
      </view>
    </view>

    <!-- 空状态 -->
    <view v-else-if="hasSearched && searchResults.length === 0" class="bg-surface rounded-xl shadow-sm p-8 flex flex-col items-center text-center">
      <text class="i-lucide-search text-3xl text-fg-subtle mb-2"></text>
      <text class="text-sm font-medium text-fg">没有找到相关班级</text>
      <text class="text-xs text-fg-subtle mt-1">可尝试输入更短的关键词，如专业简称或年级</text>
    </view>

    <!-- 重置个人课表：仅在用户编辑过当前学期课表时显示 -->
    <view
      v-if="authStore.userInfo?.class_id && scheduleStore.hasPersonalSchedule"
      class="bg-surface rounded-xl p-4 shadow-sm flex items-center justify-between gap-3"
    >
      <text class="text-sm font-medium text-fg flex-1 min-w-0">恢复班级初始课表</text>
      <view
        @tap="handleResetSchedule"
        class="shrink-0 px-3.5 py-2 rounded-xl bg-danger-soft text-danger text-xs font-medium active:opacity-80"
      >
        重置
      </view>
    </view>

    <!-- 确认绑定弹窗 -->
    <AppModal v-if="canSelectClass && selectedClass" :closable="false">
      <view class="px-6 pt-6 pb-5 flex flex-col items-center text-center gap-2">
        <text class="text-base font-semibold text-fg">{{ authStore.userClass ? '确认更换班级' : '确认绑定班级' }}</text>
        <view class="flex items-center justify-center gap-2 text-lg font-semibold break-all">
          <template v-if="authStore.userClass">
            <text class="text-fg">{{ authStore.userClass }}</text>
            <text class="text-fg-muted shrink-0">→</text>
          </template>
          <text class="text-brand">{{ selectedClass.class_id }}</text>
        </view>
        <text v-if="refreshingCount" class="text-sm text-fg-muted">正在核对绑定次数…</text>
        <text v-else-if="bindCountFailed" class="text-sm text-danger">绑定次数更新失败</text>
        <text v-else-if="showBindCount" class="text-sm text-fg">
          {{ authStore.userClass ? '更换' : '绑定' }}后剩余 {{ bindLimit - bindCount - 1 }} 次
        </text>
        <text v-else class="text-sm text-fg-muted">绑定次数不限</text>
      </view>
      <template #footer>
        <view
          @tap="cancelSelect"
          class="flex-1 px-4 py-2.5 bg-surface-muted text-fg-muted rounded-xl font-medium text-sm text-center active:bg-line"
        >
          取消
        </view>
        <view
          @tap="confirmBind"
          class="flex-1 px-4 py-2.5 bg-brand text-white rounded-xl font-medium text-sm text-center"
          :class="isBinding || refreshingCount ? 'opacity-60' : 'active:opacity-85'"
        >
          {{ bindCountFailed ? '重新查询' : isBinding ? '绑定中...' : '确认绑定' }}
        </view>
      </template>
    </AppModal>
  </view>
</template>

<script setup>
import AppModal from '../../../components/AppModal.vue'
import { useThemePage } from '../../../composables/useThemePage'
import { ref, computed, onBeforeUnmount } from 'vue'
import Taro from '@tarojs/taro'
import { showNativeModal } from '../../../utils/modal'
import { useScheduleStore } from '../../../stores/schedule'
import { useAuthStore } from '../../../stores/auth'
import { courseTableAPI } from '../../../api/index'
import { BIZ_STATUS_CODES } from '../../../utils/constants'
import { safeNavigateBack } from '../../../utils/index'
import { createSearchTracker } from '../../../utils/telemetry'

const themeStore = useThemePage()

defineOptions({
  name: 'ScheduleBindPage'
})

const scheduleStore = useScheduleStore()
const authStore = useAuthStore()

// 拥有不限次数绑定班级的角色（与后端 PermissionCourseTableClassUpdateAll 保持一致）
const UNLIMITED_BIND_ROLES = ['admin', 'operator', 'user_verified', 'user_active']

// 绑定次数
const bindStatus = ref(null)
const bindCountFailed = ref(false)
const refreshingCount = ref(false)
const bindCountLoaded = computed(() => bindStatus.value !== null && bindStatus.value.session === authStore.sessionVersion)
const bindLimit = 2
const bindCount = computed(() => bindStatus.value?.count ?? 0)
const showBindCount = computed(() => bindCountLoaded.value && !bindStatus.value.unlimited)
const limitReached = computed(() => showBindCount.value && bindCount.value >= bindLimit)
const canSelectClass = computed(() => bindCountLoaded.value && !limitReached.value)

// 旧版接口未返回 unlimited 时才使用本地权限。
const hasClassUpdateAllPermission = computed(() => {
  const userInfo = authStore.userInfo
  if (!userInfo) return false

  if (Array.isArray(userInfo.role_tags)) {
    if (userInfo.role_tags.some((tag) => UNLIMITED_BIND_ROLES.includes(tag))) {
      return true
    }
  }

  const targetPermission = 'coursetable.class.update.all'
  if (Array.isArray(userInfo.permissions)) {
    const matched = userInfo.permissions.some((p) => {
      if (typeof p === 'string') return p === targetPermission
      return p?.permission_tag === targetPermission || p?.name === targetPermission
    })
    if (matched) return true
  }

  if (Array.isArray(userInfo.permission_tags) && userInfo.permission_tags.includes(targetPermission)) {
    return true
  }

  if (Array.isArray(userInfo.features) && userInfo.features.includes(targetPermission)) {
    return true
  }

  return false
})

// 搜索相关
const searchKeyword = ref('')
const searchResults = ref([])
const hasSearched = ref(false)
const searchError = ref(false)
const isLoading = ref(false)

// 分页相关
const currentPage = ref(1)
const totalPages = ref(1)
const totalCount = ref(0)
const pageSize = 10

// 选择班级相关
const selectedClass = ref(null)
const isBinding = ref(false)

// 防抖搜索与请求序号防并发串台
let searchTimer = null
let searchRequestVersion = 0
const searchTracker = createSearchTracker('class')

onBeforeUnmount(() => {
  if (searchTimer) {
    clearTimeout(searchTimer)
    searchTimer = null
  }
})

const clearSearch = () => {
  if (searchTimer) {
    clearTimeout(searchTimer)
    searchTimer = null
  }
  searchRequestVersion++
  searchKeyword.value = ''
  searchResults.value = []
  hasSearched.value = false
  searchError.value = false
  isLoading.value = false
  currentPage.value = 1
  totalPages.value = 1
  totalCount.value = 0
}

let bindRequestVersion = 0

const setBindStatus = (count, unlimited) => {
  bindStatus.value = { count, unlimited, session: authStore.sessionVersion }
  if (limitReached.value) {
    selectedClass.value = null
    clearSearch()
  }
}

const fetchBindCount = async () => {
  if (!authStore.isLoggedIn || isBinding.value) return
  const version = ++bindRequestVersion
  const session = authStore.sessionVersion
  if (!bindCountLoaded.value) {
    bindStatus.value = null
    selectedClass.value = null
    clearSearch()
  }
  refreshingCount.value = true
  bindCountFailed.value = false
  try {
    const res = await courseTableAPI.getBindCount()
    if (version !== bindRequestVersion || session !== authStore.sessionVersion) return
    if (!Number.isInteger(res?.bind_count)) throw new Error('绑定次数无效')
    setBindStatus(res.bind_count, res.unlimited ?? hasClassUpdateAllPermission.value)
  } catch (error) {
    if (version !== bindRequestVersion || session !== authStore.sessionVersion) return
    bindCountFailed.value = true
    console.error('获取绑定次数失败:', error)
  } finally {
    if (version === bindRequestVersion) refreshingCount.value = false
  }
}

let awaitingLogin = false
Taro.useDidShow(() => {
  if (!authStore.isLoggedIn) {
    if (awaitingLogin) {
      safeNavigateBack('/pages/schedule/index', true)
      return
    }
    awaitingLogin = true
    authStore.requireAuth?.()
    return
  }
  awaitingLogin = false
  return fetchBindCount()
})

const copyAccount = () => Taro.setClipboardData({ data: String(authStore.userId) })
const recordContact = async () => {
  if (!limitReached.value) return
  try {
    await courseTableAPI.recordBindLimitContact()
  } catch (error) {
    console.warn('登记绑定上限失败:', error)
  }
}

const handleSearchInput = (e) => {
  const val = e?.detail?.value ?? ''
  searchKeyword.value = val

  if (searchTimer) {
    clearTimeout(searchTimer)
    searchTimer = null
  }

  if (!val.trim()) {
    searchRequestVersion++
    searchResults.value = []
    hasSearched.value = false
    searchError.value = false
    isLoading.value = false
    return
  }

  searchTimer = setTimeout(() => {
    runSearch(val.trim())
  }, 450)
}

const handleSearchConfirm = (e) => {
  const val = e?.detail?.value ?? searchKeyword.value
  searchKeyword.value = val
  triggerSearch()
}

const triggerSearch = () => {
  if (searchTimer) {
    clearTimeout(searchTimer)
    searchTimer = null
  }
  const keyword = searchKeyword.value.trim()
  if (!keyword) {
    Taro.showToast({
      title: '请输入班级关键词',
      icon: 'none'
    })
    return
  }
  runSearch(keyword)
}

const runSearch = async (keyword, targetPage) => {
  if (!canSelectClass.value) return
  const page = targetPage ?? 1
  const version = ++searchRequestVersion
  isLoading.value = true
  searchError.value = false
  try {
    const result = await scheduleStore.searchClass(keyword, page, pageSize)
    if (version !== searchRequestVersion) return
    searchResults.value = result.classes || []
    totalCount.value = result.total || searchResults.value.length
    totalPages.value = Math.max(1, Math.ceil(totalCount.value / pageSize))
    currentPage.value = page
    hasSearched.value = true
    if (targetPage === undefined) {
      searchTracker.query(totalCount.value)
    }
  } catch (error) {
    if (version !== searchRequestVersion) return
    console.error('搜索班级失败:', error)
    searchError.value = true
  } finally {
    if (version === searchRequestVersion) {
      isLoading.value = false
    }
  }
}

const previousPage = () => {
  if (isLoading.value || currentPage.value <= 1) return
  runSearch(searchKeyword.value.trim(), currentPage.value - 1)
}

const nextPage = () => {
  if (isLoading.value || currentPage.value >= totalPages.value) return
  runSearch(searchKeyword.value.trim(), currentPage.value + 1)
}

const selectClass = (classItem) => {
  if (!canSelectClass.value) return
  if (classItem.class_id === authStore.userClass) {
    Taro.showToast({ title: '已绑定该班级', icon: 'none' })
    return
  }
  if (hasSearched.value) searchTracker.click()
  selectedClass.value = classItem
}

const cancelSelect = () => {
  if (isBinding.value) return
  selectedClass.value = null
}

const confirmBind = async () => {
  if (!canSelectClass.value || !selectedClass.value || isBinding.value || refreshingCount.value) return
  if (bindCountFailed.value) return fetchBindCount()

  try {
    isBinding.value = true
    await scheduleStore.updateClass(selectedClass.value.class_id)
    if (!bindCountLoaded.value) return

    Taro.showToast({
      title: '绑定成功',
      icon: 'success'
    })

    selectedClass.value = null
    setTimeout(() => {
      Taro.eventCenter.trigger('reloadSchedule')
      safeNavigateBack('/pages/schedule/index', true)
    }, 800)
  } catch (error) {
    if (!bindCountLoaded.value) return
    if (Number(error?.businessStatusCode) === BIZ_STATUS_CODES.COURSE_TABLE_BIND_LIMIT_REACHED) {
      setBindStatus(bindLimit, false)
      return
    }
    console.error('绑定班级失败:', error)
  } finally {
    isBinding.value = false
  }
}

const handleResetSchedule = () => {
  const currentSemester = scheduleStore.semester

  if (!currentSemester) {
    Taro.showToast({ title: '无学期信息', icon: 'none' })
    return
  }

  showNativeModal({
    title: '重置个人课表',
    content: `确定要重置「${currentSemester}」的课表吗？重置后，当前学期课表将恢复为班级初始课表，手动编辑的内容会被清除。`,
    destructive: true,
    success: async (res) => {
      if (res.confirm) {
        try {
          await scheduleStore.resetPersonalSchedule()
          Taro.showToast({ title: '重置成功', icon: 'success' })
          setTimeout(() => {
            Taro.eventCenter.trigger('reloadSchedule')
            safeNavigateBack('/pages/schedule/index', true)
          }, 800)
        } catch (error) {
          console.error('重置课表失败:', error)
        }
      }
    }
  })
}
</script>

<style scoped>
input:focus {
  outline: none;
}
</style>
