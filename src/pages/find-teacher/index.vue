<!-- eslint-disable vue/multi-word-component-names -->
<template>
  <page-meta
    :page-style="themeStore.pageStyle"
    :background-color="themeStore.nativeTheme.pageBg"
    :background-text-style="themeStore.nativeTheme.backgroundTextStyle"
  />
  <view class="h-screen bg-page flex flex-col text-fg" :class="[themeStore.rootClass]">
    <!-- 未登录引导 -->
    <view v-if="!authStore.isLoggedIn" class="flex-1 flex items-center justify-center p-6">
      <view class="bg-surface rounded-2xl shadow-sm p-8 w-full text-center">
        <text class="i-lucide-user-search w-12 h-12 text-brand block mx-auto mb-3"></text>
        <text class="text-fg font-medium text-base block">登录后查询教师课表</text>
        <text class="text-fg-subtle text-xs mt-1.5 block">输入教师全名即可查看本学期上课时间与教室</text>
        <view
          @tap="goToLogin"
          class="mt-5 bg-brand text-white rounded-xl py-2.5 px-6 inline-flex items-center justify-center active:opacity-90"
        >
          <text class="i-lucide-log-in w-4 h-4 mr-1.5"></text>
          <text class="text-sm font-medium">立即登录</text>
        </view>
      </view>
    </view>

    <!-- 首次初始化加载 -->
    <view v-else-if="initialLoading" class="flex-1 flex flex-col items-center justify-center gap-2.5">
      <view class="w-6 h-6 border-2 border-brand border-t-transparent rounded-full animate-spin"></view>
      <text class="text-fg-muted text-sm">正在加载课表信息...</text>
    </view>

    <schedule-not-open
      v-else-if="!isSemesterOpen"
      description="当前时间不在学期运行时间内，寻师功能暂未开放"
    />

    <!-- 初始化失败（带重试） -->
    <view v-else-if="initialError" class="flex-1 flex items-center justify-center p-6">
      <view class="bg-surface rounded-2xl shadow-sm p-8 w-full text-center">
        <text class="i-lucide-alert-circle w-11 h-11 text-danger block mx-auto mb-3"></text>
        <text class="text-fg font-medium text-sm block">{{ initialError }}</text>
        <text class="text-fg-subtle text-xs mt-1.5 block">请检查网络后重试</text>
        <view
          @tap="reloadPage"
          class="mt-5 inline-flex items-center gap-1.5 bg-brand text-white px-5 py-2 rounded-xl text-xs font-medium active:opacity-90"
        >
          <text class="i-lucide-refresh-cw w-3.5 h-3.5"></text>
          <text>重新加载</text>
        </view>
      </view>
    </view>

    <template v-else>
      <!-- 搜索栏 -->
      <view
        class="bg-surface px-4 shrink-0"
        :class="showToolbar ? 'pt-3 pb-2' : 'py-3 shadow-sm'"
      >
        <view class="flex items-center gap-2 bg-surface-muted rounded-lg px-3 py-2 h-10">
          <text class="i-lucide-search text-fg-subtle w-4 h-4 shrink-0"></text>
          <input
            v-model="searchKeyword"
            placeholder="请输入教师全名"
            class="flex-1 bg-transparent text-sm outline-none h-full"
            confirm-type="search"
            @confirm="handleSearch"
          />
          <view v-if="searchKeyword" class="flex h-full items-center px-1 active:opacity-60" @tap="clearSearch">
            <text class="i-lucide-x text-fg-subtle w-4 h-4"></text>
          </view>
          <view class="flex h-full items-center pl-2.5 border-l border-line active:opacity-60" @tap="handleSearch">
            <text class="text-brand text-sm font-medium leading-none">搜索</text>
          </view>
        </view>
      </view>

      <!-- 周次与周末切换栏 -->
      <view
        v-if="showToolbar"
        class="bg-surface shadow-sm px-4 pt-1 pb-2.5 flex items-center justify-between gap-2 shrink-0"
      >
        <view class="flex items-center min-w-0 flex-1">
          <text class="text-sm font-medium text-fg truncate">{{ activeTeacher }}</text>
        </view>

        <view class="flex items-center justify-center shrink-0">
          <view
            class="w-7 h-7 flex items-center justify-center rounded-full active:bg-surface-muted transition-transform duration-200"
            :class="[
              week <= 1 ? 'opacity-30 text-fg-subtle' : 'text-fg',
              previousWeekAnimate ? 'text-brand scale-110' : ''
            ]"
            @tap="previousWeek"
          >
            <text class="i-lucide-chevron-left w-4 h-4"></text>
          </view>
          <view
            class="px-2 h-7 flex items-center rounded-lg active:bg-surface-muted transition-colors duration-200"
            :class="{ 'text-brand': previousWeekAnimate || nextWeekAnimate }"
            @tap="showWeekSelector = true"
          >
            <text class="text-sm font-semibold tabular-nums leading-none">第{{ week }}周</text>
          </view>
          <view
            class="w-7 h-7 flex items-center justify-center rounded-full active:bg-surface-muted transition-transform duration-200"
            :class="[
              week >= weekCount ? 'opacity-30 text-fg-subtle' : 'text-fg',
              nextWeekAnimate ? 'text-brand scale-110' : ''
            ]"
            @tap="nextWeek"
          >
            <text class="i-lucide-chevron-right w-4 h-4"></text>
          </view>
        </view>

        <view class="flex items-center justify-end flex-1">
          <view
            @tap="showWeekend = !showWeekend"
            class="h-7 px-2.5 rounded-full text-xs flex items-center gap-1 transition-colors"
            :class="showWeekend ? 'bg-brand-soft text-brand font-medium' : 'bg-surface-muted text-fg-muted active:bg-line'"
          >
            <text class="i-lucide-calendar-days w-3.5 h-3.5"></text>
            <text class="leading-none">周末</text>
          </view>
        </view>
      </view>

      <view class="flex-1 flex flex-col min-h-0">
        <view v-if="pageLoading" class="flex-1 flex flex-col items-center justify-center gap-2.5">
          <view class="w-6 h-6 border-2 border-brand border-t-transparent rounded-full animate-spin"></view>
          <text class="text-fg-muted text-xs">正在查询教师课表...</text>
        </view>

        <view v-else-if="pageError" class="flex-1 p-4">
          <view class="bg-surface rounded-2xl p-8 text-center shadow-sm">
            <text class="i-lucide-alert-circle text-danger w-10 h-10 block mx-auto mb-2.5"></text>
            <text class="block text-fg font-medium text-sm">{{ pageError }}</text>
            <text class="block text-fg-subtle text-xs mt-1">请检查网络后重试</text>
            <view
              @tap="fetchTeacherOfferings(activeTeacher)"
              class="mt-4 inline-flex items-center gap-1.5 bg-brand text-white px-4 py-2 rounded-xl text-xs font-medium active:opacity-90"
            >
              <text class="i-lucide-refresh-cw w-3.5 h-3.5"></text>
              <text>重新查询</text>
            </view>
          </view>
        </view>

        <view v-else-if="!hasSearched" class="flex-1 p-4">
          <view class="bg-surface rounded-2xl p-8 text-center shadow-sm">
            <text class="i-lucide-user-search text-fg-subtle w-10 h-10 block mx-auto mb-3"></text>
            <text class="text-fg-muted text-sm block">请输入教师全名后搜索</text>
            <text class="text-fg-subtle text-xs mt-1.5 block">将按课表维度展示老师本周课程</text>
          </view>
        </view>

        <view v-else-if="offerings.length === 0" class="flex-1 p-4">
          <view class="bg-surface rounded-2xl p-8 text-center shadow-sm">
            <text class="i-lucide-search-x text-fg-subtle w-10 h-10 block mx-auto mb-3"></text>
            <text class="text-fg-muted text-sm block">未找到「{{ activeTeacher }}」的课程</text>
            <text class="text-fg-subtle text-xs mt-1.5 block">请确认教师全名是否准确</text>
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
            @course-click="openCourseDetail"
            @change-week="week = $event"
            @swipe-gesture="handleSwipeGesture"
          />

          <view
            v-if="weekOfferings.length === 0"
            class="absolute left-0 right-0 z-20 flex justify-center pointer-events-none"
            style="bottom: calc(20px + env(safe-area-inset-bottom));"
          >
            <view
              class="pointer-events-auto bg-surface border border-line text-fg px-4 py-2 rounded-full text-xs shadow-md flex items-center gap-2 active:opacity-80"
              @tap="jumpToNearestCourseWeek"
            >
              <text class="text-fg-muted">第{{ week }}周没有课程</text>
              <text v-if="nearestCourseWeek" class="text-brand font-medium">
                去第{{ nearestCourseWeek }}周 →
              </text>
            </view>
          </view>
        </view>
      </view>

      <!-- 周数选择弹窗（圆点标记有课周次） -->
      <AppModal v-if="showWeekSelector" title="选择周数" subtitle="绿点表示该周有课" @close="showWeekSelector = false">
        <scroll-view :scroll-y="true" style="max-height: 310px;">
          <view class="px-4 py-4">
            <view class="grid grid-cols-4 gap-2">
              <view
                v-for="option in weekOptions"
                :key="option.value"
                @tap="selectWeek(option.value)"
                class="relative rounded-xl text-center py-2.5 active:bg-line text-sm font-medium border"
                :class="[
                  option.value === week
                    ? 'bg-brand-soft text-brand border-brand'
                    : option.isCurrentWeek
                      ? 'bg-surface-muted text-fg border-brand'
                      : option.hasCourses
                        ? 'bg-surface-muted text-fg border-transparent'
                        : 'bg-page text-fg-subtle border-transparent'
                ]"
              >
                <text class="tabular-nums">{{ option.label }}</text>
                <view
                  v-if="option.hasCourses"
                  class="w-1.5 h-1.5 rounded-full bg-success mx-auto mt-1"
                ></view>
                <view v-else class="h-1.5 mt-1"></view>
              </view>
            </view>
          </view>
        </scroll-view>
      </AppModal>

      <!-- 课程详情弹窗 -->
      <AppModal v-if="selectedCourse" title="课程详情" @close="selectedCourse = null">
        <template #actions>
          <view
            class="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-surface-muted active:bg-line text-xs text-fg-muted"
            @tap="copyCourseInfo"
          >
            <text class="i-lucide-copy w-3.5 h-3.5"></text>
            <text>复制</text>
          </view>
        </template>
        <template #default>
          <!-- 多课程横向切换胶囊（仅在多门课程时展示） -->
          <view
            v-if="selectedCourse.hasMultipleCourses"
            class="shrink-0 px-4 py-2.5 border-b border-line bg-surface"
          >
            <scroll-view
              :scroll-x="true"
              :show-scrollbar="false"
              :enhanced="true"
              :scroll-into-view="'teacher-tab-' + currentCourseIndex"
              class="whitespace-nowrap"
            >
              <view class="inline-flex gap-2 items-center py-0.5">
                <view
                  v-for="tab in modalCourseTabs"
                  :id="'teacher-tab-' + tab.index"
                  :key="tab.id"
                  @tap="currentCourseIndex = tab.index"
                  class="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs transition-all border shrink-0"
                  :class="[
                    currentCourseIndex === tab.index
                      ? 'bg-brand text-white border-brand font-medium shadow-xs'
                      : tab.isCurrentWeek
                        ? 'bg-surface text-fg border-line active:bg-surface-muted'
                        : 'bg-page text-fg-subtle border-dashed border-line active:bg-surface-muted'
                  ]"
                >
                  <text class="truncate max-w-[140px]">{{ tab.label }}</text>
                  <text
                    v-if="!tab.isCurrentWeek"
                    class="text-xs opacity-80"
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
            <view class="px-5 py-4 flex flex-col gap-4">
              <!-- 课程主标题与状态徽标 -->
              <view class="flex items-start justify-between gap-3">
                <view class="min-w-0 flex-1">
                  <text class="text-base font-semibold text-fg leading-snug block" :user-select="true">
                    {{ currentCourse.course_name }}
                  </text>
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
              <view class="flex flex-col gap-3">
                <!-- 教室 -->
                <view
                  class="flex items-center justify-between gap-3 active:opacity-75 py-0.5"
                  @tap="copyText(currentCourse.classroom_name, '教室')"
                >
                  <view class="flex items-center gap-2 text-sm text-fg-muted shrink-0">
                    <text class="i-lucide-map-pin text-brand text-base shrink-0"></text>
                    <text>教室</text>
                  </view>
                  <view class="flex items-center justify-end gap-1.5 text-sm text-fg font-medium max-w-[68%] text-right">
                    <text class="break-all">{{ formatClassroomLine(currentCourse) }}</text>
                    <text v-if="currentCourse.classroom_name" class="i-lucide-copy text-xs text-fg-subtle shrink-0"></text>
                  </view>
                </view>

                <!-- 教师 -->
                <view
                  v-if="activeTeacher || currentCourse.teacher_text"
                  class="flex items-center justify-between gap-3 py-0.5 active:opacity-75"
                  @tap="copyText(activeTeacher || currentCourse.teacher_text, '教师')"
                >
                  <view class="flex items-center gap-2 text-sm text-fg-muted shrink-0">
                    <text class="i-lucide-user text-brand text-base shrink-0"></text>
                    <text>教师</text>
                  </view>
                  <view class="flex items-center justify-end gap-1.5 text-sm text-fg font-medium max-w-[68%] text-right">
                    <text class="break-all">{{ activeTeacher || currentCourse.teacher_text }}</text>
                    <text class="i-lucide-copy text-xs text-fg-subtle shrink-0"></text>
                  </view>
                </view>

                <!-- 上课周次 -->
                <view v-if="currentCourse.week_text" class="flex items-center justify-between gap-3 py-0.5">
                  <view class="flex items-center gap-2 text-sm text-fg-muted shrink-0">
                    <text class="i-lucide-calendar text-brand text-base shrink-0"></text>
                    <text>周次</text>
                  </view>
                  <text class="text-sm text-fg font-medium max-w-[68%] text-right break-all">
                    {{ currentCourse.week_text }}
                  </text>
                </view>

                <!-- 班级（自然换行展示完整，避免硬切半个字） -->
                <view
                  v-if="currentCourse.class_names && currentCourse.class_names.length"
                  class="flex items-start justify-between gap-3 py-0.5"
                >
                  <view class="flex items-center gap-2 text-sm text-fg-muted shrink-0 pt-0.5">
                    <text class="i-lucide-users text-brand text-base shrink-0"></text>
                    <text>班级</text>
                  </view>
                  <text
                    class="text-sm text-fg font-medium max-w-[70%] text-right leading-relaxed break-all"
                    :user-select="true"
                  >
                    {{ currentCourse.class_names.join('、') }}
                  </text>
                </view>

                <!-- 时间 -->
                <view class="flex items-center justify-between gap-3 py-0.5">
                  <view class="flex items-center gap-2 text-sm text-fg-muted shrink-0">
                    <text class="i-lucide-clock text-brand text-base shrink-0"></text>
                    <text>时间</text>
                  </view>
                  <text class="text-sm text-fg font-medium text-right tabular-nums">
                    {{ selectedCourse.dayName }} 第{{ selectedCourse.period }}节 ({{ selectedCourse.time }})
                  </text>
                </view>
              </view>

              <!-- 滑动提示（多课程时显示） -->
              <view
                v-if="selectedCourse.hasMultipleCourses"
                class="flex items-center justify-center gap-1 pt-1 pb-1 text-xs text-fg-subtle"
              >
                <text class="i-lucide-arrow-left-right text-xs"></text>
                <text>左右滑动切换（{{ currentCourseIndex + 1 }}/{{ selectedCourse.allCourses.length }}）</text>
              </view>
            </view>
          </scroll-view>
        </template>
      </AppModal>
    </template>
  </view>
</template>

<script setup>
import AppModal from '../../components/AppModal.vue'
import { useThemePage } from '../../composables/useThemePage'
import { useAuthStore } from '../../stores/auth'
import ScheduleNotOpen from '../../components/ScheduleNotOpen.vue'
import {
  copyText,
  fetchAllOfferings,
  formatClassroomLine,
  isOfferingInWeek,
  useScheduleIndex,
} from '../../composables/useScheduleIndex'
import OfferingScheduleGrid from '../../components/OfferingScheduleGrid.vue'
import { computed, onMounted, ref, shallowRef } from 'vue'
import Taro from '@tarojs/taro'
import { scheduleIndexAPI } from '../../api'

const themeStore = useThemePage()
const authStore = useAuthStore()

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
const activeTeacher = ref('')
const offerings = shallowRef([])
const hasSearched = ref(false)
const pageLoading = ref(false)
const pageError = ref('')
const showWeekend = ref(false)
const showWeekSelector = ref(false)
const selectedCourse = ref(null)
const currentCourseIndex = ref(0)
let fetchSeq = 0
let initialLoaded = false

// 教师课表短期内存缓存（3分钟），加速往返与重复查询
const teacherQueryCache = new Map()
const TEACHER_CACHE_TTL = 3 * 60 * 1000

const startDate = computed(() => meta.value?.start_date || '')
const showToolbar = computed(() => (
  hasSearched.value && !pageLoading.value && !pageError.value && offerings.value.length > 0
))

const weeksWithCourses = computed(() => {
  const set = new Set()
  if (!offerings.value.length) return set
  for (let w = 1; w <= weekCount.value; w += 1) {
    if (offerings.value.some((item) => isOfferingInWeek(item.week_text, w))) {
      set.add(w)
    }
  }
  return set
})

const weekOptions = computed(() => (
  Array.from({ length: weekCount.value }, (_, index) => {
    const value = index + 1
    return {
      value,
      label: `第${value}周`,
      isCurrentWeek: value === currentWeek.value,
      hasCourses: weeksWithCourses.value.has(value),
    }
  })
))

const weekOfferings = computed(() => (
  offerings.value.filter((item) => isOfferingInWeek(item.week_text, week.value))
))

const nearestCourseWeek = computed(() => {
  const activeWeeks = Array.from(weeksWithCourses.value).sort((a, b) => a - b)
  if (!activeWeeks.length) return 0
  let best = activeWeeks[0]
  let bestDist = Math.abs(best - week.value)
  for (const w of activeWeeks) {
    const dist = Math.abs(w - week.value)
    if (dist < bestDist) {
      best = w
      bestDist = dist
    }
  }
  return best
})

const currentCourse = computed(() => {
  if (selectedCourse.value?.hasMultipleCourses && selectedCourse.value.allCourses) {
    return selectedCourse.value.allCourses[currentCourseIndex.value] || selectedCourse.value
  }
  return selectedCourse.value || {}
})

const showToast = (title) => {
  Taro.showToast({ title, icon: 'none', duration: 2000 })
}

const ensureWeek = () => {
  if (!week.value) {
    week.value = currentWeek.value > 0 ? currentWeek.value : 1
  }
}

const fetchTeacherOfferings = async (teacherName) => {
  const teacher = String(teacherName || '').trim()
  if (!semester.value || !teacher) return

  const seq = ++fetchSeq
  pageError.value = ''

  const cacheKey = `${semester.value}|${teacher}`
  const cached = teacherQueryCache.get(cacheKey)
  const now = Date.now()

  if (cached && now - cached.time < TEACHER_CACHE_TTL) {
    pageLoading.value = false
    offerings.value = cached.data
    showWeekend.value = cached.data.some((item) => Number(item.weekday) >= 6)
    return
  }

  pageLoading.value = true

  try {
    const collected = await fetchAllOfferings(scheduleIndexAPI.getTeacherLocations, {
      semester: semester.value,
      teacher,
    }, { isStale: () => seq !== fetchSeq })
    if (collected == null || seq !== fetchSeq) return

    teacherQueryCache.set(cacheKey, {
      data: collected,
      time: now,
    })

    offerings.value = collected
    showWeekend.value = collected.some((item) => Number(item.weekday) >= 6)
  } catch (error) {
    if (seq !== fetchSeq) return
    console.error('fetch teacher locations error', error)
    offerings.value = []
    pageError.value = error?.statusMessage || '教师课表查询失败，请稍后重试'
  } finally {
    if (seq === fetchSeq) pageLoading.value = false
  }
}

const handleSearch = async () => {
  const keyword = searchKeyword.value.trim()
  if (!keyword) {
    showToast('请输入教师全名')
    return
  }

  activeTeacher.value = keyword
  hasSearched.value = true
  selectedCourse.value = null
  ensureWeek()
  await fetchTeacherOfferings(keyword)
}

const clearSearch = () => {
  fetchSeq += 1
  pageLoading.value = false
  searchKeyword.value = ''
  activeTeacher.value = ''
  offerings.value = []
  hasSearched.value = false
  pageError.value = ''
  selectedCourse.value = null
  showWeekend.value = false
}

// 按钮动画状态
const previousWeekAnimate = ref(false)
const nextWeekAnimate = ref(false)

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

const jumpToNearestCourseWeek = () => {
  if (nearestCourseWeek.value) {
    week.value = nearestCourseWeek.value
  }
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
    } else if (currentCourseIndex.value > 0) {
      currentCourseIndex.value--
    }
  }
}

const cleanTeacher = (t) => {
  if (!t) return ''
  return String(t).trim().replace(/^[A-Za-z0-9]+[,\s，、]\s*/, '').trim() || String(t).trim()
}

const offeringChipLabel = (item) => {
  return item?.course_name || cleanTeacher(item?.teacher_text || activeTeacher.value) || '未排课程'
}

const modalCourseTabs = computed(() => {
  const all = selectedCourse.value?.allCourses
  if (!Array.isArray(all) || all.length <= 1) return []
  const w = week.value
  return all.map((item, index) => ({
    id: item.id || index,
    label: offeringChipLabel(item),
    isCurrentWeek: isOfferingInWeek(item.week_text, w),
    index,
  }))
})

const copyCourseInfo = () => {
  const item = currentCourse.value
  const teacherName = activeTeacher.value || item.teacher_text
  const lines = [
    item.course_name,
    teacherName,
    `${selectedCourse.value?.dayName || ''} 第${selectedCourse.value?.period || ''}节 ${selectedCourse.value?.time || ''}`.trim(),
    formatClassroomLine(item),
    item.week_text,
  ].filter(Boolean)
  copyText(lines.join('\n'), '课程信息')
}

const goToLogin = () => {
  Taro.navigateTo({ url: '/pages/login/index' })
}

const reloadPage = async () => {
  if (!authStore.isLoggedIn) {
    initialLoading.value = false
    return
  }
  initialLoaded = true
  initialLoading.value = true
  initialError.value = ''
  try {
    const [status] = await Promise.all([
      checkSemesterStatus(),
      loadMeta(),
    ])
    if (!status?.isOpen) {
      initialLoading.value = false
      return
    }
    ensureWeek()

    const instance = Taro.getCurrentInstance()
    const paramTeacher = instance.router?.params?.teacher
      ? decodeURIComponent(instance.router.params.teacher).trim()
      : ''
    const targetTeacher = activeTeacher.value || paramTeacher
    if (targetTeacher) {
      searchKeyword.value = targetTeacher
      activeTeacher.value = targetTeacher
      hasSearched.value = true
      await fetchTeacherOfferings(targetTeacher)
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

Taro.useDidShow(() => {
  if (authStore.isLoggedIn && !initialLoaded) {
    reloadPage()
  }
})

Taro.useShareAppMessage(() => {
  if (activeTeacher.value) {
    return {
      title: `「${activeTeacher.value}」老师课表 - 江理一起来学`,
      path: `/pages/find-teacher/index?teacher=${encodeURIComponent(activeTeacher.value)}`,
    }
  }
  return {
    title: '江理一起来学寻师',
    path: '/pages/find-teacher/index',
  }
})

Taro.useShareTimeline(() => {
  if (activeTeacher.value) {
    return {
      title: `「${activeTeacher.value}」老师课表 - 江理一起来学`,
      query: `teacher=${encodeURIComponent(activeTeacher.value)}`,
    }
  }
  return {
    title: '江理一起来学寻师',
  }
})
</script>
