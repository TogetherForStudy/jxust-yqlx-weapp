<template>
  <page-meta
    :page-style="themeStore.pageStyle"
    :background-color="themeStore.nativeTheme.pageBg"
    :background-text-style="themeStore.nativeTheme.backgroundTextStyle"
  />
  <view class="min-h-screen bg-page text-fg" :class="[themeStore.rootClass]">
    <!-- 未登录或未绑定班级时的提示页面 -->
    <view v-if="(!authStore.isLoggedIn || !authStore.userClass) && !isBlockingLoading" class="flex flex-col items-center justify-center h-screen px-8 text-center">
      <view class="w-16 h-16 rounded-2xl bg-brand-soft text-brand flex items-center justify-center mb-4">
        <view class="i-lucide-calendar-days w-8 h-8"></view>
      </view>
      <view class="text-sm text-fg-muted mb-7">
        {{ authStore.isLoggedIn ? '绑定班级后查看课表' : '登录后查看课表' }}
      </view>
      <view
        class="bg-brand text-white px-8 py-3 rounded-xl text-sm font-medium shadow-sm active:opacity-85"
        @tap="handleBindClass"
      >
        {{ authStore.isLoggedIn ? '绑定班级' : '前往登录' }}
      </view>
    </view>

    <!-- 课程表页面 -->
    <view v-if="authStore.isLoggedIn && authStore.userClass && !isBlockingLoading" class="h-screen flex flex-col">
      <!-- 顶部控制栏：左右等宽 flex-1 保证中间周次严格居中 -->
      <view class="bg-surface px-2 py-1.5 flex items-center gap-1 shrink-0 relative z-10">
        <!-- 左侧：帮助按钮 + 班级名（点击仍可切换班级） -->
        <view class="flex-1 min-w-0 flex items-center gap-1">
          <view
            @tap="showHelpModal = true"
            class="w-7 h-7 rounded-lg flex items-center justify-center text-fg-muted active:bg-surface-muted shrink-0"
          >
            <view class="i-lucide-help-circle w-4 h-4"></view>
          </view>
          <view
            @tap="handleBindClass"
            class="flex items-center min-w-0 flex-1 py-1 pr-0.5 active:opacity-70"
          >
            <text class="text-sm font-medium truncate min-w-0">{{ authStore.userClass }}</text>
          </view>
        </view>

        <!-- 中间：周切换（始终居中） -->
        <view class="shrink-0 flex items-center justify-center">
          <view
            @tap="previousWeek"
            class="w-7 h-7 rounded-lg flex items-center justify-center transition-all duration-200"
            :class="[
              scheduleStore.currentWeek <= 1 ? 'text-fg-subtle opacity-40' : 'text-fg active:bg-surface-muted',
              previousWeekAnimate ? 'text-brand scale-110' : ''
            ]"
          >
            <view class="i-lucide-chevron-left w-4 h-4"></view>
          </view>
          <view
            @tap="handleWeekClick"
            class="px-1.5 py-1 rounded-lg text-sm font-semibold tabular-nums transition-all duration-200 active:bg-surface-muted"
            :class="previousWeekAnimate || nextWeekAnimate || scheduleRevealActive ? 'text-brand scale-105' : 'text-fg'"
          >
            {{ scheduleStore.isInSemester ? `第${scheduleStore.currentWeek}周` : '假期中' }}
          </view>
          <view
            @tap="nextWeek"
            class="w-7 h-7 rounded-lg flex items-center justify-center transition-all duration-200"
            :class="[
              scheduleStore.currentWeek >= scheduleStore.maxWeeks ? 'text-fg-subtle opacity-40' : 'text-fg active:bg-surface-muted',
              nextWeekAnimate ? 'text-brand scale-110' : ''
            ]"
          >
            <view class="i-lucide-chevron-right w-4 h-4"></view>
          </view>
        </view>

        <!-- 右侧：周末 / 非本周 / 学期 -->
        <view class="flex-1 min-w-0 flex items-center justify-end gap-1">
          <view
            @tap="toggleWeekend"
            class="w-7 h-7 rounded-lg flex items-center justify-center transition-colors active:opacity-75"
            :class="showWeekend ? 'bg-brand-soft text-brand' : 'text-fg-muted active:bg-surface-muted'"
          >
            <view class="i-lucide-calendar-days w-4 h-4"></view>
          </view>
          <view
            @tap="toggleNotCurrentWeek"
            class="w-7 h-7 rounded-lg flex items-center justify-center transition-colors active:opacity-75"
            :class="showNotCurrentWeek ? 'bg-brand-soft text-brand' : 'text-fg-muted active:bg-surface-muted'"
          >
            <view :class="showNotCurrentWeek ? 'i-lucide-eye' : 'i-lucide-eye-off'" class="w-4 h-4"></view>
          </view>
          <view
            @tap="handleSemesterClick"
            class="w-7 h-7 rounded-lg flex items-center justify-center transition-colors active:opacity-75"
            :class="scheduleStore.isSemesterMismatch ? 'bg-warning-soft text-warning' : 'text-fg-muted active:bg-surface-muted'"
          >
            <view class="i-lucide-calendar-range w-4 h-4"></view>
          </view>
        </view>
      </view>

      <!-- 课程表网格 -->
      <view class="flex-1 overflow-hidden">
        <schedule-table
          :show-weekend="showWeekend"
          :focused-course="focusedCourse"
          :show-not-current-week="showNotCurrentWeek"
          :reveal-active="scheduleRevealActive"
          @course-click="handleCourseClick"
          @empty-cell-click="handleEmptyCellClick"
          @swipe-gesture="handleSwipeGesture"
        />
      </view>

      <!-- 学期不一致提示（外层不拦截点击，避免遮挡底部晚课格子） -->
      <view
        v-if="scheduleStore.isSemesterMismatch"
        class="fixed bottom-4 left-0 right-0 z-40 flex justify-center pointer-events-none"
      >
        <view
          class="pointer-events-auto bg-elevated border border-line shadow-md text-fg px-3.5 py-2 rounded-full text-xs flex items-center gap-1.5 active:scale-95 transition-transform"
          @tap="handleSemesterClick"
        >
          <text class="text-warning font-medium">非当前学期</text>
          <text class="text-fg-muted tabular-nums">{{ scheduleStore.semester }}</text>
          <text class="text-brand font-medium">切换</text>
        </view>
      </view>

      <!-- 假期中提示 -->
      <view
        v-if="!scheduleStore.isSemesterMismatch && !scheduleStore.isInSemesterWeek"
        class="fixed bottom-4 left-0 right-0 z-40 flex justify-center pointer-events-none"
      >
        <view class="bg-brand-soft text-brand px-4 py-1.5 rounded-full text-xs font-medium shadow-xs">
          假期中
        </view>
      </view>
    </view>

    <!-- 加载状态 -->
    <view v-if="isBlockingLoading" class="flex flex-col items-center justify-center h-screen gap-2">
      <text class="i-lucide-loader-circle w-6 h-6 text-brand animate-spin"></text>
      <text class="text-sm text-fg-muted">加载课表中...</text>
    </view>

    <!-- 课程详情弹窗 -->
    <course-detail-modal
      v-if="selectedCourse"
      :course="selectedCourse"
      @close="handleCloseDetail"
      @edit="handleEditCourse"
      @delete="handleDeleteCourse"
      @add-new="handleAddNewCourse"
    />

    <!-- 课程编辑弹窗 -->
    <course-edit-modal
      v-if="editModalVisible"
      :course="editingCourse"
      :time-info="editTimeInfo"
      :operation-type="editOperationType"
      :original-course="originalCourse"
      :submitting="isSubmittingCourse"
      @close="handleCloseEdit"
      @submit="handleSubmitCourse"
    />

    <!-- 周选择器弹窗 -->
    <AppModal v-if="showWeekSelector" title="选择周数" @close="handleCloseWeekSelector">
      <scroll-view :scroll-y="true" :enhanced="true" :show-scrollbar="false" style="max-height: 52vh;">
        <view class="p-4">
          <view class="grid grid-cols-4 gap-2">
            <view
              v-for="option in scheduleStore.weekOptions"
              :key="option.value"
              @tap="handleWeekSelect(option.value)"
              class="rounded-xl py-3 flex items-center justify-center transition-colors border-2"
              :class="[
                option.value === scheduleStore.currentWeek
                  ? 'bg-brand text-white border-brand font-semibold'
                  : option.isCurrentWeek
                    ? 'bg-brand-soft text-brand border-brand font-medium'
                    : 'bg-surface-muted text-fg border-transparent active:bg-line'
              ]"
            >
              <text class="text-sm leading-none tabular-nums">{{ option.label }}</text>
            </view>
          </view>
        </view>
      </scroll-view>
    </AppModal>

    <!-- 功能指示弹窗 -->
    <AppModal v-if="showHelpModal" title="功能说明" @close="showHelpModal = false">
      <template #default>
        <!-- 离线数据提醒 -->
        <view class="mt-3 mx-4 flex items-center gap-2 px-3 py-2 bg-warning-soft rounded-xl">
          <view class="i-lucide-alert-triangle w-4 h-4 text-warning shrink-0"></view>
          <view class="text-xs text-warning leading-relaxed">课表为离线数据，可能与实际有差异，请以教务系统为准。</view>
        </view>

        <!-- 功能说明网格 -->
        <scroll-view :scroll-y="true" :enhanced="true" :show-scrollbar="false" class="shrink" style="max-height: 60vh;">
          <view class="px-4 py-3">
            <view class="grid grid-cols-2 gap-2">
              <view class="bg-page rounded-xl px-3 py-2.5">
                <view class="i-lucide-arrow-left-right w-4 h-4 text-brand mb-1"></view>
                <view class="text-sm font-medium text-fg">切换班级</view>
                <view class="text-xs text-fg-subtle mt-0.5">左上角班级名</view>
              </view>

              <view class="bg-page rounded-xl px-3 py-2.5">
                <view class="i-lucide-edit w-4 h-4 text-success mb-1"></view>
                <view class="text-sm font-medium text-fg">编辑课程</view>
                <view class="text-xs text-fg-subtle mt-0.5">点课程或空格</view>
              </view>

              <view class="bg-page rounded-xl px-3 py-2.5">
                <view class="i-lucide-calendar-check w-4 h-4 text-danger mb-1"></view>
                <view class="text-sm font-medium text-fg">选择周数</view>
                <view class="text-xs text-fg-subtle mt-0.5">顶部「第X周」</view>
              </view>

              <view class="bg-page rounded-xl px-3 py-2.5">
                <view class="i-lucide-calendar-days w-4 h-4 text-teal-500 mb-1"></view>
                <view class="text-sm font-medium text-fg">显示周末</view>
                <view class="text-xs text-fg-subtle mt-0.5">右上角 <view class="i-lucide-calendar-days w-3 h-3 inline-block align-middle"></view></view>
              </view>

              <view class="bg-page rounded-xl px-3 py-2.5">
                <view class="i-lucide-eye w-4 h-4 text-cyan-500 mb-1"></view>
                <view class="text-sm font-medium text-fg">非本周课程</view>
                <view class="text-xs text-fg-subtle mt-0.5">右上角 <view class="i-lucide-eye w-3 h-3 inline-block align-middle"></view></view>
              </view>

              <view class="bg-page rounded-xl px-3 py-2.5">
                <view class="i-lucide-calendar-range w-4 h-4 text-indigo-500 mb-1"></view>
                <view class="text-sm font-medium text-fg">切换学期</view>
                <view class="text-xs text-fg-subtle mt-0.5">右上角 <view class="i-lucide-calendar-range w-3 h-3 inline-block align-middle"></view></view>
              </view>
            </view>
          </view>
        </scroll-view>
      </template>
      <template #footer>
        <view
          @tap="showHelpModal = false"
          class="bg-brand text-white text-center py-2.5 flex-1 rounded-xl text-sm font-medium active:opacity-85"
        >
          我知道了
        </view>
      </template>
    </AppModal>

    <!-- 新学期变更提示弹窗 -->
    <semester-change-modal
      :visible="showSemesterChangeModal"
      :new-semester="newSemesterName"
      :previous-semester="previousSemesterName"
      :status="semesterChangeStatus"
      :error-message="semesterChangeError"
      @confirm="handleSemesterChangeConfirm"
      @exited="handleSemesterChangeExited"
    />

    <!-- 学期切换弹窗 -->
    <AppModal v-if="showSemesterModal" title="切换学期" icon="i-lucide-calendar-range" @close="showSemesterModal = false">
      <template #default>
        <scroll-view :scroll-y="true" :enhanced="true" :show-scrollbar="false" style="max-height: 55vh;">
          <view class="p-4 flex flex-col gap-2.5">
            <view
              v-for="semester in scheduleStore.semesterList"
              :key="semester.id"
              @tap="handleSemesterSelect(semester.id)"
              class="flex items-center justify-between gap-3 px-3.5 py-3 rounded-xl border transition-colors active:opacity-80"
              :class="semester.id === scheduleStore.semester ? 'border-brand bg-brand-soft' : 'border-line bg-page'"
            >
              <view class="flex-1 min-w-0">
                <view class="flex items-center gap-2">
                  <text
                    class="text-base font-medium tabular-nums"
                    :class="semester.id === scheduleStore.semester ? 'text-brand font-semibold' : 'text-fg'"
                  >
                    {{ semester.id }}
                  </text>
                  <text
                    v-if="semester.id === scheduleStore.semesterConfig?.current"
                    class="text-xs px-2 py-0.5 rounded-full bg-success-soft text-success font-medium shrink-0"
                  >
                    当前学期
                  </text>
                </view>
                <text class="text-xs text-fg-muted mt-1 block tabular-nums">
                  {{ formatSemesterInfo(semester) }}
                </text>
              </view>
              <text
                v-if="semester.id === scheduleStore.semester"
                class="i-lucide-check w-4 h-4 text-brand shrink-0"
              ></text>
            </view>
          </view>
        </scroll-view>
      </template>
      <template #footer>
        <view
          @tap="showSemesterModal = false"
          class="flex-1 bg-surface-muted text-fg text-sm text-center py-2.5 px-4 rounded-xl font-medium active:bg-line"
        >
          取消
        </view>
      </template>
    </AppModal>
  </view>
</template>

<script setup>
import AppModal from '../../components/AppModal.vue'
import { useThemePage } from '../../composables/useThemePage'
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import Taro from '@tarojs/taro'
import { showNativeLoading, showNativeModal } from '../../utils/modal'
import { useScheduleStore } from '../../stores/schedule'
import { useAuthStore } from '../../stores/auth'
import { BIZ_STATUS_CODES } from '../../utils/constants'
import { semesterCache } from '../../utils/semesterCache'
import { trackEvent } from '../../utils/telemetry'
import ScheduleTable from './components/ScheduleTable.vue'
import CourseDetailModal from './components/CourseDetailModal.vue'
import CourseEditModal from './components/CourseEditModal.vue'
import SemesterChangeModal from './components/SemesterChangeModal.vue'

const themeStore = useThemePage()

defineOptions({
  name: 'SchedulePage'
})

const scheduleStore = useScheduleStore()
const authStore = useAuthStore()

const WEEKEND_PREF_KEY = 'scheduleShowWeekend'
const NOT_CURRENT_WEEK_PREF_KEY = 'scheduleShowNotCurrentWeek'

const readWeekendUserPref = () => {
  try {
    const saved = Taro.getStorageSync(WEEKEND_PREF_KEY)
    return typeof saved === 'boolean' ? saved : null
  } catch (error) {
    console.error('读取周末显示偏好失败', error)
    return null
  }
}

const readNotCurrentWeekUserPref = () => {
  try {
    const saved = Taro.getStorageSync(NOT_CURRENT_WEEK_PREF_KEY)
    return typeof saved === 'boolean' ? saved : false
  } catch (error) {
    console.error('读取非本周课程显示偏好失败', error)
    return false
  }
}

const weekendUserPref = ref(readWeekendUserPref())
const showWeekend = ref(weekendUserPref.value === true)
const showNotCurrentWeek = ref(readNotCurrentWeekUserPref())
const selectedCourse = ref(null)
const showWeekSelector = ref(false)
const showHelpModal = ref(false)
const showSemesterModal = ref(false)
const showSemesterChangeModal = ref(false)
const newSemesterName = ref('')
const previousSemesterName = ref('')
const semesterChangeStatus = ref('idle')
const semesterChangeError = ref('')
const scheduleRevealActive = ref(false)
let hasShownNoScheduleTip = false
let semesterConfirmVersion = 0
let scheduleRevealTimer = null

const isBlockingLoading = computed(() => {
  return scheduleStore.isLoading && !showSemesterChangeModal.value && semesterChangeStatus.value === 'idle'
})

const triggerScheduleReveal = () => {
  if (scheduleRevealTimer) {
    clearTimeout(scheduleRevealTimer)
    scheduleRevealTimer = null
  }
  scheduleRevealActive.value = false
  scheduleRevealTimer = setTimeout(() => {
    scheduleRevealActive.value = true
    scheduleRevealTimer = setTimeout(() => {
      scheduleRevealActive.value = false
      scheduleRevealTimer = null
    }, 680)
  }, 30)
}

const waitMs = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

// 编辑相关状态
const editModalVisible = ref(false)
const editingCourse = ref(null)
const editTimeInfo = ref(null)
const editOperationType = ref('add')
const originalCourse = ref(null)
const isSubmittingCourse = ref(false)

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

const handleBindClass = () => {
  if (!authStore.isLoggedIn) {
    Taro.navigateTo({ url: '/pages/login/index' })
    return
  }

  Taro.navigateTo({ url: '/pages/schedule/schedule-bind/index' })
}

const previousWeek = () => {
  if (scheduleStore.currentWeek > 1) {
    scheduleStore.setCurrentWeek(scheduleStore.currentWeek - 1)
    handleSwipeGesture('previous')
  }
}

const nextWeek = () => {
  if (scheduleStore.currentWeek < scheduleStore.maxWeeks) {
    scheduleStore.setCurrentWeek(scheduleStore.currentWeek + 1)
    handleSwipeGesture('next')
  }
}

const hasWeekendCoursesThisWeek = () => {
  const data = scheduleStore.courseData
  if (!data || typeof data !== 'object') return false

  for (let dayIndex = 5; dayIndex <= 6; dayIndex++) {
    for (let period = 1; period <= 5; period++) {
      const raw = data[String(dayIndex * 5 + period)]
      const list = Array.isArray(raw) ? raw : raw ? [raw] : []
      if (list.some((course) => scheduleStore.isCourseInCurrentWeek(course?.week))) {
        return true
      }
    }
  }
  return false
}

const focusedCourse = ref(null)
let focusTimer
const clearFocus = () => {
  clearTimeout(focusTimer)
  focusedCourse.value = null
}

const applyWeekendVisibility = () => {
  if (weekendUserPref.value === true || focusedCourse.value?.dayIndex >= 5) {
    showWeekend.value = true
    return
  }
  if (weekendUserPref.value === false) {
    showWeekend.value = false
    return
  }
  showWeekend.value = hasWeekendCoursesThisWeek()
}

const toggleWeekend = () => {
  showWeekend.value = !showWeekend.value
  weekendUserPref.value = showWeekend.value
  trackEvent('schedule_action', { action: 'weekend_toggle', value: showWeekend.value ? 'on' : 'off' })
  try {
    Taro.setStorageSync(WEEKEND_PREF_KEY, showWeekend.value)
  } catch (error) {
    console.error('保存周末显示偏好失败', error)
  }
}

watch(
  () => [scheduleStore.currentWeek, scheduleStore.courseData],
  () => {
    if (focusedCourse.value && scheduleStore.currentWeek !== focusedCourse.value.week) clearFocus()
    applyWeekendVisibility()
  }
)

const toggleNotCurrentWeek = () => {
  showNotCurrentWeek.value = !showNotCurrentWeek.value
  trackEvent('schedule_action', { action: 'not_current_week_toggle', value: showNotCurrentWeek.value ? 'on' : 'off' })
  try {
    Taro.setStorageSync(NOT_CURRENT_WEEK_PREF_KEY, showNotCurrentWeek.value)
  } catch (error) {
    console.error('保存非本周课程显示偏好失败', error)
  }
}

const handleCourseClick = (course) => {
  selectedCourse.value = course
}

const handleCloseDetail = () => {
  selectedCourse.value = null
}

const handleEmptyCellClick = (timeInfo) => {
  editingCourse.value = null
  editTimeInfo.value = timeInfo
  editOperationType.value = 'add'
  originalCourse.value = null
  editModalVisible.value = true
}

const handleEditCourse = (data) => {
  editingCourse.value = data.course
  editTimeInfo.value = data.timeInfo
  editOperationType.value = 'edit'
  originalCourse.value = data.course
  selectedCourse.value = null
  editModalVisible.value = true
}

const handleAddNewCourse = (data) => {
  editingCourse.value = null
  editTimeInfo.value = data.timeInfo
  editOperationType.value = 'add'
  originalCourse.value = null
  selectedCourse.value = null
  editModalVisible.value = true
}

const handleDeleteCourse = async (data) => {
  try {
    const index = scheduleStore.calculateCourseIndex(data.timeInfo.dayIndex, data.timeInfo.period)
    await scheduleStore.editCourseCell(scheduleStore.semester, index, null, 'delete', data.course)

    selectedCourse.value = null
    Taro.showToast({
      title: '删除成功',
      icon: 'success'
    })
  } catch (error) {
    console.error('删除课程失败:', error)
  }
}

const handleCloseEdit = () => {
  if (isSubmittingCourse.value) return
  editModalVisible.value = false
  editingCourse.value = null
  editTimeInfo.value = null
  editOperationType.value = 'add'
  originalCourse.value = null
}

const handleSubmitCourse = async (submitData) => {
  if (!editTimeInfo.value || isSubmittingCourse.value) return

  isSubmittingCourse.value = true
  try {
    const { courseData, operationType, originalCourse: originalCourseData } = submitData
    const index = scheduleStore.calculateCourseIndex(editTimeInfo.value.dayIndex, editTimeInfo.value.period)
    await scheduleStore.editCourseCell(scheduleStore.semester, index, courseData, operationType, originalCourseData)

    editModalVisible.value = false
    editingCourse.value = null
    editTimeInfo.value = null
    editOperationType.value = 'add'
    originalCourse.value = null

    Taro.showToast({
      title: operationType === 'edit' ? '修改成功' : '添加成功',
      icon: 'success'
    })
  } catch (error) {
    console.error('保存课程失败:', error)
  } finally {
    isSubmittingCourse.value = false
  }
}

const handleWeekClick = () => {
  showWeekSelector.value = true
}

const handleWeekSelect = (week) => {
  scheduleStore.setCurrentWeek(week)
  showWeekSelector.value = false
}

const handleCloseWeekSelector = () => {
  showWeekSelector.value = false
}

const handleSemesterClick = async () => {
  try {
    await scheduleStore.fetchSemesterConfig(true)
    showSemesterModal.value = true
  } catch (error) {
    console.error('获取学期配置失败:', error)
    showSemesterModal.value = true
  }
}

// iOS 兼容日期格式化
const formatSemesterInfo = (semester) => {
  const raw = String(semester?.startDate || '').trim()
  const match = raw.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/)
  let formattedDate = raw
  if (match) {
    formattedDate = `${match[1]}-${String(Number(match[2])).padStart(2, '0')}-${String(Number(match[3])).padStart(2, '0')}`
  } else {
    const startDate = new Date(raw)
    if (!Number.isNaN(startDate.getTime())) {
      formattedDate = `${startDate.getFullYear()}-${String(startDate.getMonth() + 1).padStart(2, '0')}-${String(startDate.getDate()).padStart(2, '0')}`
    }
  }
  const weeks = Number(semester?.weeks)
  return weeks > 0 ? `${formattedDate} 开学 · 共 ${weeks} 周` : `开学日期：${formattedDate}`
}

const isCourseTableNotFoundError = (error) => {
  return Number(error?.businessStatusCode) === BIZ_STATUS_CODES.COURSE_TABLE_SCHEDULE_NOT_FOUND
}

const showCourseTableNotFoundModal = () => {
  showNativeModal({
    title: '该学期暂无课表',
    content: '你的班级在该学期还没有课表，可能尚未入学或课表暂未录入，请选择其他学期查看。',
    showCancel: false,
    confirmText: '知道了'
  })
}

const handleSemesterSelect = async (semesterId) => {
  if (semesterId === scheduleStore.semester) {
    showSemesterModal.value = false
    return
  }

  const hideLoading = showNativeLoading({ title: '加载中...', mask: true })
  try {
    const switched = await scheduleStore.switchSemester(semesterId)
    hideLoading()
    if (!switched) return
    trackEvent('schedule_action', { action: 'semester_switch' })
    showSemesterModal.value = false
    hasShownNoScheduleTip = false
    triggerScheduleReveal()

    Taro.showToast({
      title: '切换成功',
      icon: 'success'
    })
  } catch (error) {
    hideLoading()
    if (isCourseTableNotFoundError(error)) {
      console.warn('该学期暂无课表:', semesterId)
      showCourseTableNotFoundModal()
      return
    }
    console.error('切换学期失败:', error)
    Taro.showToast({
      title: '切换失败',
      icon: 'error'
    })
  } finally {
    hideLoading()
  }
}

const loadCourseData = async () => {
  if (authStore.isLoggedIn && authStore.userClass) {
    try {
      await scheduleStore.initialize()
      hasShownNoScheduleTip = false

      if (scheduleStore.hasChanged && !showSemesterChangeModal.value && semesterChangeStatus.value === 'idle') {
        const nextSem = scheduleStore.newSemester
        const lastKnown = semesterCache.getLastKnownCurrent()
        const prevCandidate = (lastKnown && lastKnown !== nextSem)
          ? lastKnown
          : (scheduleStore.semester && scheduleStore.semester !== nextSem ? scheduleStore.semester : '')

        previousSemesterName.value = prevCandidate
        newSemesterName.value = nextSem
        semesterChangeStatus.value = 'idle'
        semesterChangeError.value = ''
        showSemesterChangeModal.value = true
      }

      applyWeekendVisibility()
    } catch (error) {
      if (error.message && error.message.includes('未设置班级')) {
        return
      }
      if (isCourseTableNotFoundError(error)) {
        if (!hasShownNoScheduleTip) {
          hasShownNoScheduleTip = true
          showCourseTableNotFoundModal()
        }
        return
      }
      console.error('加载课程表失败:', error)
    }
  }
}

const handleSemesterChangeConfirm = async () => {
  if (semesterChangeStatus.value !== 'idle') return

  const confirmVersion = ++semesterConfirmVersion
  semesterChangeStatus.value = 'loading'
  semesterChangeError.value = ''
  const startedAt = Date.now()

  try {
    const switched = await scheduleStore.switchSemester(newSemesterName.value)
    if (confirmVersion !== semesterConfirmVersion) return
    if (!switched) {
      semesterChangeStatus.value = 'idle'
      return
    }
    trackEvent('schedule_action', { action: 'semester_switch' })
    scheduleStore.acknowledgeCurrentSemester()
    hasShownNoScheduleTip = false

    // 保证加载态停留短暂一拍，避免秒返时状态闪烁
    const elapsed = Date.now() - startedAt
    if (elapsed < 380) {
      await waitMs(380 - elapsed)
      if (confirmVersion !== semesterConfirmVersion) return
    }

    semesterChangeStatus.value = 'success'
    await waitMs(420)
    if (confirmVersion !== semesterConfirmVersion) return

    showSemesterChangeModal.value = false
    triggerScheduleReveal()
  } catch (error) {
    if (confirmVersion !== semesterConfirmVersion) return
    if (isCourseTableNotFoundError(error)) {
      console.warn('新学期暂无课表:', newSemesterName.value)
      semesterChangeStatus.value = 'idle'
      showSemesterChangeModal.value = false
      showCourseTableNotFoundModal()
    } else {
      console.error('切换学期失败:', error)
      semesterChangeStatus.value = 'idle'
      semesterChangeError.value = '切换失败，请稍后重试'
    }
  }
}

const handleSemesterChangeExited = () => {
  if (!showSemesterChangeModal.value) {
    semesterChangeStatus.value = 'idle'
    semesterChangeError.value = ''
  }
}

const reloadScheduleHandler = () => {
  loadCourseData()
}

onMounted(async () => {
  Taro.eventCenter.on('reloadSchedule', reloadScheduleHandler)
})

onBeforeUnmount(() => {
  semesterConfirmVersion += 1
  if (scheduleRevealTimer) {
    clearTimeout(scheduleRevealTimer)
    scheduleRevealTimer = null
  }
})

Taro.useUnload(() => {
  semesterConfirmVersion += 1
  if (scheduleRevealTimer) {
    clearTimeout(scheduleRevealTimer)
    scheduleRevealTimer = null
  }
  Taro.eventCenter.off('reloadSchedule', reloadScheduleHandler)
})

let pageVisible = false
const focusPendingCourse = (target) => {
  if (!pageVisible || !target || !scheduleStore.isInSemesterWeek) return
  scheduleStore.setCurrentWeek(scheduleStore.calculateWeekNumber())
  focusedCourse.value = { ...target, week: scheduleStore.currentWeek }
  applyWeekendVisibility()
  clearTimeout(focusTimer)
  focusTimer = setTimeout(clearFocus, 3000)
}

Taro.useDidShow(async () => {
  pageVisible = true
  const target = scheduleStore.pendingCourse
  scheduleStore.pendingCourse = null
  focusPendingCourse(target)
  await loadCourseData()
  if (target) focusPendingCourse(target)
})
Taro.useDidHide(() => {
  pageVisible = false
  clearFocus()
})
Taro.useUnload(() => {
  pageVisible = false
  clearFocus()
})

Taro.useShareAppMessage(() => ({
  title: '江理一起来学课程表',
  path: '/pages/schedule/index'
}))

Taro.useShareTimeline(() => ({
  title: '江理一起来学课程表',
  path: '/pages/schedule/index'
}))
</script>

<style scoped>
</style>
