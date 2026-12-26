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
    <view class="flex items-center gap-2">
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

    <!-- 当前绑定状态概览 -->
    <view v-if="authStore.userClass || (!hasClassUpdateAllPermission && bindCountLoaded)" class="bg-surface rounded-xl px-4 py-3 shadow-sm flex flex-col gap-2.5">
      <view v-if="authStore.userClass" class="flex items-center justify-between gap-3">
        <view class="flex items-center gap-2 min-w-0">
          <text class="i-lucide-graduation-cap w-4 h-4 text-brand shrink-0"></text>
          <text class="text-xs text-fg-muted shrink-0">当前班级</text>
          <text class="text-sm font-semibold text-fg truncate">{{ authStore.userClass }}</text>
        </view>
        <view
          v-if="!hasClassUpdateAllPermission && bindCountLoaded"
          class="text-xs px-2 py-0.5 rounded-full shrink-0 tabular-nums"
          :class="bindCount >= 2 ? 'bg-warning-soft text-warning' : 'bg-surface-muted text-fg-muted'"
        >
          已绑定 {{ bindCount }}/2 次
        </view>
      </view>

      <view
        v-else-if="!hasClassUpdateAllPermission && bindCountLoaded"
        class="flex items-center justify-between gap-2 text-xs text-fg-muted"
      >
        <text>基础用户可绑定 2 次，活跃用户不限次数</text>
        <text class="tabular-nums font-medium shrink-0">{{ bindCount }}/2</text>
      </view>

      <view
        v-if="!hasClassUpdateAllPermission && bindCountLoaded && bindCount >= 2"
        class="text-xs text-warning leading-relaxed"
      >
        已达基础用户 2 次绑定上限，升级为活跃用户后可不限次数切换班级。
      </view>
    </view>

    <!-- 加载中 -->
    <view v-if="isLoading && searchResults.length === 0" class="bg-surface rounded-xl shadow-sm py-12 flex flex-col items-center justify-center gap-2">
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
        点击重试
      </view>
    </view>

    <!-- 搜索结果 -->
    <view v-else-if="searchResults.length > 0" class="bg-surface rounded-xl shadow-sm overflow-hidden">
      <view class="px-4 py-3 border-b border-line flex items-center justify-between">
        <text class="text-sm font-medium text-fg">搜索结果</text>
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
              <text
                v-if="classItem.class_id === authStore.userClass"
                class="text-xs px-2 py-0.5 rounded-full bg-brand-soft text-brand shrink-0"
              >
                当前
              </text>
            </view>
            <text v-if="classItem.semester" class="text-xs text-fg-muted mt-1 block">{{ classItem.semester }}</text>
          </view>
          <text class="text-brand text-sm font-medium shrink-0">
            {{ classItem.class_id === authStore.userClass ? '重选' : '选择' }}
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

    <!-- 初始引导 -->
    <view v-else class="bg-surface rounded-xl shadow-sm p-8 flex flex-col items-center text-center">
      <view class="w-12 h-12 rounded-2xl bg-brand-soft text-brand flex items-center justify-center mb-3">
        <text class="i-lucide-search w-6 h-6"></text>
      </view>
      <text class="text-sm font-medium text-fg">输入班级关键词快速查找</text>
      <text class="text-xs text-fg-subtle mt-1">支持年级、专业或班号模糊搜索</text>
    </view>

    <!-- 重置个人课表：仅在用户编辑过当前学期课表时显示 -->
    <view
      v-if="authStore.userInfo?.class_id && scheduleStore.hasPersonalSchedule"
      class="bg-surface rounded-xl p-4 shadow-sm flex items-center justify-between gap-3"
    >
      <view class="flex-1 min-w-0 flex flex-col gap-0.5">
        <text class="text-sm font-medium text-fg">重置当前学期个人课表</text>
        <text class="text-xs text-fg-subtle leading-relaxed">
          恢复为班级初始课表，清除手动编辑内容
        </text>
      </view>
      <view
        @tap="handleResetSchedule"
        class="shrink-0 px-3.5 py-2 rounded-xl bg-danger-soft text-danger text-xs font-medium active:opacity-80"
      >
        重置课表
      </view>
    </view>

    <!-- 确认绑定弹窗 -->
    <AppModal v-if="selectedClass" title="确认绑定班级" :closable="false">
      <view class="p-4 flex flex-col gap-1.5">
        <text class="text-sm text-fg-muted">将课表班级切换为：</text>
        <text class="text-base font-semibold text-fg">{{ selectedClass.class_id }}</text>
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
          :class="isBinding ? 'opacity-60' : 'active:opacity-85'"
        >
          {{ isBinding ? '绑定中...' : '确认绑定' }}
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
import { safeNavigateBack } from '../../../utils/index'

const themeStore = useThemePage()

defineOptions({
  name: 'ScheduleBindPage'
})

const scheduleStore = useScheduleStore()
const authStore = useAuthStore()

// 拥有不限次数绑定班级的角色（与后端 PermissionCourseTableClassUpdateAll 保持一致）
const UNLIMITED_BIND_ROLES = ['admin', 'operator', 'user_verified', 'user_active']

// 绑定次数
const bindCount = ref(0)
const bindCountLoaded = ref(false)

// 判断用户是否拥有不限次数绑定班级权限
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

const fetchBindCount = async () => {
  if (!authStore.isLoggedIn || hasClassUpdateAllPermission.value) return
  try {
    const res = await courseTableAPI.getBindCount()
    bindCount.value = res.bind_count || 0
    bindCountLoaded.value = true
  } catch (error) {
    console.error('获取绑定次数失败:', error)
  }
}

fetchBindCount()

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
    runSearch(val.trim(), 1)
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
  runSearch(keyword, 1)
}

const runSearch = async (keyword, page = 1) => {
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
  selectedClass.value = classItem
}

const cancelSelect = () => {
  if (isBinding.value) return
  selectedClass.value = null
}

const confirmBind = async () => {
  if (!selectedClass.value || isBinding.value) return

  try {
    isBinding.value = true
    await scheduleStore.updateClass(selectedClass.value.class_id)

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
