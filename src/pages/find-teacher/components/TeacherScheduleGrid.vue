<template>
  <view class="schedule-grid flex flex-col h-full bg-surface">
    <view class="flex items-center py-1 border-b border-line grid-line">
      <view class="w-8"></view>
      <view
        v-for="(day, index) in displayDays"
        :key="day.name"
        class="flex-1 text-center"
      >
        <view
          class="text-xs"
          :class="isTodayColumn(index) ? 'text-brand font-bold' : 'text-fg'"
        >
          {{ day.name }}
        </view>
        <view
          v-if="day.date"
          class="text-xs"
          :class="isTodayColumn(index) ? 'text-brand font-bold' : 'text-fg-muted'"
        >
          {{ day.date }}
        </view>
      </view>
    </view>

    <view
      class="flex-1 flex"
      @touchstart="handleTouchStart"
      @touchmove="handleTouchMove"
      @touchend="handleTouchEnd"
    >
      <view class="w-8 flex flex-col border-r border-line grid-line">
        <view
          v-for="timeSlot in timeSlots"
          :key="timeSlot.period"
          class="flex-1 flex flex-col items-center justify-center border-b border-line grid-line"
        >
          <view class="text-xs text-fg-muted">{{ timeSlot.time.split('-')[0] }}</view>
          <view class="text-xs text-fg-muted">{{ timeSlot.time.split('-')[1] }}</view>
        </view>
      </view>

      <view class="flex-1 overflow-hidden relative">
        <view class="absolute inset-0 flex flex-col">
          <view
            v-for="timeSlot in timeSlots"
            :key="timeSlot.period"
            class="flex flex-1 border-b border-line grid-line"
          >
            <view
              v-for="(day, dayIndex) in displayDays"
              :key="`${timeSlot.period}-${dayIndex}`"
              class="flex-1 p-[2px] border-r border-line grid-line flex justify-center items-center min-w-0"
              :class="{ 'border-r-0': dayIndex === displayDays.length - 1 }"
              @tap="handleCellTap(timeSlot.period, dayIndex)"
            >
              <view
                v-if="getCell(timeSlot.period, dayIndex)"
                class="relative h-full w-full min-w-0 flex flex-col shrink-0 rounded-md p-2 shadow-sm overflow-hidden active:scale-95"
                :class="[
                  getCourseColorConfig(getCell(timeSlot.period, dayIndex))?.backgroundColor,
                  getCourseColorConfig(getCell(timeSlot.period, dayIndex))?.textColor
                ]"
              >
                <view class="text-xs font-bold leading-tight mb-1 line-clamp-2">
                  {{ getCell(timeSlot.period, dayIndex).course_name }}
                </view>
                <view class="text-xs line-clamp-2">
                  {{ classroomText(getCell(timeSlot.period, dayIndex)) }}
                </view>
                <view
                  v-if="getCell(timeSlot.period, dayIndex).hasMultipleCourses"
                  class="absolute bottom-1 right-1 bg-surface/95 text-xs px-1 rounded-full font-bold"
                  :class="getCourseColorConfig(getCell(timeSlot.period, dayIndex))?.textColor"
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
</template>

<script setup>
import { computed, ref } from 'vue'
import { WEEK_DAYS, TIME_SLOTS, COURSE_COLORS } from '../../../utils/constants'
import { jsDayToWeekday } from '../../../composables/useScheduleIndex'

const props = defineProps({
  offerings: {
    type: Array,
    default: () => [],
  },
  week: {
    type: Number,
    default: 1,
  },
  currentWeek: {
    type: Number,
    default: 0,
  },
  startDate: {
    type: String,
    default: '',
  },
  showWeekend: {
    type: Boolean,
    default: false,
  },
  maxWeeks: {
    type: Number,
    default: 20,
  },
})

const emit = defineEmits(['course-click', 'swipe-gesture'])

const timeSlots = computed(() => (
  Object.keys(TIME_SLOTS).map((period) => ({
    period: Number(period),
    time: TIME_SLOTS[period],
  }))
))

const getDateForDay = (dayIndex) => {
  if (!props.startDate || !props.week) return ''
  const start = new Date(String(props.startDate).replace(/-/g, '/'))
  if (Number.isNaN(start.getTime())) return ''
  const target = new Date(start)
  target.setDate(target.getDate() + (props.week - 1) * 7 + dayIndex)
  return `${target.getMonth() + 1}/${target.getDate()}`
}

const displayDays = computed(() => {
  const days = props.showWeekend ? WEEK_DAYS : WEEK_DAYS.slice(0, 5)
  return days.map((name, index) => ({
    name,
    date: getDateForDay(index),
    index,
  }))
})

const isTodayColumn = (dayIndex) => {
  if (!props.currentWeek || props.week !== props.currentWeek) return false
  return jsDayToWeekday(new Date().getDay()) === dayIndex + 1
}

const cellMap = computed(() => {
  const map = {}
  props.offerings.forEach((item) => {
    const weekday = Number(item?.weekday) || 0
    const period = Number(item?.period) || 0
    if (!weekday || !period) return
    const key = `${weekday}-${period}`
    if (!map[key]) map[key] = []
    map[key].push(item)
  })
  return map
})

const getCell = (period, dayIndex) => {
  const items = cellMap.value[`${dayIndex + 1}-${period}`] || []
  if (!items.length) return null
  return {
    ...items[0],
    hasMultipleCourses: items.length > 1,
    allCourses: items,
    totalCourses: items.length,
    dayIndex,
    period,
    dayName: WEEK_DAYS[dayIndex],
    time: TIME_SLOTS[period],
  }
}

const classroomText = (item) => {
  const name = item?.classroom_name || ''
  return name ? `@${name}` : ''
}

const hashCode = (value) => {
  const text = String(value || '')
  let hash = 0
  for (let i = 0; i < text.length; i += 1) {
    hash = ((hash << 5) - hash) + text.charCodeAt(i)
    hash |= 0
  }
  return hash
}

const getCourseColorConfig = (item) => {
  if (!item) return null
  const colorKey = item.course_name || item.classroom_name || 'course'
  const colorIndex = Math.abs(hashCode(colorKey)) % COURSE_COLORS.length
  return COURSE_COLORS[colorIndex]
}

const touchState = ref({
  startX: 0,
  startY: 0,
  startTime: 0,
  isMoving: false,
})

const handleTouchStart = (e) => {
  const touch = e.touches?.[0]
  if (!touch) return
  touchState.value = {
    startX: touch.clientX,
    startY: touch.clientY,
    startTime: Date.now(),
    isMoving: false,
  }
}

const handleTouchMove = (e) => {
  if (!e.touches?.[0]) return
  const touch = e.touches[0]
  const deltaX = Math.abs(touch.clientX - touchState.value.startX)
  const deltaY = Math.abs(touch.clientY - touchState.value.startY)
  if (deltaX > 10 && deltaX > deltaY) {
    touchState.value.isMoving = true
    e.preventDefault()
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
  const isValidSwipe = Math.abs(deltaX) > 50
    && Math.abs(deltaX) > Math.abs(deltaY)
    && deltaTime < 500

  if (isValidSwipe) {
    if (deltaX > 0 && props.week > 1) {
      emit('swipe-gesture', 'previous')
    } else if (deltaX < 0 && props.week < props.maxWeeks) {
      emit('swipe-gesture', 'next')
    }
  }

  touchState.value = { startX: 0, startY: 0, startTime: 0, isMoving: false }
}

const handleCellTap = (period, dayIndex) => {
  const cell = getCell(period, dayIndex)
  if (!cell) return
  emit('course-click', cell)
}
</script>
