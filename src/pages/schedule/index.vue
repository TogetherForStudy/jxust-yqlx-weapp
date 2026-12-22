<template>
  <page-meta
    :page-style="themeStore.pageStyle"
    :background-color="themeStore.nativeTheme.pageBg"
    :background-text-style="themeStore.nativeTheme.backgroundTextStyle"
  />
  <view class="min-h-screen bg-page text-fg" :class="[themeStore.rootClass]">
    <!-- 当用户未绑定班级时的提示页面 -->
    <view v-if="!authStore.userClass && !scheduleStore.isLoading" class="flex flex-col items-center justify-center h-screen px-8">
      <view class="i-lucide-book-open text-3xl mb-4"></view>
      <view class="text-xl font-semibold text-fg mb-2">课程表</view>
      <view class="text-fg-muted text-center mb-8">绑定班级后即可查看课程表</view>
      <view
        class="bg-brand text-white px-8 py-3 rounded-lg font-medium shadow-lg"
        @tap="handleBindClass"
      >
        绑定班级
      </view>
    </view>

    <!-- 课程表页面 -->
    <view v-if="authStore.userClass && !scheduleStore.isLoading" class="h-screen flex flex-col">
      <!-- 顶部控制栏 -->
      <view class="bg-surface shadow-sm p-2 grid grid-cols-3">
        <!-- 左侧班级信息与切换按钮 -->
        <view
          @tap="handleBindClass"
          class="flex items-center gap-1.5 min-w-0 active:opacity-75 transition-opacity"
        >
          <view class="i-lucide-arrow-left-right w-3.5 h-3.5 text-fg-muted active:text-brand shrink-0"></view>
          <view class="text-sm font-medium truncate min-w-0">{{ authStore.userClass }}</view>
        </view>

        <!-- 中间周切换 -->
        <view class="flex items-center justify-center">
          <view
            @tap="previousWeek"
            class="i-lucide-chevron-left w-5 h-5 transition-all duration-200"
            :class="{ 'animate-pulse bg-brand rounded-full scale-125': previousWeekAnimate }"
          >
          </view>
          <view
            @tap="handleWeekClick"
            class="text-sm font-medium mx-2 transition-all duration-200"
            :class="{ 'animate-pulse  text-brand scale-125': previousWeekAnimate || nextWeekAnimate }"
          >
            {{ scheduleStore.isInSemester ? `第${scheduleStore.currentWeek}周` : '假期中' }}
          </view>
          <view
            @tap="nextWeek"
            class="i-lucide-chevron-right w-5 h-5 transition-all duration-200"
            :class="{ 'animate-pulse bg-brand rounded-full scale-125': nextWeekAnimate }"
          >
          </view>
        </view>

        <!-- 右侧功能按钮 -->
        <view class="flex items-center justify-end gap-3">
          <view
            @tap="showHelpModal = true"
            class="i-lucide-help-circle w-4 h-4 text-fg-muted active:text-brand"
          ></view>
          <view
            @tap="toggleWeekend"
            :class="showWeekend ? 'text-brand' : 'text-fg-muted'"
            class="i-lucide-calendar-days w-4 h-4 active:scale-110 transition-all"
          ></view>
          <view
            @tap="toggleNotCurrentWeek"
            :class="showNotCurrentWeek ? 'text-brand' : 'text-fg-muted'"
            class="i-lucide-eye w-4 h-4 active:scale-110 transition-all"
          ></view>
          <view
            @tap="handleSemesterClick"
            class="i-lucide-calendar-range w-4 h-4 text-fg-muted active:text-brand"
          ></view>
        </view>
      </view>

      <!-- 课程表网格 -->
      <view class="flex-1 overflow-hidden">
        <!-- 课程表 -->
        <schedule-table
          :show-weekend="showWeekend"
          :show-not-current-week="showNotCurrentWeek"
          @course-click="handleCourseClick"
          @empty-cell-click="handleEmptyCellClick"
          @swipe-gesture="handleSwipeGesture"
        />
      </view>

      <!-- 学期不一致提示 - 固定在页面底部中间 -->
      <view
        v-if="scheduleStore.isSemesterMismatch"
        class="fixed bottom-0 left-0 right-0 z-40 flex justify-center pb-8"
      >
        <view class="bg-surface-muted text-fg px-4 py-2 rounded-full text-xs">
          课表学期：{{ scheduleStore.semester }}
        </view>
      </view>

      <!-- 假期中提示 - 学期一致但不在任何周内 -->
      <view
        v-if="!scheduleStore.isSemesterMismatch && !scheduleStore.isInSemesterWeek"
        class="fixed bottom-0 left-0 right-0 z-40 flex justify-center pb-8"
      >
        <view class="bg-brand-soft text-brand px-4 py-2 rounded-full text-xs">
          假期中
        </view>
      </view>
    </view>

    <!-- 加载状态 -->
    <view v-if="scheduleStore.isLoading" class="flex items-center justify-center h-screen">
      <view class="text-fg-muted">加载中...</view>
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
      @close="handleCloseEdit"
      @submit="handleSubmitCourse"
    />

    <!-- 周选择器弹窗 -->
    <view v-if="showWeekSelector" class="fixed inset-0 z-50 flex items-center justify-center px-8" :catch-move="true">
      <!-- 遮罩层 -->
      <view
        class="absolute inset-0 bg-overlay"
        @tap="handleCloseWeekSelector"
      ></view>

      <!-- 弹窗内容 -->
      <view class="relative bg-surface rounded-lg w-full max-w-xs overflow-hidden">
        <!-- 标题 -->
        <view class="px-4 py-3 border-b border-line shrink-0">
          <view class="text-base font-semibold text-center">选择周数</view>
        </view>

        <!-- 周数列表 -->
        <scroll-view :scroll-y="true" style="max-height: 296px;">
          <view class="px-4 py-4">
            <view class="grid grid-cols-4 gap-2">
              <view
                v-for="option in scheduleStore.weekOptions"
                :key="option.value"
                @tap="handleWeekSelect(option.value)"
                class="rounded-lg bg-surface-muted text-center py-3 active:bg-line text-base"
                :class="{
                  'bg-brand-soft text-brand': option.value === scheduleStore.currentWeek,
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


    <!-- 功能指示弹窗 -->
    <view v-if="showHelpModal" class="fixed inset-0 z-50 flex items-center justify-center px-4" :catch-move="true">
      <!-- 遮罩层 -->
      <view
        class="absolute inset-0 bg-overlay"
        @tap="showHelpModal = false"
      ></view>

      <!-- 弹窗内容 -->
      <view class="relative bg-surface rounded-lg max-w-sm w-full overflow-hidden">
        <!-- 标题 -->
        <view class="px-4 pt-5 pb-3 shrink-0">
          <view class="text-base font-semibold text-center text-fg">功能说明</view>
        </view>

        <!-- 离线数据提醒 -->
        <view class="mx-4 flex items-center gap-2 px-3 py-2 bg-warning-soft rounded-lg border border-warning">
          <view class="i-lucide-alert-triangle w-4 h-4 text-warning shrink-0"></view>
          <view class="text-xs text-warning">课表为离线数据，可能与实际有差异，请与教务系统核对后使用，可自由编辑！</view>
        </view>

        <!-- 功能说明网格 -->
        <scroll-view :scroll-y="true" class="shrink" style="max-height: 60vh;">
          <view class="px-4 py-3">
            <view class="grid grid-cols-2 gap-2">
              <view class="bg-page rounded-lg px-3 py-2">
                <view class="i-lucide-user-plus w-4 h-4 text-brand mb-1"></view>
                <view class="text-xs font-medium text-fg">绑定班级</view>
                <view class="text-xs text-fg-subtle">点击左上角班级名</view>
              </view>

              <view class="bg-page rounded-lg px-3 py-2">
                <view class="i-lucide-edit w-4 h-4 text-success mb-1"></view>
                <view class="text-xs font-medium text-fg">编辑课程</view>
                <view class="text-xs text-fg-subtle">点击格子新增/编辑</view>
              </view>

              <view class="bg-page rounded-lg px-3 py-2">
                <view class="i-lucide-move-horizontal w-4 h-4 text-purple-500 mb-1"></view>
                <view class="text-xs font-medium text-fg">周切换</view>
                <view class="text-xs text-fg-subtle">左右滑动或点箭头</view>
              </view>

              <view class="bg-page rounded-lg px-3 py-2">
                <view class="i-lucide-calendar-check w-4 h-4 text-danger mb-1"></view>
                <view class="text-xs font-medium text-fg">选择周数</view>
                <view class="text-xs text-fg-subtle">点击顶部「第X周」</view>
              </view>

              <view class="bg-page rounded-lg px-3 py-2">
                <view class="i-lucide-pointer w-4 h-4 text-warning mb-1"></view>
                <view class="text-xs font-medium text-fg">回到本周</view>
                <view class="text-xs text-fg-subtle">点击星期栏快速回</view>
              </view>

              <view class="bg-page rounded-lg px-3 py-2">
                <view class="i-lucide-calendar-range w-4 h-4 text-indigo-500 mb-1"></view>
                <view class="text-xs font-medium text-fg">切换学期</view>
                <view class="text-xs text-fg-subtle">右上角 <view class="i-lucide-calendar-range w-3 h-3 inline-block align-middle"></view> 按钮</view>
              </view>

              <view class="bg-page rounded-lg px-3 py-2">
                <view class="i-lucide-calendar-days w-4 h-4 text-teal-500 mb-1"></view>
                <view class="text-xs font-medium text-fg">显示周末</view>
                <view class="text-xs text-fg-subtle">右上角 <view class="i-lucide-calendar-days w-3 h-3 inline-block align-middle"></view> 按钮</view>
              </view>

              <view class="bg-page rounded-lg px-3 py-2">
                <view class="i-lucide-eye w-4 h-4 text-cyan-500 mb-1"></view>
                <view class="text-xs font-medium text-fg">全部课程</view>
                <view class="text-xs text-fg-subtle">右上角 <view class="i-lucide-eye w-3 h-3 inline-block align-middle"></view> 显示非本周</view>
              </view>
            </view>
          </view>
        </scroll-view>

        <!-- 底部按钮 -->
        <view class="px-4 pb-5 pt-3 flex gap-3 shrink-0">
          <view
            @tap="handleHelpModalConfirm(true)"
            class="bg-brand text-white text-center py-2 flex-1 rounded-lg text-sm font-medium active:bg-brand"
          >
            不再显示
          </view>
          <view
            @tap="handleHelpModalConfirm(false)"
            class="bg-surface-muted text-fg text-center py-2 flex-1 rounded-lg text-sm font-medium active:bg-line"
          >
            我知道了
          </view>
        </view>
      </view>
    </view>

    <!-- 新学期变更提示弹窗 -->
    <semester-change-modal
      :visible="showSemesterChangeModal"
      :new-semester="newSemesterName"
      @confirm="handleSemesterChangeConfirm"
    />

    <!-- 学期切换弹窗 -->
    <view v-if="showSemesterModal" class="fixed inset-0 z-50 flex items-center justify-center px-6" :catch-move="true">
      <!-- 遮罩层 -->
      <view
        class="absolute inset-0 bg-overlay"
        @tap="showSemesterModal = false"
      ></view>

      <!-- 弹窗内容 -->
      <view class="relative bg-surface rounded-lg max-w-sm w-full overflow-hidden">
        <!-- 标题 -->
        <view class="flex items-center justify-between gap-2 px-6 pt-4 pb-3 shrink-0">
          <view class="flex items-center gap-2">
            <view class="i-lucide-calendar-range w-5 h-5 text-fg-subtle"></view>
          <view class="text-fg">切换学期</view>
          </view>
          <view @tap="showSemesterModal = false" class="i-lucide-x w-5 h-5 text-fg-subtle"></view>
        </view>

        <!-- 学期列表 -->
        <scroll-view :scroll-y="true" style="max-height: 50vh;">
          <view class="px-6 py-4">
            <view class="space-y-2">
              <view
                v-for="semester in scheduleStore.semesterList"
                :key="semester.id"
                @tap="handleSemesterSelect(semester.id)"
                class="flex items-center justify-between px-3 py-2 rounded-lg border-2 transition-all active:scale-98"
                :class="semester.id === scheduleStore.semester ? 'border-brand bg-brand-soft' : 'border-line bg-page active:bg-surface-muted'"
              >
                <view class="flex-1">
                  <view :class="semester.id === scheduleStore.semester ? 'text-brand' : 'text-fg'">
                    {{ semester.id }}
                  </view>
                  <view class="text-xs text-fg-muted mt-1">
                    {{ formatSemesterInfo(semester) }}
                  </view>
                </view>
              </view>
            </view>
          </view>
        </scroll-view>

        <!-- 底部按钮 -->
        <view class="px-6 pb-4 pt-4 shrink-0">
          <view
            @tap="showSemesterModal = false"
            class="bg-surface-muted text-fg text-center py-2 px-4 rounded-lg font-medium active:bg-line"
          >
            取消
          </view>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup>
import { useThemePage } from '../../composables/useThemePage'
import { ref, onMounted, watch } from 'vue'
import Taro from '@tarojs/taro'
import { useScheduleStore } from '../../stores/schedule'
import { useAuthStore } from '../../stores/auth'
import { BIZ_STATUS_CODES } from '../../utils/constants'
import ScheduleTable from './components/ScheduleTable.vue'
import CourseDetailModal from './components/CourseDetailModal.vue'
import CourseEditModal from './components/CourseEditModal.vue'
import SemesterChangeModal from './components/SemesterChangeModal.vue'

const themeStore = useThemePage()

// 定义组件名称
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
let hasShownNoScheduleTip = false

// 编辑相关状态
const editModalVisible = ref(false)
const editingCourse = ref(null)
const editTimeInfo = ref(null)
const editOperationType = ref('add')
const originalCourse = ref(null)

// 按钮动画状态
const previousWeekAnimate = ref(false)
const nextWeekAnimate = ref(false)

// 处理手势动画
const handleSwipeGesture = (direction) => {
  if (direction === 'previous') {
    // 触发上一周按钮动画
    previousWeekAnimate.value = true
    setTimeout(() => {
      previousWeekAnimate.value = false
    }, 200)
  } else if (direction === 'next') {
    // 触发下一周按钮动画
    nextWeekAnimate.value = true
    setTimeout(() => {
      nextWeekAnimate.value = false
    }, 200)
  }
}

// 处理绑定班级
const handleBindClass = () => {
  if (!authStore.isLoggedIn) {
    Taro.navigateTo({ url: '/pages/login/index' })
    return
  }

  Taro.navigateTo({ url: '/pages/schedule/schedule-bind/index' })
}

// 上一周
const previousWeek = () => {
  if (scheduleStore.currentWeek > 1) {
    scheduleStore.setCurrentWeek(scheduleStore.currentWeek - 1)
    handleSwipeGesture('previous')
  }
}

// 下一周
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

const applyWeekendVisibility = () => {
  if (weekendUserPref.value === true) {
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
  try {
    Taro.setStorageSync(WEEKEND_PREF_KEY, showWeekend.value)
  } catch (error) {
    console.error('保存周末显示偏好失败', error)
  }
}

watch(
  () => [scheduleStore.currentWeek, scheduleStore.courseData],
  applyWeekendVisibility
)

// 切换非本周课程显示
const toggleNotCurrentWeek = () => {
  showNotCurrentWeek.value = !showNotCurrentWeek.value
  try {
    Taro.setStorageSync(NOT_CURRENT_WEEK_PREF_KEY, showNotCurrentWeek.value)
  } catch (error) {
    console.error('保存非本周课程显示偏好失败', error)
  }
}

// 处理课程点击
const handleCourseClick = (course) => {
  selectedCourse.value = course
}

// 关闭课程详情
const handleCloseDetail = () => {
  selectedCourse.value = null
}

// 处理空格子点击（添加课程）
const handleEmptyCellClick = (timeInfo) => {
  editingCourse.value = null
  editTimeInfo.value = timeInfo
  editOperationType.value = 'add'
  originalCourse.value = null
  editModalVisible.value = true
}

// 处理编辑课程
const handleEditCourse = (data) => {
  editingCourse.value = data.course
  editTimeInfo.value = data.timeInfo
  editOperationType.value = 'edit'
  originalCourse.value = data.course
  selectedCourse.value = null // 关闭详情弹窗
  editModalVisible.value = true // 打开编辑弹窗
}

// 处理添加新课程（从课程详情页添加）
const handleAddNewCourse = (data) => {
  editingCourse.value = null
  editTimeInfo.value = data.timeInfo
  editOperationType.value = 'add'
  originalCourse.value = null
  selectedCourse.value = null // 关闭详情弹窗
  editModalVisible.value = true // 打开编辑弹窗
}

// 处理删除课程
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

// 关闭编辑弹窗
const handleCloseEdit = () => {
  editModalVisible.value = false
  editingCourse.value = null
  editTimeInfo.value = null
  editOperationType.value = 'add'
  originalCourse.value = null
}

const handleSubmitCourse = async (submitData) => {
  if (!editTimeInfo.value) return

  try {
    const { courseData, operationType, originalCourse: originalCourseData } = submitData
    const index = scheduleStore.calculateCourseIndex(editTimeInfo.value.dayIndex, editTimeInfo.value.period)
    await scheduleStore.editCourseCell(scheduleStore.semester, index, courseData, operationType, originalCourseData)

    // 清理状态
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

  }
}

// 处理周点击
const handleWeekClick = () => {
  showWeekSelector.value = true
}

// 选择周
const handleWeekSelect = (week) => {
  scheduleStore.setCurrentWeek(week)
  showWeekSelector.value = false
}

// 关闭周选择器
const handleCloseWeekSelector = () => {
  showWeekSelector.value = false
}

// 处理切换学期图标点击
const handleSemesterClick = async () => {
  try {
    // 强制刷新学期配置
    await scheduleStore.fetchSemesterConfig(true)

    // 直接显示学期切换弹窗，不再检查和弹出新学期提示
    showSemesterModal.value = true
  } catch (error) {
    console.error('获取学期配置失败:', error)

    // 即使获取失败也显示弹窗，使用缓存数据
    showSemesterModal.value = true
  }
}

// 格式化学期信息
const formatSemesterInfo = (semester) => {
  const startDate = new Date(semester.startDate)
  const formattedDate = `${startDate.getFullYear()}-${String(startDate.getMonth() + 1).padStart(2, '0')}-${String(startDate.getDate()).padStart(2, '0')}`
  return `开始日期: ${formattedDate}`
}

const isCourseTableNotFoundError = (error) => {
  return Number(error?.businessStatusCode) === BIZ_STATUS_CODES.COURSE_TABLE_SCHEDULE_NOT_FOUND
}

const showCourseTableNotFoundModal = () => {
  Taro.showModal({
    title: '该学期暂无课表',
    content: '你的班级在该学期还没有课表，可能尚未入学或课表暂未录入，请选择其他学期查看。',
    showCancel: false,
    confirmText: '知道了'
  })
}

// 处理学period切换
const handleSemesterSelect = async (semesterId) => {
  if (semesterId === scheduleStore.semester) {
    showSemesterModal.value = false
    return
  }

  try {
    Taro.showLoading({ title: '加载中...', mask: true })
    await scheduleStore.switchSemester(semesterId)
    showSemesterModal.value = false
    hasShownNoScheduleTip = false

    Taro.showToast({
      title: '切换成功',
      icon: 'success'
    })
  } catch (error) {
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
    Taro.hideLoading()
  }
}

// 检查是否需要显示功能指示弹窗
const shouldShowHelpModal = () => {
  try {
    const dontShowHelpModal = Taro.getStorageSync('dontShowHelpModal')
    // 任一功能未禁用都应显示
    return !dontShowHelpModal
  } catch (error) {
    console.error('读取存储失败:', error)
    return true
  }
}

// 处理功能指示弹窗确认
const handleHelpModalConfirm = (dontShowAgain = false) => {
  if (dontShowAgain) {
    try {
      // 同时设置两个标志，表示用户不再需要任何提示
      Taro.setStorageSync('dontShowHelpModal', true)
    } catch (error) {
      console.error('保存存储失败:', error)
    }
  }
  showHelpModal.value = false
}

// 显示功能指示弹窗
const showHelpGuide = () => {
  if (shouldShowHelpModal()) {
    showHelpModal.value = true

  }
}

// 加载课程表数据的函数
const loadCourseData = async () => {
  if (authStore.userClass && !scheduleStore.isLoading) {
    try {
      if (Object.keys(scheduleStore.courseData).length === 0) {
        await scheduleStore.initialize()
      } else {
        await scheduleStore.fetchCourseTable()
      }
      hasShownNoScheduleTip = false

      // 如果学期发生变更，提示用户
      if (scheduleStore.hasChanged) {
        newSemesterName.value = scheduleStore.newSemester
        showSemesterChangeModal.value = true
      }

      applyWeekendVisibility()

      // 如果是首次加载，显示功能指示弹窗
      if (Object.keys(scheduleStore.courseData).length > 0) {
        showHelpGuide()
      }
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

// 处理新学期确认
const handleSemesterChangeConfirm = async () => {
  showSemesterChangeModal.value = false
  try {
    Taro.showLoading({ title: '切换中...', mask: true })
    await scheduleStore.switchSemester(newSemesterName.value)
    scheduleStore.acknowledgeCurrentSemester()
    hasShownNoScheduleTip = false
    Taro.showToast({
      title: '切换成功',
      icon: 'success'
    })
  } catch (error) {
    if (isCourseTableNotFoundError(error)) {
      console.warn('新学期暂无课表:', newSemesterName.value)
      showCourseTableNotFoundModal()
    } else {
      console.error('切换学期失败:', error)
      Taro.showToast({
        title: '切换失败',
        icon: 'error'
      })
    }
  } finally {
    Taro.hideLoading()
  }
}

const reloadScheduleHandler = () => {
  loadCourseData()
}

// 页面加载时初始化
onMounted(async () => {
  Taro.eventCenter.on('reloadSchedule', reloadScheduleHandler)
})

Taro.useUnload(() => {
  Taro.eventCenter.off('reloadSchedule', reloadScheduleHandler)
})

// 页面显示时检查是否需要重新加载数据
Taro.useDidShow(async () => {
    await loadCourseData()
})

Taro.useShareAppMessage((res) => {
    if (res.from === 'button') {
    }
    return {
      title: '江理一起来学课程表',
      path: '/pages/schedule/index',
    }
  })

Taro.useShareTimeline((res) => {
    if (res.from === 'button') {
    }
    return {
      title: '江理一起来学课程表',
      path: '/pages/schedule/index',
    }
  })
</script>

<style scoped>
</style>
