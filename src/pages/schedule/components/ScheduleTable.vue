<template>
  <view class="schedule-grid flex flex-col h-full bg-surface">
    <!-- 课程表头部 - 星期 -->
    <view
      class="flex items-center py-1.5 border-b border-line grid-line"
      @tap="goToCurrentWeek"
    >
      <view class="w-10 shrink-0" style="min-width: 40px;"></view>
      <view
        v-for="(day, index) in displayDays"
        :key="index"
        class="flex-1 text-center items-center justify-center"
      >
        <view
          class="text-xs leading-tight"
          :class="day.isToday ? 'text-brand font-bold' : 'text-fg'"
        >
          {{ day.name }}
        </view>
        <view
          class="text-xs leading-tight mt-0.5 tabular-nums"
          :class="day.isToday ? 'text-brand font-bold' : 'text-fg-muted'"
        >
          {{ day.displayDate }}
        </view>
      </view>
    </view>

    <!-- 课程表内容 - 可滑动区域 -->
    <view class="flex-1 flex min-h-0">
      <!-- 时间列 - 固定不滑动 -->
      <view class="w-10 flex flex-col border-r border-line grid-line shrink-0" style="min-width: 40px;">
        <view
          v-for="timeSlot in timeSlots"
          :key="timeSlot.period"
          class="flex-1 flex flex-col items-center justify-center border-b border-line grid-line min-h-0 px-0.5"
        >
          <view class="text-xs text-fg-muted leading-tight tabular-nums">{{ timeSlot.startTime }}</view>
          <view class="w-px h-2.5 my-1 bg-line" aria-hidden="true"></view>
          <view class="text-xs text-fg-muted leading-tight tabular-nums">{{ timeSlot.endTime }}</view>
        </view>
      </view>

      <!-- 课程内容容器 - 可滑动 -->
      <view
        class="flex-1 overflow-hidden relative"
        @touchstart="handleTouchStart"
        @touchmove="handleTouchMove"
        @touchend="handleTouchEnd"
      >
        <!-- 滑动容器 -->
        <view class="w-full h-full movable-view">
          <!-- 当前周课程内容 -->
          <view class="absolute inset-0 flex flex-col">
            <view
              v-for="timeSlot in timeSlots"
              :key="timeSlot.period"
              class="flex flex-1 border-b border-line grid-line min-h-0"
            >
              <!-- 课程列 -->
              <view
                v-for="(day, dayIndex) in displayDays"
                :key="dayIndex"
                class="flex-1 py-[2px] border-r border-line grid-line flex justify-center items-center min-w-0 h-full"
                :class="[showWeekend ? 'px-px' : 'px-[2px]', { 'border-r-0': dayIndex === displayDays.length - 1 }]"
                @tap="handleCourseClick(timeSlot.period, dayIndex)"
              >
                <!-- 课程卡片：预计算缓存与 O(1) 字典查表 -->
                <view
                  v-if="getCell(timeSlot.period, dayIndex)"
                  class="relative h-full w-full min-w-0 flex flex-col shrink-0 text-xs rounded-md shadow-sm overflow-hidden active:scale-95 transition-transform"
                  :class="[
                    showWeekend ? 'px-1 py-1 leading-[1.15]' : 'p-1.5 leading-tight',
                    getCell(timeSlot.period, dayIndex).colorConfig.backgroundColor,
                    getCell(timeSlot.period, dayIndex).colorConfig.textColor,
                    getCell(timeSlot.period, dayIndex).focused ? 'schedule-tile-focused' : '',
                    revealActive && !getCell(timeSlot.period, dayIndex).focused ? 'schedule-tile-reveal' : ''
                  ]"
                  :style="revealActive ? { animationDelay: `${(dayIndex + timeSlot.period - 1) * 24}ms` } : undefined"
                >
                  <view class="font-bold line-clamp-2" :class="showWeekend ? 'mb-0.5 break-all' : 'mb-1'">
                    {{ getCell(timeSlot.period, dayIndex).course }}
                  </view>
                  <view
                    v-if="getCell(timeSlot.period, dayIndex).room.building"
                    class="shrink-0"
                    :class="[
                      getCell(timeSlot.period, dayIndex).room.number ? 'truncate' : 'line-clamp-2 break-all',
                      showWeekend ? 'tracking-tight' : ''
                    ]"
                  >@{{ getCell(timeSlot.period, dayIndex).room.building }}</view>
                  <view
                    v-if="getCell(timeSlot.period, dayIndex).room.number"
                    class="flex flex-wrap shrink-0"
                    :class="{ 'tracking-tight': showWeekend }"
                  >
                    <text v-if="!getCell(timeSlot.period, dayIndex).room.building">@</text>
                    <text class="min-w-0 break-words">{{ getCell(timeSlot.period, dayIndex).room.number }}</text>
                  </view>
                  <view class="flex-1 min-h-0 overflow-hidden">
                    <view
                      v-if="getCell(timeSlot.period, dayIndex).displayTeacher"
                      class="line-clamp-1 opacity-90"
                      :class="showWeekend ? 'tracking-tight' : 'leading-snug'"
                    >
                      {{ getCell(timeSlot.period, dayIndex).displayTeacher }}
                    </view>
                  </view>
                  <!-- 多课程指示器 -->
                  <view
                    v-show="getCell(timeSlot.period, dayIndex).hasMultipleCourses"
                    class="self-end shrink-0 mt-0.5 bg-surface shadow-xs text-xs px-1.5 py-0.5 rounded-full font-bold leading-none tabular-nums"
                    :class="getCell(timeSlot.period, dayIndex).colorConfig.textColor"
                  >
                    +{{ getCell(timeSlot.period, dayIndex).totalCourses - 1 }}
                  </view>
                </view>
              </view>
            </view>
          </view>
        </view>
      </view>
    </view>

    <!-- 回到本周悬浮按钮 -->
    <view
      v-if="!scheduleStore.isSemesterMismatch && scheduleStore.isInSemesterWeek && scheduleStore.currentWeek !== scheduleStore.currentWeekNumber"
      class="fixed bottom-4 right-4 z-40 flex items-center gap-1.5 rounded-full bg-elevated text-brand px-4 py-2.5 text-sm font-medium border border-line shadow-lg active:scale-95 transition-transform"
      role="button"
      @tap="goToCurrentWeek"
    >
      <view class="i-lucide-corner-down-left w-4 h-4"></view>
      <text>回到本周</text>
    </view>
  </view>
</template>

<script setup>
import { computed, ref } from 'vue'
import Taro from '@tarojs/taro'
import { splitClassroom } from '../../../utils/classroom'
import { useScheduleStore } from '../../../stores/schedule'
import { WEEK_DAYS, TIME_SLOTS, COURSE_COLORS } from '../../../utils/constants'

const props = defineProps({
  focusedCourse: Object,
  showWeekend: {
    type: Boolean,
    default: false
  },
  showNotCurrentWeek: {
    type: Boolean,
    default: false
  },
  revealActive: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['course-click', 'empty-cell-click', 'swipe-gesture'])

const scheduleStore = useScheduleStore()

const getTodayDateString = () => {
  const today = new Date()
  return `${today.getFullYear()}/${today.getMonth() + 1}/${today.getDate()}`
}

// 响应式今日日期：页面切回前台时刷新，避免跨零点高亮停留在昨天
const todayDateString = ref(getTodayDateString())

Taro.useDidShow(() => {
  const latest = getTodayDateString()
  if (todayDateString.value !== latest) {
    todayDateString.value = latest
  }
})

// 过滤工号/编号前缀的教师姓名
const cleanTeacher = (t) => {
  if (!t) return ''
  return String(t).trim().replace(/^[A-Za-z0-9]+[,\s，、]\s*/, '').trim() || String(t).trim()
}

// 课程时间段
const timeSlots = computed(() => {
  return Object.keys(TIME_SLOTS).map((period) => {
    const [startTime = '', endTime = ''] = TIME_SLOTS[period].split('-')
    return {
      period: parseInt(period, 10),
      time: TIME_SLOTS[period],
      startTime,
      endTime
    }
  })
})

// 按周缓存星期日期信息
const displayDaysByWeek = computed(() => {
  const map = {}
  const days = props.showWeekend ? WEEK_DAYS : WEEK_DAYS.slice(0, 5)
  const rawStart = scheduleStore.semesterStartDate
  const startDate = rawStart instanceof Date
    ? new Date(rawStart.getFullYear(), rawStart.getMonth(), rawStart.getDate())
    : new Date()
  const todayStr = todayDateString.value
  const count = Math.max(1, Number(scheduleStore.maxWeeks) || 20)

  for (let w = 1; w <= count; w++) {
    const weekStart = new Date(startDate)
    weekStart.setDate(weekStart.getDate() + (w - 1) * 7)

    map[w] = days.map((dayName, index) => {
      const d = new Date(weekStart)
      d.setDate(d.getDate() + index)
      const dateStr = `${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()}`
      return {
        name: dayName,
        date: dateStr,
        displayDate: `${d.getMonth() + 1}/${d.getDate()}`,
        isToday: dateStr === todayStr,
        index
      }
    })
  }
  return map
})

// 当前周显示的天数
const displayDays = computed(() => {
  const w = scheduleStore.currentWeek
  return displayDaysByWeek.value[w] || []
})

// 回到当前周
const goToCurrentWeek = () => {
  const currentWeekNumber = scheduleStore.currentWeekNumber
  if (currentWeekNumber < 1 || currentWeekNumber > scheduleStore.maxWeeks) {
    return
  }
  scheduleStore.setCurrentWeek(currentWeekNumber)
}

// 按周与位置预计算并缓存课程单元格映射
const cellMapByWeek = computed(() => {
  const map = {}
  const count = Math.max(1, Number(scheduleStore.maxWeeks) || 20)
  const data = scheduleStore.courseData || {}
  const showNotCurrent = props.showNotCurrentWeek

  for (let w = 1; w <= count; w++) {
    map[w] = {}
  }

  for (let dayIndex = 0; dayIndex < 7; dayIndex++) {
    for (let period = 1; period <= 5; period++) {
      const courseIndex = dayIndex * 5 + period
      const courses = data[courseIndex.toString()]
      if (!Array.isArray(courses) || courses.length === 0) continue

      for (let w = 1; w <= count; w++) {
        const currentWeekCourses = courses.filter((course) =>
          scheduleStore.isCourseInWeek(course.week, w)
        )
        const notCurrentWeekCourses = courses.filter((course) =>
          !scheduleStore.isCourseInWeek(course.week, w)
        )

        let targetCourse = null
        let isCurrent = true

        if (currentWeekCourses.length > 0) {
          targetCourse = currentWeekCourses[0]
          isCurrent = true
        } else if (showNotCurrent && notCurrentWeekCourses.length > 0) {
          targetCourse = notCurrentWeekCourses[0]
          isCurrent = false
        }

        if (targetCourse) {
          const focus = props.focusedCourse
          const focused = focus && focus.dayIndex === dayIndex && focus.period === period && w === focus.week
          if (focused) {
            const index = currentWeekCourses.findIndex(item => item.course === focus.name
              && item.classroom === focus.classroom && item.teacher === focus.teacher)
            if (index > 0) {
              targetCourse = currentWeekCourses[index]
              currentWeekCourses.splice(index, 1)
              currentWeekCourses.unshift(targetCourse)
            }
          }
          const allCoursesForModal = showNotCurrent
            ? [...currentWeekCourses, ...notCurrentWeekCourses]
            : currentWeekCourses

          let colorConfig
          if (!isCurrent) {
            colorConfig = {
              backgroundColor: 'bg-surface-muted',
              textColor: 'text-fg-muted'
            }
          } else {
            const colorKey = `${targetCourse.course}-${targetCourse.teacher}`
            let colorIndex = scheduleStore.courseColors.get(colorKey)
            if (colorIndex === undefined) {
              colorIndex = scheduleStore.generateCourseColorIndex(colorKey)
              scheduleStore.courseColors.set(colorKey, colorIndex)
            }
            colorConfig = COURSE_COLORS[colorIndex % COURSE_COLORS.length]
          }

          map[w][`${dayIndex}-${period}`] = {
            ...targetCourse,
            focused,
            room: splitClassroom(targetCourse.classroom),
            displayTeacher: cleanTeacher(targetCourse.teacher),
            hasMultipleCourses: allCoursesForModal.length > 1,
            allCourses: allCoursesForModal,
            totalCourses: allCoursesForModal.length,
            isCurrentWeek: isCurrent,
            colorConfig,
            period,
            dayIndex
          }
        }
      }
    }
  }

  return map
})

const currentCells = computed(() => {
  const w = scheduleStore.currentWeek
  return cellMapByWeek.value[w] || {}
})

const getCell = (period, dayIndex) => {
  return currentCells.value[`${dayIndex}-${period}`] || null
}

const handleCourseClick = (period, dayIndex) => {
  const cell = getCell(period, dayIndex)
  const days = displayDays.value
  const timeInfo = {
    period,
    dayIndex,
    dayName: days[dayIndex]?.name || '',
    time: TIME_SLOTS[period]
  }

  if (cell) {
    emit('course-click', {
      ...cell,
      ...timeInfo
    })
  } else {
    emit('empty-cell-click', timeInfo)
  }
}

const touchState = ref({
  startX: 0,
  startY: 0,
  startTime: 0,
  isMoving: false
})

const handleTouchStart = (e) => {
  const touch = e.touches?.[0]
  if (!touch) return
  touchState.value = {
    startX: touch.clientX,
    startY: touch.clientY,
    startTime: Date.now(),
    isMoving: false
  }
}

const handleTouchMove = (e) => {
  if (!e.touches?.[0]) return

  const touch = e.touches[0]
  const deltaX = Math.abs(touch.clientX - touchState.value.startX)
  const deltaY = Math.abs(touch.clientY - touchState.value.startY)

  if (deltaX > 10 && deltaX > deltaY) {
    touchState.value.isMoving = true
    if (e.cancelable && typeof e.preventDefault === 'function') {
      e.preventDefault()
    }
  }
}

const handleTouchEnd = (e) => {
  if (!touchState.value.isMoving) {
    touchState.value = { startX: 0, startY: 0, startTime: 0, isMoving: false }
    return
  }

  const touch = e.changedTouches?.[0]
  if (!touch) return
  const deltaX = touch.clientX - touchState.value.startX
  const deltaY = touch.clientY - touchState.value.startY
  const deltaTime = Date.now() - touchState.value.startTime

  const isValidSwipe =
    Math.abs(deltaX) > 50 &&
    Math.abs(deltaX) > Math.abs(deltaY) &&
    deltaTime < 500

  if (isValidSwipe) {
    const currentWeek = scheduleStore.currentWeek

    if (deltaX > 0) {
      if (currentWeek > 1) {
        scheduleStore.setCurrentWeek(currentWeek - 1)
        emit('swipe-gesture', 'previous')
      }
    } else if (currentWeek < scheduleStore.maxWeeks) {
      scheduleStore.setCurrentWeek(currentWeek + 1)
      emit('swipe-gesture', 'next')
    }
  }

  touchState.value = { startX: 0, startY: 0, startTime: 0, isMoving: false }
}
</script>

<style>
.schedule-tile-focused {
  box-shadow: inset 0 0 0 2px currentColor;
  animation: schedule-focus-pulse 720ms ease-in-out 2;
}

@keyframes schedule-focus-pulse {
  50% {
    box-shadow: inset 0 0 0 3px currentColor;
  }
}

/* 网格线颜色见全局 app.css 的 .grid-line —— Taro 运行时不给节点加 scoped
   的 data-v 属性，scoped 选择器无法匹配运行时创建的节点，故使用非 scoped 样式。 */
@keyframes schedule-tile-enter {
  from {
    opacity: 0;
    transform: translateY(10rpx) scale(0.97);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

.schedule-tile-reveal {
  animation: schedule-tile-enter 340ms cubic-bezier(0.22, 1, 0.36, 1) both;
}

@media (prefers-reduced-motion: reduce) {
  .schedule-tile-focused,
  .schedule-tile-reveal {
    animation: none !important;
  }
}
</style>
