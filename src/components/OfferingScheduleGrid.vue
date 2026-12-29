<template>
  <view
    class="schedule-grid flex flex-col h-full bg-surface"
    style="padding-bottom: env(safe-area-inset-bottom);"
  >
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
          v-if="day.date"
          class="text-xs leading-tight mt-0.5"
          :class="day.isToday ? 'text-brand font-bold' : 'text-fg-muted'"
        >
          {{ day.date }}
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
          <view class="text-xs text-fg-muted leading-tight tabular-nums">{{ timeSlot.time.split('-')[0] }}</view>
          <view class="w-px h-2.5 my-1 bg-line" aria-hidden="true"></view>
          <view class="text-xs text-fg-muted leading-tight tabular-nums">{{ timeSlot.time.split('-')[1] }}</view>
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
                @tap="handleCellTap(timeSlot.period, dayIndex)"
              >
                <!-- 课程卡片：所有属性在 computed 中预计算，消除模板内重复函数调用 -->
                <view
                  v-if="getCell(timeSlot.period, dayIndex)"
                  class="relative h-full w-full min-w-0 flex flex-col shrink-0 text-xs rounded-md shadow-sm overflow-hidden active:scale-95"
                  :class="[
                    showWeekend ? 'px-1 py-1 leading-[1.15]' : 'px-1 py-1.5 leading-tight',
                    getCell(timeSlot.period, dayIndex).colorConfig.backgroundColor,
                    getCell(timeSlot.period, dayIndex).colorConfig.textColor
                  ]"
                >
                  <view class="font-bold mb-0.5 line-clamp-2 break-all">
                    {{ getCell(timeSlot.period, dayIndex).title }}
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
                      v-if="getCell(timeSlot.period, dayIndex).teacher"
                      class="line-clamp-1"
                    >
                      {{ getCell(timeSlot.period, dayIndex).teacher }}
                    </view>
                    <view
                      v-if="getCell(timeSlot.period, dayIndex).campus"
                      class="line-clamp-1"
                    >
                      {{ getCell(timeSlot.period, dayIndex).campus }}
                    </view>
                  </view>
                  <!-- 多课程指示器 -->
                  <view
                    v-show="getCell(timeSlot.period, dayIndex).hasMultipleCourses"
                    class="self-end shrink-0 bg-surface shadow-xs text-xs px-1.5 py-0.5 rounded-full font-bold leading-none tabular-nums"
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
  </view>
</template>

<script setup>
import { computed, ref } from 'vue'
import { WEEK_DAYS, TIME_SLOTS, COURSE_COLORS } from '../utils/constants'
import { splitClassroom } from '../utils/classroom'
import { jsDayToWeekday, isOfferingInWeek } from '../composables/useScheduleIndex'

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
  titleField: {
    type: String,
    default: 'course_name',
  },
  colorField: {
    type: String,
    default: 'course_name',
  },
  showTeacher: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits(['course-click', 'change-week', 'update:week', 'swipe-gesture'])

const timeSlots = computed(() => (
  Object.keys(TIME_SLOTS).map((period) => ({
    period: Number(period),
    time: TIME_SLOTS[period],
  }))
))

const displayDaysByWeek = computed(() => {
  const map = {}
  const days = props.showWeekend ? WEEK_DAYS : WEEK_DAYS.slice(0, 5)
  const hasStart = Boolean(props.startDate)
  const start = hasStart ? new Date(String(props.startDate).replace(/-/g, '/')) : null
  const isValidDate = start && !Number.isNaN(start.getTime())
  const count = Math.max(1, Number(props.maxWeeks) || 20)
  const todayWeekday = jsDayToWeekday(new Date().getDay())

  for (let w = 1; w <= count; w += 1) {
    if (isValidDate) {
      const weekStart = new Date(start)
      weekStart.setDate(weekStart.getDate() + (w - 1) * 7)
      map[w] = days.map((name, index) => {
        const d = new Date(weekStart)
        d.setDate(d.getDate() + index)
        return {
          name,
          date: `${d.getMonth() + 1}/${d.getDate()}`,
          isToday: Boolean(props.currentWeek && w === props.currentWeek && todayWeekday === index + 1),
          index,
        }
      })
    } else {
      map[w] = days.map((name, index) => ({
        name,
        date: '',
        isToday: Boolean(props.currentWeek && w === props.currentWeek && todayWeekday === index + 1),
        index,
      }))
    }
  }

  return map
})

const displayDays = computed(() => {
  const w = props.week || 1
  return displayDaysByWeek.value[w] || []
})

const cleanTeacher = (t) => {
  const teacher = String(t || '').trim()
  if (!teacher) return ''
  return teacher.replace(/^[A-Za-z0-9]+[,\s，、]\s*/, '').trim() || teacher
}

const formatCampus = (c) => {
  const campus = String(c || '').trim()
  if (!campus) return ''
  return campus.replace(/校区$/, '')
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

// 按周划分并预计算缓存课程单元格映射（先统一排序一次，再按周分发，消灭 20 周重复 localeCompare 开销）
const cellMapByWeek = computed(() => {
  const byWeek = {}
  const count = Math.max(1, Number(props.maxWeeks) || 20)

  for (let w = 1; w <= count; w += 1) {
    byWeek[w] = {}
  }

  const sortedOfferings = [...props.offerings].sort((a, b) => {
    const course = String(a?.course_name || '').localeCompare(String(b?.course_name || ''), 'zh')
    if (course !== 0) return course
    const campus = String(a?.campus || '').localeCompare(String(b?.campus || ''), 'zh')
    if (campus !== 0) return campus
    const teacher = String(a?.teacher_text || '').localeCompare(String(b?.teacher_text || ''), 'zh')
    if (teacher !== 0) return teacher
    return String(a?.classroom_name || '').localeCompare(String(b?.classroom_name || ''), 'zh')
  })

  sortedOfferings.forEach((item) => {
    const weekday = Number(item?.weekday) || 0
    const period = Number(item?.period) || 0
    if (!weekday || !period) return
    const key = `${weekday}-${period}`

    for (let w = 1; w <= count; w += 1) {
      if (isOfferingInWeek(item.week_text, w)) {
        if (!byWeek[w][key]) byWeek[w][key] = []
        byWeek[w][key].push(item)
      }
    }
  })

  for (let w = 1; w <= count; w += 1) {
    Object.keys(byWeek[w]).forEach((key) => {
      const items = byWeek[w][key]
      const [weekdayStr, periodStr] = key.split('-')
      const weekday = Number(weekdayStr)
      const period = Number(periodStr)
      const dayIndex = weekday - 1
      const topItem = items[0]

      const title = topItem[props.titleField] || topItem.course_name || topItem.teacher_text || ''
      const rawTeacher = cleanTeacher(topItem.teacher_text)
      const teacher = (props.showTeacher && rawTeacher && rawTeacher !== title) ? rawTeacher : ''
      const campus = formatCampus(topItem.campus)
      const classroom = topItem.classroom_name ? `@${String(topItem.classroom_name).trim()}` : ''

      const colorKey = topItem[props.colorField] || topItem.course_name || topItem.classroom_name || 'course'
      const colorIndex = Math.abs(hashCode(colorKey)) % COURSE_COLORS.length
      const colorConfig = COURSE_COLORS[colorIndex]

      byWeek[w][key] = {
        ...topItem,
        hasMultipleCourses: items.length > 1,
        allCourses: items,
        totalCourses: items.length,
        dayIndex,
        period,
        dayName: WEEK_DAYS[dayIndex],
        time: TIME_SLOTS[period],
        title,
        teacher,
        campus,
        classroom,
        room: splitClassroom(topItem.classroom_name),
        colorConfig,
      }
    })
  }

  return byWeek
})

const currentCells = computed(() => {
  const w = props.week || 1
  return cellMapByWeek.value[w] || {}
})

const getCell = (period, dayIndex) => {
  return currentCells.value[`${dayIndex + 1}-${period}`] || null
}

const handleCellTap = (period, dayIndex) => {
  const cell = getCell(period, dayIndex)
  if (!cell) return
  emit('course-click', cell)
}

const goToCurrentWeek = () => {
  if (props.currentWeek && props.currentWeek >= 1 && props.currentWeek <= props.maxWeeks) {
    emit('update:week', props.currentWeek)
    emit('change-week', props.currentWeek)
  }
}

// 手势相关的状态
const touchState = ref({
  startX: 0,
  startY: 0,
  startTime: 0,
  isMoving: false,
})

// 处理触摸开始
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

// 处理触摸移动
const handleTouchMove = (e) => {
  if (!e.touches?.[0]) return

  const touch = e.touches[0]
  const deltaX = Math.abs(touch.clientX - touchState.value.startX)
  const deltaY = Math.abs(touch.clientY - touchState.value.startY)

  // 如果水平移动距离大于垂直移动距离，且移动距离超过阈值，则认为是水平滑动
  if (deltaX > 10 && deltaX > deltaY) {
    touchState.value.isMoving = true
    if (e.cancelable && typeof e.preventDefault === 'function') {
      e.preventDefault()
    }
  }
}

// 处理触摸结束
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

  // 判断是否为有效的滑动手势
  const isValidSwipe =
    Math.abs(deltaX) > 50 &&
    Math.abs(deltaX) > Math.abs(deltaY) &&
    deltaTime < 500

  if (isValidSwipe) {
    const currentWeek = props.week || 1
    const maxWeeksCount = Math.max(1, Number(props.maxWeeks) || 20)

    if (deltaX > 0) {
      // 右滑 - 切换到上一周
      if (currentWeek > 1) {
        const newWeek = currentWeek - 1
        emit('update:week', newWeek)
        emit('change-week', newWeek)
        emit('swipe-gesture', 'previous')
      }
    } else {
      // 左滑 - 切换到下一周
      if (currentWeek < maxWeeksCount) {
        const newWeek = currentWeek + 1
        emit('update:week', newWeek)
        emit('change-week', newWeek)
        emit('swipe-gesture', 'next')
      }
    }
  }

  // 重置触摸状态
  touchState.value = { startX: 0, startY: 0, startTime: 0, isMoving: false }
}
</script>

<style scoped>
/* 网格线颜色见全局 app.css 的 .grid-line */
</style>
