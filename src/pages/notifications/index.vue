<!-- eslint-disable vue/multi-word-component-names -->
<template>
  <page-meta
    :page-style="themeStore.pageStyle"
    :background-color="themeStore.nativeTheme.pageBg"
    :background-text-style="themeStore.nativeTheme.backgroundTextStyle"
  />
  <view class="h-screen bg-page flex flex-col text-fg" :class="[themeStore.rootClass]">
    <!-- 未登录引导（从分享链接直达时避免直接报错） -->
    <view v-if="!authStore.isLoggedIn" class="flex-1 flex items-center justify-center p-6">
      <view class="bg-surface rounded-2xl shadow-sm p-8 w-full text-center">
        <text class="i-lucide-bell w-12 h-12 text-brand block mx-auto mb-3"></text>
        <text class="text-fg font-medium text-base block">登录后查看信息海洋</text>
        <text class="text-fg-subtle text-xs mt-1.5 block">聚合教务通知、竞赛公告、保研放假与校园动态</text>
        <view
          @tap="goToLogin"
          class="mt-5 bg-brand text-white rounded-xl py-2.5 px-6 inline-flex items-center justify-center active:opacity-90"
        >
          <text class="i-lucide-log-in w-4 h-4 mr-1.5"></text>
          <text class="text-sm font-medium">立即登录</text>
        </view>
      </view>
    </view>

    <template v-else>
      <!-- 顶部固定搜索栏 + 分类筛选 -->
      <view class="relative z-10 bg-surface px-4 pt-3 pb-2.5 border-b border-line shadow-xs shrink-0 flex flex-col gap-2.5">
        <!-- 搜索输入框 -->
        <view class="flex items-center gap-2 bg-surface-muted rounded-lg px-3 h-10">
          <text class="i-lucide-search text-fg-subtle w-4 h-4 shrink-0"></text>
          <input
            v-model="searchKeyword"
            placeholder="搜索标题或正文关键词"
            confirm-type="search"
            class="flex-1 bg-transparent text-sm outline-none h-full"
            @input="onSearchInput"
            @confirm="handleSearchConfirm"
          />
          <view
            v-if="searchKeyword"
            @tap="clearKeyword"
            class="flex h-full items-center px-1 active:opacity-60"
          >
            <text class="i-lucide-x text-fg-subtle w-4 h-4"></text>
          </view>
          <view
            @tap="handleSearchConfirm"
            class="flex h-full items-center pl-2.5 border-l border-line active:opacity-60"
          >
            <text class="text-brand text-sm font-medium leading-none">搜索</text>
          </view>
        </view>

        <!-- 分类横向筛选（支持多选） -->
        <scroll-view
          :scroll-x="true"
          :enhanced="true"
          :show-scrollbar="false"
          class="w-full whitespace-nowrap"
        >
          <view class="inline-flex items-center gap-2">
            <view
              @tap="clearCategoryFilter"
              :class="[
                'h-7 px-3 rounded-full text-xs flex items-center whitespace-nowrap transition-colors',
                selectedCategories.length === 0
                  ? 'bg-brand text-white font-medium'
                  : 'bg-surface-muted text-fg-muted'
              ]"
            >
              <text class="leading-none">全部</text>
            </view>
            <view
              v-for="category in categories"
              :key="category.id"
              @tap="toggleCategory(category.id)"
              :class="[
                'h-7 px-3 rounded-full text-xs flex items-center whitespace-nowrap transition-colors',
                selectedCategories.includes(category.id)
                  ? 'bg-brand text-white font-medium'
                  : 'bg-surface-muted text-fg-muted'
              ]"
            >
              <text class="leading-none">{{ category.name }}</text>
            </view>
          </view>
        </scroll-view>

        <!-- 筛选结果状态条 -->
        <view
          v-if="isSearchMode"
          class="flex items-center justify-between gap-2 pt-0.5 text-xs"
        >
          <view class="min-w-0 flex-1 text-fg-muted truncate">
            <text v-if="isListLoading && displayedNotifications.length === 0">正在筛选通知...</text>
            <text v-else-if="activeListError && displayedNotifications.length === 0">筛选加载失败</text>
            <text v-else>
              共找到 <text class="text-brand font-medium tabular-nums">{{ activeListTotal }}</text> 条
              <text v-if="selectedCategories.length > 1" class="text-fg-subtle">
                · 已选 {{ selectedCategories.length }} 个分类
              </text>
            </text>
          </view>
          <view
            @tap="resetAllFilters"
            class="shrink-0 h-6 px-2 rounded-md text-brand flex items-center active:bg-surface-muted"
          >
            <text class="leading-none">重置筛选</text>
          </view>
        </view>
      </view>

      <!-- 通知列表（支持下拉刷新与触底分页） -->
      <scroll-view
        :scroll-y="true"
        :scroll-top="scrollTop"
        :enhanced="true"
        :show-scrollbar="false"
        :refresher-enabled="true"
        :refresher-triggered="isRefreshing"
        :refresher-background="themeStore.nativeTheme.pageBg"
        :refresher-default-style="themeStore.isDark ? 'white' : 'black'"
        :lower-threshold="100"
        class="flex-1 h-[1px]"
        @refresherrefresh="onPullRefresh"
        @scrolltolower="loadMore"
      >
        <view
          class="p-4 flex flex-col gap-3"
          style="padding-bottom: calc(20px + env(safe-area-inset-bottom));"
        >
          <!-- 首次加载中 -->
          <view
            v-if="isListLoading && displayedNotifications.length === 0"
            class="bg-surface rounded-2xl py-16 text-center shadow-sm"
          >
            <view class="w-6 h-6 border-2 border-brand border-t-transparent rounded-full animate-spin mx-auto mb-2.5"></view>
            <text class="text-fg-muted text-sm block">正在加载信息...</text>
          </view>

          <!-- 加载失败（带重试） -->
          <view
            v-else-if="activeListError && displayedNotifications.length === 0"
            class="bg-surface rounded-2xl p-8 text-center shadow-sm"
          >
            <text class="i-lucide-alert-circle w-10 h-10 text-danger block mx-auto mb-2.5"></text>
            <text class="text-fg font-medium text-sm block">{{ activeListError }}</text>
            <text class="text-fg-subtle text-xs mt-1 block">请检查网络后重试</text>
            <view
              @tap="retryCurrentList"
              class="mt-4 inline-flex items-center gap-1.5 bg-brand text-white px-4 py-2 rounded-xl text-xs font-medium active:opacity-90"
            >
              <text class="i-lucide-refresh-cw w-3.5 h-3.5"></text>
              <text>重新加载</text>
            </view>
          </view>

          <!-- 空状态 -->
          <view
            v-else-if="displayedNotifications.length === 0"
            class="bg-surface rounded-2xl p-8 text-center shadow-sm"
          >
            <text
              :class="[
                isSearchMode ? 'i-lucide-search-x' : 'i-lucide-bell-off',
                'w-10 h-10 text-fg-subtle block mx-auto mb-2.5'
              ]"
            ></text>
            <text class="text-fg-muted text-sm block">
              {{ isSearchMode ? '未找到符合条件的信息' : '暂无信息' }}
            </text>
            <view
              v-if="isSearchMode"
              @tap="resetAllFilters"
              class="mt-4 inline-block px-4 py-1.5 rounded-full bg-brand-soft text-brand text-xs font-medium active:opacity-80"
            >
              清空筛选条件
            </view>
          </view>

          <!-- 通知卡片列表 -->
          <template v-else>
            <view
              v-for="notification in displayedNotifications"
              :key="notification.id"
              class="bg-surface rounded-2xl p-4 shadow-sm flex flex-col gap-2.5 active:opacity-90"
              @tap="goToNotificationDetail(notification)"
            >
              <!-- 标题行 -->
              <view class="flex items-start gap-1.5">
                <view
                  v-if="notification.is_pinned"
                  class="shrink-0 h-5 px-1.5 rounded bg-danger-soft text-danger text-xs font-medium flex items-center gap-0.5"
                >
                  <text class="i-lucide-pin w-3 h-3"></text>
                  <text class="leading-none">置顶</text>
                </view>
                <text class="text-fg font-medium text-base leading-snug flex-1 min-w-0">
                  {{ notification.title }}
                </text>
              </view>

              <!-- 底部元信息 -->
              <view class="flex items-center justify-between gap-2">
                <view class="flex items-center flex-wrap gap-1.5 min-w-0 flex-1">
                  <view
                    v-for="category in (notification.categories || []).slice(0, 2)"
                    :key="category.id"
                    class="h-5 px-2 bg-brand-soft text-brand rounded-md text-xs flex items-center"
                  >
                    <text class="leading-none">{{ category.name }}</text>
                  </view>

                  <view
                    v-if="getScheduleBadge(notification)"
                    :class="[
                      'h-5 px-2 rounded-md text-xs flex items-center gap-1',
                      getScheduleBadge(notification).badgeClass
                    ]"
                  >
                    <text class="i-lucide-calendar w-3 h-3 shrink-0"></text>
                    <text class="leading-none">{{ getScheduleBadge(notification).label }}</text>
                  </view>
                </view>

                <view class="flex items-center gap-3 shrink-0 text-xs text-fg-subtle tabular-nums">
                  <view class="flex items-center gap-1">
                    <text class="i-lucide-eye w-3.5 h-3.5"></text>
                    <text>{{ notification.view_count || 0 }}</text>
                  </view>
                  <text>{{ formatDate(notification.published_at || notification.created_at) }}</text>
                </view>
              </view>
            </view>

            <!-- 底部加载更多 / 失败重试 / 全部加载提示 -->
            <view class="text-center py-2">
              <view
                v-if="isListLoading"
                class="inline-flex items-center gap-2 text-fg-muted text-xs"
              >
                <view class="w-3.5 h-3.5 border-2 border-brand border-t-transparent rounded-full animate-spin"></view>
                <text>正在加载更多...</text>
              </view>
              <view
                v-else-if="activeListError"
                @tap="loadMore"
                class="inline-flex items-center gap-1 text-brand text-xs py-1 px-3 rounded-full active:bg-surface-muted"
              >
                <text class="i-lucide-refresh-cw w-3 h-3"></text>
                <text>加载失败，点此重试</text>
              </view>
              <text
                v-else-if="!hasMoreNotifications"
                class="text-fg-subtle text-xs"
              >
                已加载全部 {{ displayedNotifications.length }} 条
              </text>
            </view>
          </template>
        </view>
      </scroll-view>
    </template>
  </view>
</template>

<script setup>
import { useThemePage } from '../../composables/useThemePage'
import { useAuthStore } from '../../stores/auth'
import { ref, computed, nextTick, onMounted, onBeforeUnmount, watch } from 'vue'
import Taro, { useDidShow, useDidHide } from '@tarojs/taro'
import { useNotificationStore } from '../../stores/notifications'
import { notificationAPI } from '../../api/notification'
import { formatDateTime } from '../../utils/time'

const themeStore = useThemePage()
const authStore = useAuthStore()
const notificationStore = useNotificationStore()
const PAGE_SIZE = 10
const REFRESH_TTL_MS = 60 * 1000

const searchKeyword = ref('')
const selectedCategories = ref([])
const searchTimer = ref(null)
const isFirstLoad = ref(true)
const isSearchPending = ref(false)
const isRefreshing = ref(false)
const scrollTop = ref(0)
let lastRefreshAt = 0

const createPagedListState = () => ({
  items: ref([]),
  currentPage: ref(1),
  totalPages: ref(1),
  totalCount: ref(0),
  isLoading: ref(false),
  error: ref(''),
  requestId: 0,
})

const defaultList = createPagedListState()
const searchList = createPagedListState()

const categories = computed(() => notificationStore.categories)
const isSearchMode = computed(() => {
  return selectedCategories.value.length > 0 || Boolean(searchKeyword.value.trim())
})
const activeList = computed(() => (isSearchMode.value ? searchList : defaultList))
const displayedNotifications = computed(() => activeList.value.items.value)
const activeListTotal = computed(() => activeList.value.totalCount.value)
const activeListError = computed(() => activeList.value.error.value)
const isListLoading = computed(() => {
  return isSearchMode.value
    ? isSearchPending.value || searchList.isLoading.value
    : defaultList.isLoading.value
})
const hasMoreNotifications = computed(() => {
  const list = activeList.value
  return list.currentPage.value < list.totalPages.value
})

const scrollToTop = () => {
  scrollTop.value = scrollTop.value === 0 ? 1 : 0
  nextTick(() => {
    scrollTop.value = 0
  })
}

const clearSearchTimer = () => {
  if (searchTimer.value) {
    clearTimeout(searchTimer.value)
    searchTimer.value = null
  }
}

const resetPagedList = (list) => {
  list.requestId += 1
  list.items.value = []
  list.currentPage.value = 1
  list.totalPages.value = 1
  list.totalCount.value = 0
  list.isLoading.value = false
  list.error.value = ''
}

watch(() => authStore.userId, () => {
  clearSearchTimer()
  resetPagedList(defaultList)
  resetPagedList(searchList)
  lastRefreshAt = 0
}, { flush: 'sync' })

onMounted(async () => {
  if (authStore.isLoggedIn) {
    await initPage()
  }
  isFirstLoad.value = false
})

onBeforeUnmount(() => {
  clearSearchTimer()
  defaultList.requestId += 1
  searchList.requestId += 1
})

useDidShow(async () => {
  if (isFirstLoad.value || !authStore.isLoggedIn) return

  if (defaultList.items.value.length === 0 && !defaultList.isLoading.value && !isSearchMode.value) {
    await initPage()
    return
  }

  if (isSearchPending.value && !searchTimer.value) {
    await applyFilters()
    return
  }

  if (isSearchMode.value) return

  if (
    defaultList.isLoading.value ||
    defaultList.currentPage.value > 1 ||
    Date.now() - lastRefreshAt < REFRESH_TTL_MS
  ) {
    return
  }

  await fetchNotificationPage(defaultList, { page: 1, syncStore: true })
})

useDidHide(() => {
  clearSearchTimer()
})

const initPage = async () => {
  const tasks = [fetchNotificationPage(defaultList, { page: 1, syncStore: true })]
  if (notificationStore.categories.length === 0) {
    tasks.push(notificationStore.fetchCategories().catch(() => {}))
  }
  await Promise.all(tasks)
}

const toggleCategory = (categoryId) => {
  const index = selectedCategories.value.indexOf(categoryId)
  if (index > -1) {
    selectedCategories.value.splice(index, 1)
  } else {
    selectedCategories.value.push(categoryId)
  }
  applyFilters()
}

const clearCategoryFilter = () => {
  if (selectedCategories.value.length === 0) return
  selectedCategories.value = []
  applyFilters()
}

const getSearchParams = () => {
  const params = {}
  const keyword = searchKeyword.value.trim()
  if (keyword) params.keyword = keyword
  if (selectedCategories.value.length > 0) {
    params.categories = [...selectedCategories.value]
  }
  return params
}

const onSearchInput = (e) => {
  const nextKeyword =
    e?.detail?.value !== undefined ? String(e.detail.value) : searchKeyword.value
  searchKeyword.value = nextKeyword
  clearSearchTimer()
  const hasFilter = selectedCategories.value.length > 0 || Boolean(nextKeyword.trim())
  if (!hasFilter) {
    isSearchPending.value = false
    resetPagedList(searchList)
    if (defaultList.items.value.length === 0 && !defaultList.isLoading.value) {
      fetchNotificationPage(defaultList, { page: 1, syncStore: true })
    }
    return
  }
  isSearchPending.value = true
  searchTimer.value = setTimeout(() => {
    applyFilters()
  }, 400)
}

const handleSearchConfirm = (e) => {
  if (e?.detail?.value !== undefined) {
    searchKeyword.value = String(e.detail.value)
  }
  clearSearchTimer()
  applyFilters()
}

const clearKeyword = () => {
  searchKeyword.value = ''
  clearSearchTimer()
  applyFilters()
}

const resetAllFilters = () => {
  clearSearchTimer()
  searchKeyword.value = ''
  selectedCategories.value = []
  isSearchPending.value = false
  resetPagedList(searchList)
  scrollToTop()
  if (defaultList.items.value.length === 0 || defaultList.error.value) {
    fetchNotificationPage(defaultList, { page: 1, syncStore: true })
  }
}

const applyFilters = async () => {
  clearSearchTimer()
  scrollToTop()
  if (!isSearchMode.value) {
    isSearchPending.value = false
    resetPagedList(searchList)
    if (defaultList.items.value.length === 0 || defaultList.error.value) {
      await fetchNotificationPage(defaultList, { page: 1, syncStore: true })
    }
    return
  }

  isSearchPending.value = true
  resetPagedList(searchList)
  await fetchNotificationPage(searchList, {
    page: 1,
    extraParams: getSearchParams(),
    onBefore: () => {
      isSearchPending.value = false
    },
  })
}

const fetchNotificationPage = async (
  list,
  { page = 1, extraParams = {}, onBefore, syncStore = false } = {}
) => {
  const requestId = ++list.requestId

  onBefore?.()
  list.isLoading.value = true
  list.error.value = ''

  try {
    const result = await notificationAPI.getNotifications(
      {
        page,
        size: PAGE_SIZE,
        status: 3,
        ...extraParams,
      },
      { silent: true }
    )

    if (requestId !== list.requestId) return

    const items = result.data || []
    if (page === 1) {
      list.items.value = items
      if (syncStore) {
        notificationStore.setHomeNotifications(items)
        lastRefreshAt = Date.now()
      }
    } else {
      list.items.value.push(...items)
    }

    const total = result.total || 0
    list.totalCount.value = total
    list.totalPages.value = Math.max(1, Math.ceil(total / PAGE_SIZE))
    list.currentPage.value = page
  } catch (error) {
    if (requestId !== list.requestId) return

    if (syncStore && page === 1) lastRefreshAt = 0
    console.error('获取信息列表失败:', error)
    list.error.value = '信息加载失败'
  } finally {
    if (requestId === list.requestId) {
      list.isLoading.value = false
    }
  }
}

const onPullRefresh = async () => {
  if (isRefreshing.value) return
  isRefreshing.value = true
  try {
    const tasks = []
    if (notificationStore.categories.length === 0) {
      tasks.push(notificationStore.fetchCategories().catch(() => {}))
    }
    if (isSearchMode.value) {
      tasks.push(
        fetchNotificationPage(searchList, {
          page: 1,
          extraParams: getSearchParams(),
        })
      )
    } else {
      tasks.push(fetchNotificationPage(defaultList, { page: 1, syncStore: true }))
    }
    await Promise.all(tasks)
  } finally {
    isRefreshing.value = false
  }
}

const retryCurrentList = () => {
  if (isSearchMode.value) {
    fetchNotificationPage(searchList, {
      page: 1,
      extraParams: getSearchParams(),
    })
  } else {
    initPage()
  }
}

const loadMore = async () => {
  if (isSearchMode.value) {
    if (searchList.isLoading.value || !hasMoreNotifications.value) return
    await fetchNotificationPage(searchList, {
      page: searchList.currentPage.value + 1,
      extraParams: getSearchParams(),
    })
    return
  }

  if (defaultList.isLoading.value || !hasMoreNotifications.value) return
  await fetchNotificationPage(defaultList, {
    page: defaultList.currentPage.value + 1,
  })
}

const goToNotificationDetail = (notification) => {
  const preloadData = {
    id: notification.id,
    title: notification.title,
    categories: notification.categories || [],
    view_count: notification.view_count || 0,
    created_at: notification.created_at,
    published_at: notification.published_at,
    publisher: notification.publisher,
    schedule: notification.schedule,
  }
  const encodedData = encodeURIComponent(JSON.stringify(preloadData))
  Taro.navigateTo({
    url: `/pages/notifications/detail/index?id=${notification.id}&preloadData=${encodedData}`,
  })
}

const goToLogin = () => {
  Taro.navigateTo({ url: '/pages/login/index' })
}

const parseDateSafe = (value) => {
  if (!value) return null
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value
  const raw = String(value).trim()
  let d = new Date(raw)
  if (Number.isNaN(d.getTime())) {
    d = new Date(raw.replace(/-/g, '/'))
  }
  return Number.isNaN(d.getTime()) ? null : d
}

const formatDate = (dateString) => {
  const date = parseDateSafe(dateString)
  if (!date) return ''

  const now = new Date()
  const diff = now.getTime() - date.getTime()
  const days = Math.floor(diff / (1000 * 60 * 60 * 24))

  if (days < 0) {
    return formatDateTime(date, 'yyyy-MM-dd HH:mm')
  }
  if (days === 0) {
    const hours = Math.floor(diff / (1000 * 60 * 60))
    if (hours === 0) {
      const minutes = Math.floor(diff / (1000 * 60))
      return minutes <= 0 ? '刚刚' : `${minutes}分钟前`
    }
    return `${hours}小时前`
  }
  if (days === 1) return '昨天'
  if (days < 7) return `${days}天前`
  return formatDateTime(date, 'yyyy-MM-dd HH:mm')
}

const getTimeSlotStatus = (timeSlot) => {
  if (!timeSlot || !timeSlot.start_date) return 'upcoming'
  const now = new Date()
  const currentDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
  const currentTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`

  const startDate = timeSlot.start_date
  const endDate = timeSlot.end_date || timeSlot.start_date

  if (currentDate < startDate) return 'upcoming'
  if (currentDate > endDate) return 'ended'
  if (timeSlot.is_all_day) return 'active'

  const startTime = timeSlot.start_time || '00:00'
  const endTime = timeSlot.end_time || '23:59'

  if (startDate === endDate) {
    if (currentTime < startTime) return 'upcoming'
    if (currentTime > endTime) return 'ended'
    return 'active'
  }
  if (currentDate === startDate) return currentTime >= startTime ? 'active' : 'upcoming'
  if (currentDate === endDate) return currentTime <= endTime ? 'active' : 'ended'
  return 'active'
}

const getScheduleBadge = (notification) => {
  const slots = notification?.schedule?.time_slots
  if (!Array.isArray(slots) || slots.length === 0) return null

  const statuses = slots.map(getTimeSlotStatus)
  if (statuses.includes('active')) {
    return { label: '日程进行中', badgeClass: 'bg-success-soft text-success' }
  }
  if (statuses.includes('upcoming')) {
    return { label: '含日程', badgeClass: 'bg-warning-soft text-warning' }
  }
  return { label: '日程已结束', badgeClass: 'bg-surface-muted text-fg-subtle' }
}

Taro.useShareAppMessage(() => ({
  title: '江理一起来学信息海洋',
  path: '/pages/notifications/index',
}))

Taro.useShareTimeline(() => ({
  title: '江理一起来学信息海洋',
}))
</script>
