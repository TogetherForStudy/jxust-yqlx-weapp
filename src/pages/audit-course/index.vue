<!-- eslint-disable vue/multi-word-component-names -->
<template>
  <page-meta
    :page-style="themeStore.pageStyle"
    :background-color="themeStore.nativeTheme.pageBg"
    :background-text-style="themeStore.nativeTheme.backgroundTextStyle"
  />
  <view class="h-screen bg-page flex flex-col text-fg relative" :class="[themeStore.rootClass]">
    <view v-if="initialLoading" class="flex-1 flex items-center justify-center">
      <text class="text-fg-muted text-sm">加载中...</text>
    </view>

    <schedule-not-open
      v-else-if="!isSemesterOpen"
      description="当前时间不在学期运行时间内，旁听课程查询暂未开放"
    />

    <view v-else-if="initialError" class="flex-1 flex flex-col items-center justify-center p-6 text-center">
      <text class="text-danger text-sm block">{{ initialError }}</text>
    </view>

    <template v-else>
      <view
        v-if="showSuggestions"
        class="absolute inset-0 z-20 bg-overlay"
        @tap="closeSuggestions"
        @touchmove.stop.prevent
      ></view>

    <view class="bg-surface px-4 pt-3 pb-3 relative z-30 shrink-0 overflow-visible">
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

    <view v-if="hasSearched && !pageLoading && !pageError && offerings.length > 0" class="bg-surface shadow-sm p-2 grid grid-cols-3 shrink-0">
      <view class="flex items-center min-w-0">
        <text class="text-sm font-medium truncate">{{ activeKeyword }}</text>
      </view>

      <view class="flex items-center justify-center">
        <view
          class="i-lucide-chevron-left w-5 h-5 transition-all duration-200"
          :class="{ 'animate-pulse bg-brand rounded-full scale-125': previousWeekAnimate }"
          @tap="previousWeek"
        ></view>
        <view
          class="text-sm font-medium mx-2 transition-all duration-200"
          :class="{ 'animate-pulse  text-brand scale-125': previousWeekAnimate || nextWeekAnimate }"
          @tap="showWeekSelector = true"
        >
          第{{ week }}周
        </view>
        <view
          class="i-lucide-chevron-right w-5 h-5 transition-all duration-200"
          :class="{ 'animate-pulse bg-brand rounded-full scale-125': nextWeekAnimate }"
          @tap="nextWeek"
        ></view>
      </view>

      <view class="flex items-center justify-end">
        <view
          @tap="showWeekend = !showWeekend"
          :class="showWeekend ? 'text-brand' : 'text-fg-muted'"
          class="i-lucide-calendar-days w-4 h-4"
        ></view>
      </view>
    </view>

    <view class="flex-1 flex flex-col min-h-0">
      <view v-if="pageLoading" class="flex-1 flex items-center justify-center">
        <text class="text-fg-muted text-sm">加载中...</text>
      </view>

      <view v-else-if="pageError" class="flex-1 flex flex-col items-center justify-center p-6 text-center">
        <text class="block text-danger text-sm">{{ pageError }}</text>
      </view>

      <view v-else-if="!hasSearched" class="flex-1 p-4">
        <view class="bg-surface rounded-lg p-8 text-center shadow-sm">
          <text class="i-lucide-search text-fg-subtle w-10 h-10 block mx-auto mb-3"></text>
          <text class="text-fg-muted block">输入课程名称后搜索</text>
          <text class="text-fg-subtle text-sm mt-1 block">将按课表维度展示本周开课</text>
        </view>
      </view>

      <view v-else-if="offerings.length === 0" class="flex-1 p-4">
        <view class="bg-surface rounded-lg p-8 text-center shadow-sm">
          <text class="i-lucide-search-x text-fg-subtle w-10 h-10 block mx-auto mb-3"></text>
          <text class="text-fg-muted block">未找到「{{ activeKeyword }}」相关课程</text>
          <text class="text-fg-subtle text-sm mt-1 block">试试其他关键词或从联想中选择</text>
        </view>
      </view>

      <view v-else class="flex-1 overflow-hidden relative">
        <offering-schedule-grid
          :offerings="offerings"
          :week="week"
          :current-week="currentWeek"
          :start-date="startDate"
          :show-weekend="showWeekend"
          :max-weeks="weekCount"
          title-field="course_name"
          color-field="teacher_text"
          :show-teacher="true"
          @course-click="openCourseDetail"
          @change-week="week = $event"
          @swipe-gesture="handleSwipeGesture"
        />

        <view
          v-if="weekOfferings.length === 0"
          class="absolute bottom-6 left-0 right-0 z-20 flex justify-center pointer-events-none"
        >
          <view class="bg-surface-muted text-fg px-4 py-2 rounded-full text-xs shadow-sm">
            第{{ week }}周没有课程
          </view>
        </view>
      </view>
    </view>

    <view v-if="showWeekSelector" class="fixed inset-0 z-50 flex items-center justify-center px-8" :catch-move="true">
      <view class="absolute inset-0 bg-overlay" @tap="showWeekSelector = false"></view>
      <view class="relative bg-surface rounded-lg max-w-xs w-full overflow-hidden">
        <view class="px-4 py-3 border-b border-line shrink-0">
          <view class="text-base font-semibold text-center">选择周数</view>
        </view>
        <scroll-view :scroll-y="true" style="max-height: 296px;">
          <view class="px-4 py-4">
            <view class="grid grid-cols-4 gap-2">
              <view
                v-for="option in weekOptions"
                :key="option.value"
                @tap="selectWeek(option.value)"
                class="rounded-lg bg-surface-muted text-center py-3 active:bg-line text-base"
                :class="{
                  'bg-brand-soft text-brand': option.value === week,
                  'ring-2 ring-blue-600': option.isCurrentWeek
                }"
              >
                {{ option.label }}
              </view>
            </view>
          </view>
        </scroll-view>
      </view>
    </view>

    <view
      v-if="selectedCourse"
      class="fixed inset-0 bg-overlay flex items-center justify-center z-50 p-4"
      :catch-move="true"
      @tap="selectedCourse = null"
    >
      <view
        class="bg-surface rounded-2xl shadow-2xl max-w-sm w-full overflow-hidden"
        style="animation: modal-enter 0.25s cubic-bezier(0.16, 1, 0.3, 1);"
        @tap.stop
      >
        <!-- 头部 -->
        <view class="flex items-center justify-between px-4 py-3 border-b border-line bg-surface shrink-0">
          <text class="font-bold text-fg text-base">课程详情</text>

          <view class="flex items-center gap-1.5 shrink-0">
            <!-- 复制按钮 -->
            <view
              @tap="copyCourseInfo"
              class="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-surface-muted active:bg-line transition-colors cursor-pointer text-xs text-fg-muted"
            >
              <text class="i-lucide-copy text-sm"></text>
              <text>复制</text>
            </view>
            <!-- 关闭按钮 -->
            <view
              @tap="selectedCourse = null"
              class="w-8 h-8 flex items-center justify-center rounded-lg active:bg-surface-muted transition-colors cursor-pointer text-fg-muted"
            >
              <text class="i-lucide-x text-lg"></text>
            </view>
          </view>
        </view>

        <!-- 多课程横向切换胶囊（仅在多门课程时展示） -->
        <view
          v-if="selectedCourse.hasMultipleCourses"
          class="shrink-0 px-4 py-2.5 border-b border-line bg-surface"
        >
          <scroll-view
            :scroll-x="true"
            :show-scrollbar="false"
            :enhanced="true"
            :scroll-into-view="'audit-tab-' + currentCourseIndex"
            class="whitespace-nowrap"
          >
            <view class="inline-flex gap-2 items-center py-0.5">
              <view
                v-for="(item, index) in selectedCourse.allCourses"
                :id="'audit-tab-' + index"
                :key="item.id || index"
                @tap="currentCourseIndex = index"
                class="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full text-xs transition-all cursor-pointer border shrink-0"
                :class="[
                  currentCourseIndex === index
                    ? 'bg-brand text-white border-brand font-medium shadow-xs'
                    : isOfferingInWeek(item.week_text, week)
                      ? 'bg-surface text-fg border-line hover:border-brand/40 active:bg-surface-muted'
                      : 'bg-page text-fg-subtle border-dashed border-line active:bg-surface-muted'
                ]"
              >
                <text class="truncate max-w-[140px]">{{ offeringChipLabel(item) }}</text>
                <text
                  v-if="!isOfferingInWeek(item.week_text, week)"
                  class="text-[10px] scale-90 origin-center opacity-80"
                  :class="currentCourseIndex === index ? 'text-white/80' : 'text-fg-subtle'"
                >
                  (非本周)
                </text>
              </view>
            </view>
          </scroll-view>
        </view>

        <!-- 详情内容区（支持左右滑动手势切换） -->
        <scroll-view
          :scroll-y="true"
          class="shrink"
          style="max-height: 60vh;"
          @touchstart="handleModalTouchStart"
          @touchend="handleModalTouchEnd"
        >
          <view class="px-5 py-4 space-y-4">
            <!-- 课程主标题与状态徽标 -->
            <view class="flex items-start justify-between gap-3">
              <view class="min-w-0 flex-1">
                <view class="flex items-center gap-2">
                  <text class="text-base font-semibold text-fg leading-snug" :user-select="true">
                    {{ currentCourse.course_name }}
                  </text>
                  <view
                    v-if="currentCourse.jwxt_p"
                    class="px-2 rounded-full bg-warning-soft text-warning text-xs leading-5 shrink-0"
                  >
                    P
                  </view>
                </view>
              </view>

              <view
                v-if="currentCourse.week_text"
                class="px-2.5 py-1 rounded-full text-xs font-medium shrink-0 mt-0.5"
                :class="isOfferingInWeek(currentCourse.week_text, week)
                  ? 'bg-success-soft text-success'
                  : 'bg-surface-muted text-fg-muted'"
              >
                {{ isOfferingInWeek(currentCourse.week_text, week) ? '本周有课' : '本周无课' }}
              </view>
            </view>

            <!-- 详细属性列表 -->
            <view class="space-y-3.5">
              <!-- 教室 -->
              <view
                class="flex items-center justify-between active:opacity-75 cursor-pointer py-1"
                @tap="copyText(currentCourse.classroom_name, '教室')"
              >
                <view class="flex items-center gap-2 text-sm text-fg-muted shrink-0">
                  <text class="i-lucide-map-pin text-brand text-base shrink-0"></text>
                  <text>教室</text>
                </view>
                <view class="flex items-center gap-1.5 text-sm text-fg font-medium max-w-[65%] text-right truncate">
                  <text class="truncate">{{ formatClassroomLine(currentCourse) }}</text>
                  <text v-if="currentCourse.classroom_name" class="i-lucide-copy text-xs text-fg-subtle shrink-0"></text>
                </view>
              </view>

              <!-- 教师 -->
              <view
                class="flex items-center justify-between py-1 active:opacity-75 cursor-pointer"
                @tap="copyText(currentCourse.teacher_text, '教师')"
              >
                <view class="flex items-center gap-2 text-sm text-fg-muted shrink-0">
                  <text class="i-lucide-user text-brand text-base shrink-0"></text>
                  <text>教师</text>
                </view>
                <view class="flex items-center gap-1.5 text-sm text-fg font-medium max-w-[65%] text-right truncate">
                  <text class="truncate">{{ currentCourse.teacher_text || '未知教师' }}</text>
                  <text v-if="currentCourse.teacher_text" class="i-lucide-copy text-xs text-fg-subtle shrink-0"></text>
                </view>
              </view>

              <!-- 上课周次 -->
              <view v-if="currentCourse.week_text" class="flex items-center justify-between py-1">
                <view class="flex items-center gap-2 text-sm text-fg-muted shrink-0">
                  <text class="i-lucide-calendar text-brand text-base shrink-0"></text>
                  <text>周次</text>
                </view>
                <view class="text-sm text-fg font-medium max-w-[65%] text-right truncate">
                  {{ currentCourse.week_text }}
                </view>
              </view>

              <!-- 班级 (若存在) -->
              <view
                v-if="currentCourse.class_names && currentCourse.class_names.length"
                class="flex items-center justify-between py-1"
              >
                <view class="flex items-center gap-2 text-sm text-fg-muted shrink-0 mr-2">
                  <text class="i-lucide-users text-brand text-base shrink-0"></text>
                  <text>班级</text>
                </view>
                <scroll-view
                  :scroll-x="true"
                  :show-scrollbar="false"
                  :enhanced="true"
                  class="max-w-[70%] whitespace-nowrap text-right"
                >
                  <text class="inline-block text-sm text-fg font-medium" :user-select="true">
                    {{ currentCourse.class_names.join('、') }}
                  </text>
                </scroll-view>
              </view>

              <!-- 时间 -->
              <view class="flex items-center justify-between py-1">
                <view class="flex items-center gap-2 text-sm text-fg-muted shrink-0">
                  <text class="i-lucide-clock text-brand text-base shrink-0"></text>
                  <text>时间</text>
                </view>
                <view class="text-sm text-fg font-medium text-right">
                  {{ selectedCourse.dayName }} 第{{ selectedCourse.period }}节 ({{ selectedCourse.time }})
                </view>
              </view>
            </view>

            <!-- 滑动提示（多课程时显示） -->
            <view
              v-if="selectedCourse.hasMultipleCourses"
              class="flex items-center justify-center gap-1 pt-2 pb-1 text-xs text-fg-subtle"
            >
              <text class="i-lucide-arrow-left-right text-xs"></text>
              <text>左右滑动快速切换课程</text>
            </view>
          </view>
        </scroll-view>
      </view>
    </view>
    </template>
  </view>
</template>

<script setup>
import { useThemePage } from '../../composables/useThemePage'
import ScheduleNotOpen from '../../components/ScheduleNotOpen.vue'
import {
  copyText,
  fetchAllOfferings,
  formatClassroomLine,
  isOfferingInWeek,
  useScheduleIndex,
} from '../../composables/useScheduleIndex'
import OfferingScheduleGrid from '../../components/OfferingScheduleGrid.vue'
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import Taro from '@tarojs/taro'
import { scheduleIndexAPI } from '../../api'

const themeStore = useThemePage()

const {
  isSemesterOpen,
  checkSemesterStatus,
  meta,
  semester,
  week,
  weekCount,
  currentWeek,
  loadMeta,
} = useScheduleIndex({ requireSlot: false })

const initialLoading = ref(true)
const initialError = ref('')
const searchKeyword = ref('')
const activeKeyword = ref('')
const suggestions = ref([])
const offerings = ref([])
const hasSearched = ref(false)
const pageLoading = ref(false)
const pageError = ref('')
const showWeekend = ref(false)
const showWeekSelector = ref(false)
const selectedCourse = ref(null)
const currentCourseIndex = ref(0)
let suggestTimer = null
let suggestSeq = 0
let fetchSeq = 0

const startDate = computed(() => meta.value?.start_date || '')
const showSuggestions = computed(() => (
  suggestions.value.length > 0 && Boolean(searchKeyword.value.trim())
))

const weekOptions = computed(() => (
  Array.from({ length: weekCount.value }, (_, index) => {
    const value = index + 1
    return {
      value,
      label: `第${value}周`,
      isCurrentWeek: value === currentWeek.value,
    }
  })
))

const weekOfferings = computed(() => (
  offerings.value.filter((item) => isOfferingInWeek(item.week_text, week.value))
))

const currentCourse = computed(() => {
  if (selectedCourse.value?.hasMultipleCourses && selectedCourse.value.allCourses) {
    return selectedCourse.value.allCourses[currentCourseIndex.value] || selectedCourse.value
  }
  return selectedCourse.value || {}
})

const showToast = (title) => {
  Taro.showToast({ title, icon: 'none', duration: 2000 })
}

const cleanTeacher = (t) => {
  if (!t) return ''
  return String(t).trim().replace(/^[A-Za-z0-9]+[,\s，、]\s*/, '').trim() || String(t).trim()
}

const offeringChipLabel = (item) => {
  const teacherName = cleanTeacher(item?.teacher_text) || item?.teacher_text
  return teacherName || item?.course_name || '未排教师'
}

const ensureWeek = () => {
  if (!week.value) {
    week.value = currentWeek.value > 0 ? currentWeek.value : 1
  }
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

const fetchCourseOfferings = async (keyword) => {
  const course = String(keyword || '').trim()
  if (!semester.value || !course) return

  const seq = ++fetchSeq
  pageLoading.value = true
  pageError.value = ''

  try {
    const collected = await fetchAllOfferings(scheduleIndexAPI.getAuditCourses, {
      semester: semester.value,
      keyword: course,
    }, { isStale: () => seq !== fetchSeq })
    if (collected == null || seq !== fetchSeq) return

    offerings.value = collected
    showWeekend.value = collected.some((item) => Number(item.weekday) >= 6)
  } catch (error) {
    if (seq !== fetchSeq) return
    console.error('fetch audit courses error', error)
    offerings.value = []
    pageError.value = error?.statusMessage || '旁听查询失败，请稍后重试'
  } finally {
    if (seq === fetchSeq) pageLoading.value = false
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
  selectedCourse.value = null
  ensureWeek()
  await fetchCourseOfferings(keyword)
}

const selectSuggestion = async (name) => {
  searchKeyword.value = name
  suggestions.value = []
  activeKeyword.value = name
  hasSearched.value = true
  selectedCourse.value = null
  ensureWeek()
  await fetchCourseOfferings(name)
}

const clearSearch = () => {
  searchKeyword.value = ''
  activeKeyword.value = ''
  suggestions.value = []
  offerings.value = []
  hasSearched.value = false
  pageError.value = ''
  selectedCourse.value = null
  showWeekend.value = false
}

// 按钮动画状态
const previousWeekAnimate = ref(false)
const nextWeekAnimate = ref(false)

// 处理手势动画
const handleSwipeGesture = (direction) => {
  if (direction === 'previous') {
    previousWeekAnimate.value = true
    setTimeout(() => {
      previousWeekAnimate.value = false
    }, 200)
  } else if (direction === 'next') {
    nextWeekAnimate.value = true
    setTimeout(() => {
      nextWeekAnimate.value = false
    }, 200)
  }
}

const previousWeek = () => {
  if (week.value > 1) {
    week.value -= 1
    handleSwipeGesture('previous')
  }
}

const nextWeek = () => {
  if (week.value < weekCount.value) {
    week.value += 1
    handleSwipeGesture('next')
  }
}

const selectWeek = (value) => {
  week.value = value
  showWeekSelector.value = false
}

const openCourseDetail = (course) => {
  selectedCourse.value = course
  currentCourseIndex.value = 0
}

const modalTouchStartX = ref(0)
const modalTouchStartY = ref(0)

const handleModalTouchStart = (e) => {
  const touch = e.touches?.[0]
  if (!touch) return
  modalTouchStartX.value = touch.clientX
  modalTouchStartY.value = touch.clientY
}

const handleModalTouchEnd = (e) => {
  const touch = e.changedTouches?.[0]
  const all = selectedCourse.value?.allCourses
  if (!touch || !all || all.length <= 1) return
  const deltaX = touch.clientX - modalTouchStartX.value
  const deltaY = touch.clientY - modalTouchStartY.value

  if (Math.abs(deltaX) > 40 && Math.abs(deltaX) > Math.abs(deltaY) * 1.2) {
    if (deltaX < 0) {
      if (currentCourseIndex.value < all.length - 1) {
        currentCourseIndex.value++
      }
    } else {
      if (currentCourseIndex.value > 0) {
        currentCourseIndex.value--
      }
    }
  }
}

const copyCourseInfo = () => {
  const item = currentCourse.value
  const lines = [
    item.course_name,
    item.teacher_text,
    `${selectedCourse.value?.dayName || ''} 第${selectedCourse.value?.period || ''}节 ${selectedCourse.value?.time || ''}`.trim(),
    formatClassroomLine(item),
    item.week_text,
  ].filter(Boolean)
  copyText(lines.join('\n'), '课程信息')
}

const reloadPage = async () => {
  initialLoading.value = true
  initialError.value = ''
  try {
    const status = await checkSemesterStatus()
    if (!status?.isOpen) {
      initialLoading.value = false
      return
    }
    await loadMeta()
    ensureWeek()
    if (activeKeyword.value) {
      await fetchCourseOfferings(activeKeyword.value)
    }
  } catch (error) {
    initialError.value = error?.statusMessage || error?.message || '课表信息加载失败'
  } finally {
    initialLoading.value = false
  }
}

onMounted(async () => {
  await reloadPage()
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

<style scoped>
@keyframes modal-enter {
  from {
    opacity: 0;
    transform: scale(0.95) translateY(12px);
  }
  to {
    opacity: 1;
    transform: scale(1) translateY(0);
  }
}
</style>
