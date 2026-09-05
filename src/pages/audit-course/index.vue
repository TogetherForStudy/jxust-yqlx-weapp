<!-- eslint-disable vue/multi-word-component-names -->
<template>
  <page-meta
    :page-style="themeStore.pageStyle"
    :background-color="themeStore.nativeTheme.pageBg"
    :background-text-style="themeStore.nativeTheme.backgroundTextStyle"
  />
  <view class="h-screen bg-page flex flex-col text-fg relative" :class="[themeStore.rootClass]">
    <view
      v-if="showSuggestions"
      class="absolute inset-0 z-20 bg-overlay"
      @tap="closeSuggestions"
      @touchmove.stop.prevent
    ></view>

    <view class="bg-surface px-4 pt-3 relative z-30 shrink-0 overflow-visible">
      <view class="flex items-center gap-2 bg-surface-muted rounded-lg px-3 py-2 h-10">
        <text class="i-lucide-search text-fg-subtle w-4 h-4"></text>
        <input
          v-model="searchKeyword"
          placeholder="搜索课程名称"
          class="flex-1 bg-transparent outline-none h-full"
          confirm-type="search"
          @input="onSearchInput"
          @confirm="handleSearch"
        />
        <view v-if="searchKeyword" class="flex h-full items-center px-1" @tap="clearSearch">
          <text class="i-lucide-x text-fg-subtle w-4 h-4"></text>
        </view>
        <view class="flex h-full items-center px-1" @tap="handleSearch">
          <text class="text-brand leading-none">搜索</text>
        </view>
      </view>

      <view
        v-if="showSuggestions"
        class="absolute left-4 right-4 top-full z-40 mt-1 bg-surface rounded-lg shadow-lg overflow-hidden"
      >
        <scroll-view :scroll-y="true" style="max-height: 50vh">
          <view
            v-for="name in suggestions"
            :key="name"
            class="flex items-center px-3 py-2.5 border-b border-line last:border-b-0 active:bg-surface-muted"
            @tap.stop="selectSuggestion(name)"
          >
            <text class="i-lucide-search w-4 h-4 text-fg-subtle mr-2 shrink-0"></text>
            <text class="text-sm text-fg truncate">{{ name }}</text>
          </view>
        </scroll-view>
      </view>
    </view>

    <view class="bg-surface px-4 pt-3 pb-3 shadow-sm shrink-0">
      <view class="grid grid-cols-3 gap-2">
        <picker :value="weekIndex" :range="weekLabels" @change="handleWeekChange">
          <view class="bg-surface-muted rounded-lg px-3 py-2">
            <text class="block text-fg-subtle text-xs">周次</text>
            <text class="mt-1 block truncate text-fg text-sm">{{ weekDisplay }}</text>
          </view>
        </picker>
        <picker :value="weekdayIndex" :range="weekdayLabels" @change="handleWeekdayChange">
          <view class="bg-surface-muted rounded-lg px-3 py-2">
            <text class="block text-fg-subtle text-xs">星期</text>
            <text class="mt-1 block truncate text-fg text-sm">{{ weekdayDisplay }}</text>
          </view>
        </picker>
        <picker :value="periodIndex" :range="periodLabels" @change="handlePeriodChange">
          <view class="bg-surface-muted rounded-lg px-3 py-2">
            <text class="block text-fg-subtle text-xs">节次</text>
            <text class="mt-1 block truncate text-fg text-sm">{{ periodDisplay }}</text>
          </view>
        </picker>
      </view>

      <view class="grid grid-cols-2 gap-2 mt-2">
        <picker :value="campusIndex" :range="campusLabels" @change="handleCampusChange">
          <view class="bg-surface-muted rounded-lg px-3 py-2">
            <text class="block text-fg-subtle text-xs">校区</text>
            <text class="mt-1 block truncate text-fg text-sm">{{ campusDisplay }}</text>
          </view>
        </picker>
        <picker :value="buildingIndex" :range="buildingLabels" @change="handleBuildingChange">
          <view class="bg-surface-muted rounded-lg px-3 py-2">
            <text class="block text-fg-subtle text-xs">楼栋</text>
            <text class="mt-1 block truncate text-fg text-sm">{{ buildingDisplay }}</text>
          </view>
        </picker>
      </view>
    </view>

    <view class="flex-1 flex flex-col min-h-0">
      <view v-if="pageLoading" class="flex-1 flex items-center justify-center">
        <text class="text-fg-muted text-sm">加载中...</text>
      </view>

      <view v-else-if="pageError" class="flex-1 p-4">
        <view class="bg-surface rounded-lg p-6 text-center shadow-sm">
          <text class="block text-danger">{{ pageError }}</text>
          <view class="mt-4 inline-flex rounded-full bg-danger-soft px-4 py-2" @tap="reloadPage">
            <text class="text-danger">重新加载</text>
          </view>
        </view>
      </view>

      <scroll-view
        v-else
        :scroll-y="true"
        class="flex-1 h-[1px]"
        enhanced
        :lower-threshold="120"
        @scrolltolower="loadMore"
      >
        <view class="p-4 space-y-3">
          <view class="flex items-center justify-between text-fg-muted">
            <text>{{ listHint }}</text>
            <text v-if="hasSearched">{{ totalCount }} 门</text>
          </view>

          <view v-if="!hasSearched" class="bg-surface rounded-lg p-8 text-center shadow-sm">
            <text class="i-lucide-search text-fg-subtle w-10 h-10 block mx-auto mb-3"></text>
            <text class="text-fg-muted block">输入课程名称后搜索</text>
            <text class="text-fg-subtle text-sm mt-1 block">可按周次、校区缩小范围</text>
          </view>

          <view
            v-else-if="offerings.length === 0"
            class="bg-surface rounded-lg p-8 text-center shadow-sm"
          >
            <text class="i-lucide-search-x text-fg-subtle w-10 h-10 block mx-auto mb-3"></text>
            <text class="text-fg-muted block">未找到「{{ activeKeyword }}」相关课程</text>
            <text class="text-fg-subtle text-sm mt-1 block">试试其他关键词或放宽筛选</text>
          </view>

          <view
            v-for="item in offerings"
            :key="item.id"
            class="bg-surface rounded-lg px-4 py-3 shadow-sm"
          >
            <view class="flex justify-between items-start gap-3">
              <view class="min-w-0 flex-1 flex items-center gap-2">
                <text class="text-fg font-medium leading-6" :user-select="true">{{ item.course_name }}</text>
                <view
                  v-if="item.jwxt_p"
                  class="px-2 rounded-full bg-warning-soft text-warning text-xs leading-5 shrink-0"
                >
                  P
                </view>
              </view>
              <view class="px-2 rounded-full bg-brand-soft text-brand text-xs leading-6 shrink-0">
                {{ item.weekday_name || '未知' }}
              </view>
            </view>

            <view class="mt-2 grid grid-cols-1 gap-1 text-fg-muted">
              <view class="flex items-center min-w-0">
                <text class="i-lucide-clock w-3 h-3 text-fg-subtle mr-1 shrink-0"></text>
                <text class="truncate text-sm">{{ formatOfferingTime(item) }}</text>
              </view>
              <view class="flex items-center min-w-0">
                <text class="i-lucide-user w-3 h-3 text-fg-subtle mr-1 shrink-0"></text>
                <text class="truncate text-sm" :user-select="true">{{ item.teacher_text || '未知教师' }}</text>
              </view>
              <view
                class="flex items-center min-w-0"
                @tap="copyText(item.classroom_name, '教室')"
              >
                <text class="i-lucide-map-pin w-3 h-3 text-fg-subtle mr-1 shrink-0"></text>
                <text class="truncate text-sm">{{ formatClassroomLine(item) }}</text>
              </view>
              <view v-if="item.week_text" class="flex items-center min-w-0">
                <text class="i-lucide-calendar w-3 h-3 text-fg-subtle mr-1 shrink-0"></text>
                <text class="truncate text-sm">{{ item.week_text }}</text>
              </view>
              <view v-if="item.class_names && item.class_names.length" class="flex items-center min-w-0">
                <text class="i-lucide-users w-3 h-3 text-fg-subtle mr-1 shrink-0"></text>
                <text class="truncate text-sm">{{ item.class_names.join('、') }}</text>
              </view>
            </view>
          </view>

          <view v-if="loadingMore" class="text-center py-4">
            <text class="text-fg-muted">加载更多...</text>
          </view>

          <view v-else-if="hasSearched && offerings.length > 0 && !hasMore" class="text-center py-2">
            <text class="text-fg-subtle text-sm">已加载全部</text>
          </view>
        </view>
      </scroll-view>
    </view>
  </view>
</template>

<script setup>
import { useThemePage } from '../../composables/useThemePage'
import {
  copyText,
  formatClassroomLine,
  formatOfferingTime,
  useScheduleIndex,
} from '../../composables/useScheduleIndex'
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import Taro from '@tarojs/taro'
import { scheduleIndexAPI } from '../../api'

const themeStore = useThemePage()
const PAGE_SIZE = 10

const {
  semester,
  weekDisplay,
  weekdayDisplay,
  periodDisplay,
  campusDisplay,
  buildingDisplay,
  weekIndex,
  weekdayIndex,
  periodIndex,
  campusIndex,
  buildingIndex,
  weekLabels,
  weekdayLabels,
  periodLabels,
  campusLabels,
  buildingLabels,
  loadMeta,
  onWeekChange,
  onWeekdayChange,
  onPeriodChange,
  onCampusChange,
  onBuildingChange,
  buildTimeParams,
} = useScheduleIndex({ requireSlot: false })

const searchKeyword = ref('')
const activeKeyword = ref('')
const suggestions = ref([])
const offerings = ref([])
const currentPage = ref(1)
const totalCount = ref(0)
const hasSearched = ref(false)
const pageLoading = ref(false)
const loadingMore = ref(false)
const pageError = ref('')
let suggestTimer = null
let suggestSeq = 0
let fetchSeq = 0

const hasMore = computed(() => offerings.value.length < totalCount.value)
const showSuggestions = computed(() => (
  suggestions.value.length > 0 && Boolean(searchKeyword.value.trim())
))

const listHint = computed(() => {
  if (!hasSearched.value) return '旁听查询'
  return `搜索：${activeKeyword.value}`
})

const showToast = (title) => {
  Taro.showToast({ title, icon: 'none', duration: 2000 })
}

const closeSuggestions = () => {
  suggestSeq += 1
  suggestions.value = []
}

const fetchSuggestions = async (keyword) => {
  if (!semester.value || !keyword) {
    suggestions.value = []
    return
  }

  const seq = ++suggestSeq
  try {
    const result = await scheduleIndexAPI.suggestCourses({
      semester: semester.value,
      keyword,
      size: 8,
    }, { silent: true })
    if (seq !== suggestSeq) return
    if (searchKeyword.value.trim() !== keyword) return
    suggestions.value = Array.isArray(result?.list) ? result.list : []
  } catch (error) {
    if (seq !== suggestSeq) return
    console.error('suggest courses error', error)
    suggestions.value = []
  }
}

const onSearchInput = (event) => {
  searchKeyword.value = event?.detail?.value || ''
  if (suggestTimer) clearTimeout(suggestTimer)
  const keyword = searchKeyword.value.trim()
  if (!keyword) {
    suggestions.value = []
    return
  }
  suggestTimer = setTimeout(() => {
    fetchSuggestions(keyword)
  }, 300)
}

const fetchCourses = async ({ page = 1, append = false } = {}) => {
  const keyword = activeKeyword.value.trim()
  if (!semester.value || !keyword) return

  const seq = append ? fetchSeq : ++fetchSeq

  if (append) {
    loadingMore.value = true
  } else {
    pageLoading.value = true
    pageError.value = ''
  }

  try {
    const result = await scheduleIndexAPI.getAuditCourses({
      semester: semester.value,
      keyword,
      page,
      size: PAGE_SIZE,
      ...buildTimeParams(),
    })

    if (seq !== fetchSeq) return
    const items = Array.isArray(result?.list) ? result.list : []
    offerings.value = append ? [...offerings.value, ...items] : items
    currentPage.value = Number(result?.page) || page
    totalCount.value = Number(result?.total) || offerings.value.length
  } catch (error) {
    if (seq !== fetchSeq) return
    console.error('fetch audit courses error', error)
    if (!append) {
      offerings.value = []
      totalCount.value = 0
      pageError.value = error?.statusMessage || '旁听查询失败，请稍后重试'
    }
  } finally {
    if (seq === fetchSeq) {
      pageLoading.value = false
      loadingMore.value = false
    }
  }
}

const handleSearch = async () => {
  const keyword = searchKeyword.value.trim()
  if (!keyword) {
    showToast('请输入课程名称')
    return
  }

  activeKeyword.value = keyword
  hasSearched.value = true
  suggestions.value = []
  await fetchCourses({ page: 1 })
}

const selectSuggestion = async (name) => {
  searchKeyword.value = name
  suggestions.value = []
  activeKeyword.value = name
  hasSearched.value = true
  await fetchCourses({ page: 1 })
}

const clearSearch = () => {
  searchKeyword.value = ''
  activeKeyword.value = ''
  suggestions.value = []
  offerings.value = []
  totalCount.value = 0
  hasSearched.value = false
  pageError.value = ''
}

const refetchIfSearched = async () => {
  if (!hasSearched.value) return
  await fetchCourses({ page: 1 })
}

const handleWeekChange = async (event) => {
  onWeekChange(event)
  await refetchIfSearched()
}

const handleWeekdayChange = async (event) => {
  onWeekdayChange(event)
  await refetchIfSearched()
}

const handlePeriodChange = async (event) => {
  onPeriodChange(event)
  await refetchIfSearched()
}

const handleCampusChange = async (event) => {
  onCampusChange(event)
  await refetchIfSearched()
}

const handleBuildingChange = async (event) => {
  onBuildingChange(event)
  await refetchIfSearched()
}

const loadMore = async () => {
  if (pageLoading.value || loadingMore.value || !hasMore.value || !hasSearched.value) return
  await fetchCourses({ page: currentPage.value + 1, append: true })
}

const reloadPage = async () => {
  pageError.value = ''
  try {
    await loadMeta()
    if (hasSearched.value) {
      await fetchCourses({ page: 1 })
    }
  } catch (error) {
    pageError.value = error?.statusMessage || '课表信息加载失败'
  }
}

onMounted(async () => {
  try {
    await loadMeta()
  } catch (error) {
    pageError.value = error?.statusMessage || '课表信息加载失败'
  }
})

onBeforeUnmount(() => {
  if (suggestTimer) clearTimeout(suggestTimer)
})

Taro.useShareAppMessage(() => ({
  title: '江理一起来学旁听',
  path: '/pages/audit-course/index',
}))

Taro.useShareTimeline(() => ({
  title: '江理一起来学旁听',
  path: '/pages/audit-course/index',
}))
</script>

<style scoped></style>
