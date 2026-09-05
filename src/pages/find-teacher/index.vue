<!-- eslint-disable vue/multi-word-component-names -->
<template>
  <page-meta
    :page-style="themeStore.pageStyle"
    :background-color="themeStore.nativeTheme.pageBg"
    :background-text-style="themeStore.nativeTheme.backgroundTextStyle"
  />
  <view class="h-screen bg-page flex flex-col text-fg" :class="[themeStore.rootClass]">
    <view class="bg-surface px-4 py-3 shadow-sm shrink-0">
      <view class="flex items-center gap-2 bg-surface-muted rounded-lg px-3 py-2 h-10">
        <text class="i-lucide-search text-fg-subtle w-4 h-4"></text>
        <input
          v-model="searchKeyword"
          placeholder="请输入教师全名"
          class="flex-1 bg-transparent outline-none h-full"
          confirm-type="search"
          @confirm="handleSearch"
        />
        <view v-if="searchKeyword" class="flex h-full items-center px-1" @tap="clearSearch">
          <text class="i-lucide-x text-fg-subtle w-4 h-4"></text>
        </view>
        <view class="flex h-full items-center px-1" @tap="handleSearch">
          <text class="text-brand leading-none">搜索</text>
        </view>
      </view>
    </view>

    <view v-if="hasSearched && !pageLoading && !pageError && offerings.length > 0" class="bg-surface shadow-sm p-2 grid grid-cols-3 shrink-0">
      <view class="flex items-center min-w-0">
        <text class="text-sm font-medium truncate">{{ activeTeacher }}</text>
      </view>

      <view class="flex items-center justify-center">
        <view
          class="i-lucide-chevron-left w-5 h-5"
          @tap="previousWeek"
        ></view>
        <view class="text-sm font-medium mx-2" @tap="showWeekSelector = true">
          第{{ week }}周
        </view>
        <view
          class="i-lucide-chevron-right w-5 h-5"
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

      <view v-else-if="pageError" class="flex-1 p-4">
        <view class="bg-surface rounded-lg p-6 text-center shadow-sm">
          <text class="block text-danger">{{ pageError }}</text>
          <view class="mt-4 inline-flex rounded-full bg-danger-soft px-4 py-2" @tap="reloadPage">
            <text class="text-danger">重新加载</text>
          </view>
        </view>
      </view>

      <view v-else-if="!hasSearched" class="flex-1 p-4">
        <view class="bg-surface rounded-lg p-8 text-center shadow-sm">
          <text class="i-lucide-user-search text-fg-subtle w-10 h-10 block mx-auto mb-3"></text>
          <text class="text-fg-muted block">请输入教师全名后搜索</text>
          <text class="text-fg-subtle text-sm mt-1 block">将按课表维度展示老师本周课程</text>
        </view>
      </view>

      <view v-else-if="offerings.length === 0" class="flex-1 p-4">
        <view class="bg-surface rounded-lg p-8 text-center shadow-sm">
          <text class="i-lucide-search-x text-fg-subtle w-10 h-10 block mx-auto mb-3"></text>
          <text class="text-fg-muted block">未找到「{{ activeTeacher }}」的课程</text>
          <text class="text-fg-subtle text-sm mt-1 block">请确认全名是否准确</text>
        </view>
      </view>

      <view v-else class="flex-1 overflow-hidden relative">
        <teacher-schedule-grid
          :offerings="weekOfferings"
          :week="week"
          :current-week="currentWeek"
          :start-date="startDate"
          :show-weekend="showWeekend"
          :max-weeks="weekCount"
          @course-click="openCourseDetail"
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

    <view v-if="showWeekSelector" class="fixed inset-0 z-50 flex items-center justify-center">
      <view class="absolute inset-0 bg-overlay" @tap="showWeekSelector = false"></view>
      <view class="relative bg-surface rounded-lg mx-8 max-w-xs w-full max-h-96">
        <view class="px-4 py-3 border-b border-line">
          <view class="text-base font-semibold text-center">选择周数</view>
        </view>
        <view class="max-h-74 overflow-y-auto px-4 py-4">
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
      </view>
    </view>

    <view
      v-if="selectedCourse"
      class="fixed inset-0 bg-overlay flex items-center justify-center z-50 p-4"
      @tap="selectedCourse = null"
    >
      <view class="bg-surface rounded-xl shadow-xl max-w-sm w-full overflow-hidden" @tap.stop>
        <view class="flex items-center justify-between px-4 py-3 border-b border-line">
          <text class="font-semibold text-fg flex-1 pr-4">
            {{ selectedCourse.hasMultipleCourses ? `${selectedCourse.totalCourses}门课程` : selectedCourse.course_name }}
          </text>
          <view class="w-8 h-8 flex items-center justify-center" @tap="copyCourseInfo">
            <text class="i-lucide-copy text-fg-muted w-5 h-5"></text>
          </view>
          <view class="w-8 h-8 flex items-center justify-center" @tap="selectedCourse = null">
            <text class="i-lucide-x-circle text-fg-muted w-5 h-5"></text>
          </view>
        </view>

        <view class="p-4 space-y-3">
          <view v-if="selectedCourse.hasMultipleCourses" class="flex flex-wrap gap-2">
            <view
              v-for="(item, index) in selectedCourse.allCourses"
              :key="item.id || index"
              class="px-3 py-1 rounded-full text-xs border"
              :class="currentCourseIndex === index
                ? 'bg-brand text-white border-brand'
                : 'border-line text-fg bg-surface'"
              @tap="currentCourseIndex = index"
            >
              {{ item.course_name }}
            </view>
          </view>

          <view>
            <text class="block text-sm text-fg-muted mb-1">时间</text>
            <text class="block text-fg">{{ selectedCourse.dayName }} 第{{ selectedCourse.period }}节</text>
            <text class="block text-sm text-fg-muted mt-1">{{ selectedCourse.time }}</text>
          </view>

          <view>
            <text class="block text-sm text-fg-muted mb-1">课程名称</text>
            <text class="block text-fg" :user-select="true">{{ currentCourse.course_name }}</text>
          </view>

          <view @tap="copyText(currentCourse.classroom_name, '教室')">
            <text class="block text-sm text-fg-muted mb-1">教室</text>
            <text class="block text-fg">{{ formatClassroomLine(currentCourse) }}</text>
          </view>

          <view v-if="currentCourse.week_text">
            <text class="block text-sm text-fg-muted mb-1">上课周次</text>
            <text class="block text-fg">{{ currentCourse.week_text }}</text>
          </view>

          <view v-if="currentCourse.class_names && currentCourse.class_names.length">
            <text class="block text-sm text-fg-muted mb-1">班级</text>
            <text class="block text-fg">{{ currentCourse.class_names.join('、') }}</text>
          </view>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup>
import { useThemePage } from '../../composables/useThemePage'
import {
  copyText,
  formatClassroomLine,
  isOfferingInWeek,
  useScheduleIndex,
} from '../../composables/useScheduleIndex'
import TeacherScheduleGrid from './components/TeacherScheduleGrid.vue'
import { computed, onMounted, ref } from 'vue'
import Taro from '@tarojs/taro'
import { scheduleIndexAPI } from '../../api'

const themeStore = useThemePage()
const PAGE_SIZE = 100

const {
  meta,
  semester,
  week,
  weekCount,
  currentWeek,
  loadMeta,
} = useScheduleIndex({ requireSlot: false })

const searchKeyword = ref('')
const activeTeacher = ref('')
const offerings = ref([])
const hasSearched = ref(false)
const pageLoading = ref(false)
const pageError = ref('')
const showWeekend = ref(false)
const showWeekSelector = ref(false)
const selectedCourse = ref(null)
const currentCourseIndex = ref(0)
let fetchSeq = 0

const startDate = computed(() => meta.value?.start_date || '')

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

const ensureWeek = () => {
  if (!week.value) {
    week.value = currentWeek.value > 0 ? currentWeek.value : 1
  }
}

const fetchAllOfferings = async (teacherName) => {
  const teacher = String(teacherName || '').trim()
  if (!semester.value || !teacher) return

  const seq = ++fetchSeq
  pageLoading.value = true
  pageError.value = ''

  try {
    const collected = []
    let page = 1
    let total = Infinity

    while (collected.length < total) {
      const result = await scheduleIndexAPI.getTeacherLocations({
        semester: semester.value,
        teacher,
        page,
        size: PAGE_SIZE,
      })
      if (seq !== fetchSeq) return

      const items = Array.isArray(result?.list) ? result.list : []
      total = Number(result?.total) || collected.length + items.length
      collected.push(...items)
      if (!items.length || page >= 10) break
      page += 1
    }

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
  await fetchAllOfferings(keyword)
}

const clearSearch = () => {
  searchKeyword.value = ''
  activeTeacher.value = ''
  offerings.value = []
  hasSearched.value = false
  pageError.value = ''
  selectedCourse.value = null
  showWeekend.value = false
}

const previousWeek = () => {
  if (week.value > 1) week.value -= 1
}

const nextWeek = () => {
  if (week.value < weekCount.value) week.value += 1
}

const selectWeek = (value) => {
  week.value = value
  showWeekSelector.value = false
}

const handleSwipeGesture = (direction) => {
  if (direction === 'previous') previousWeek()
  if (direction === 'next') nextWeek()
}

const openCourseDetail = (course) => {
  selectedCourse.value = course
  currentCourseIndex.value = 0
}

const copyCourseInfo = () => {
  const item = currentCourse.value
  const lines = [
    item.course_name,
    `${selectedCourse.value?.dayName || ''} 第${selectedCourse.value?.period || ''}节 ${selectedCourse.value?.time || ''}`.trim(),
    formatClassroomLine(item),
    item.week_text,
  ].filter(Boolean)
  copyText(lines.join('\n'), '课程信息')
}

const reloadPage = async () => {
  pageError.value = ''
  try {
    await loadMeta()
    ensureWeek()
    if (activeTeacher.value) {
      await fetchAllOfferings(activeTeacher.value)
    }
  } catch (error) {
    pageError.value = error?.statusMessage || '课表信息加载失败'
  }
}

onMounted(async () => {
  try {
    await loadMeta()
    ensureWeek()
  } catch (error) {
    pageError.value = error?.statusMessage || '课表信息加载失败'
  }
})

Taro.useShareAppMessage(() => ({
  title: '江理一起来学寻师',
  path: '/pages/find-teacher/index',
}))

Taro.useShareTimeline(() => ({
  title: '江理一起来学寻师',
  path: '/pages/find-teacher/index',
}))
</script>

<style scoped></style>
