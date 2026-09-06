<template>
  <view class="schedule-grid flex flex-col h-full bg-surface">
    <view class="flex-1 flex min-h-0 overflow-hidden">
      <!-- 时间列：固定在最左侧 -->
      <view class="w-8 flex flex-col shrink-0">
        <!-- 左上角占位：顶栏统一不加竖向框线，仅保留底部分割线 -->
        <view class="h-11 border-b border-line grid-line shrink-0" />
        <!-- 1-5节时间：只有课表格子区域才有边框 -->
        <view class="flex-1 flex flex-col border-r border-line grid-line min-h-0">
          <view
            v-for="timeSlot in timeSlots"
            :key="timeSlot.period"
            class="flex-1 flex flex-col items-center justify-center border-b border-line grid-line min-h-0"
          >
            <view class="text-xs text-fg-muted leading-tight">{{ timeSlot.time.split('-')[0] }}</view>
            <view class="text-xs text-fg-muted leading-tight mt-0.5">{{ timeSlot.time.split('-')[1] }}</view>
          </view>
        </view>
      </view>

      <!-- 课表主体 Swiper：左侧带框线，与左侧时间列通过 -ml-[1px] 在静止时重合为1px线条，拉动时保持完整边框 -->
      <view class="flex-1 h-full min-w-0 overflow-hidden -ml-[1px]">
        <swiper
          class="w-full h-full"
          style="height: 100%;"
          :current="swiperCurrent"
          :duration="swiperDuration"
          @change="handleSwiperChange"
        >
          <swiper-item
            v-for="week in totalWeeks"
            :key="week"
            class="w-full h-full"
          >
            <view class="w-full h-full flex flex-col min-h-0">
              <!-- 星期头部：顶栏统一不加竖向边框线条，仅保留底部单条分割线 -->
              <view class="h-11 border-b border-line grid-line flex items-center shrink-0">
                <view
                  v-for="(day, index) in getDisplayDays(week)"
                  :key="index"
                  class="flex-1 h-full flex flex-col items-center justify-center"
                >
                  <view
                    class="text-xs leading-tight"
                    :class="isTodayColumn(week, index) ? 'text-brand font-bold' : 'text-fg'"
                  >
                    {{ day.name }}
                  </view>
                  <view
                    v-if="day.date"
                    class="text-xs leading-tight mt-0.5"
                    :class="isTodayColumn(week, index) ? 'text-brand font-bold' : 'text-fg-muted'"
                  >
                    {{ day.date }}
                  </view>
                </view>
              </view>

              <!-- 课程网格：只有格子区域才有边框 -->
              <view
                class="flex-1 flex flex-col min-h-0 border-l border-line grid-line"
                :class="{ 'border-r border-line grid-line': week === totalWeeks[totalWeeks.length - 1] }"
              >
                <view
                  v-for="timeSlot in timeSlots"
                  :key="timeSlot.period"
                  class="flex flex-1 border-b border-line grid-line min-h-0"
                >
                  <view
                    v-for="(day, dayIndex) in getDisplayDays(week)"
                    :key="dayIndex"
                    class="flex-1 p-[2px] border-r border-line grid-line flex justify-center items-center min-w-0 h-full"
                    :class="{ 'border-r-0': dayIndex === getDisplayDays(week).length - 1 }"
                    @tap="handleCellTap(week, timeSlot.period, dayIndex)"
                  >
                    <!-- 课程卡片 -->
                    <view
                      v-if="getCell(week, timeSlot.period, dayIndex)"
                      class="relative h-full w-full min-w-0 flex flex-col shrink-0 rounded-md p-2 shadow-sm overflow-hidden transform transition-transform duration-200 active:scale-95"
                      :class="[
                        getCourseColorConfig(getCell(week, timeSlot.period, dayIndex))?.backgroundColor,
                        getCourseColorConfig(getCell(week, timeSlot.period, dayIndex))?.textColor
                      ]"
                    >
                      <view class="text-xs font-bold leading-tight mb-1 line-clamp-2">
                        {{ cellTitle(getCell(week, timeSlot.period, dayIndex)) }}
                      </view>
                      <view
                        v-if="campusText(getCell(week, timeSlot.period, dayIndex))"
                        class="text-xs line-clamp-1"
                      >
                        {{ campusText(getCell(week, timeSlot.period, dayIndex)) }}
                      </view>
                      <view class="text-xs line-clamp-1">
                        {{ classroomText(getCell(week, timeSlot.period, dayIndex)) }}
                      </view>
                      <!-- 多课程指示器 -->
                      <view
                        v-if="getCell(week, timeSlot.period, dayIndex)"
                        v-show="getCell(week, timeSlot.period, dayIndex).hasMultipleCourses"
                        class="absolute bottom-1 right-1 bg-surface/95 text-xs px-1 rounded-full font-bold"
                        :class="getCourseColorConfig(getCell(week, timeSlot.period, dayIndex))?.textColor"
                      >
                        +{{ getCell(week, timeSlot.period, dayIndex).totalCourses - 1 }}
                      </view>
                    </view>
                  </view>
                </view>
              </view>
            </view>
          </swiper-item>
        </swiper>
      </view>
    </view>
  </view>
</template>

<script setup>
import { computed, ref, watch, nextTick } from 'vue'
import { WEEK_DAYS, TIME_SLOTS, COURSE_COLORS } from '../utils/constants'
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
})

const emit = defineEmits(['course-click', 'change-week', 'update:week', 'swipe-gesture'])

const swiperCurrent = ref(Math.max(0, (props.week || 1) - 1))
const swiperDuration = ref(250)
const isProgrammaticChange = ref(false)

const totalWeeks = computed(() => {
  const count = Math.max(1, Number(props.maxWeeks) || 20)
  return Array.from({ length: count }, (_, i) => i + 1)
})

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
          index,
        }
      })
    } else {
      map[w] = days.map((name, index) => ({
        name,
        date: '',
        index,
      }))
    }
  }

  return map
})

const getDisplayDays = (week) => {
  return displayDaysByWeek.value[week] || []
}

const isTodayColumn = (week, dayIndex) => {
  if (!props.currentWeek || week !== props.currentWeek) return false
  return jsDayToWeekday(new Date().getDay()) === dayIndex + 1
}

// 按周划分并缓存课程单元格映射
const cellMapByWeek = computed(() => {
  const byWeek = {}
  const count = Math.max(1, Number(props.maxWeeks) || 20)

  for (let w = 1; w <= count; w += 1) {
    byWeek[w] = {}
  }

  props.offerings.forEach((item) => {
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
      byWeek[w][key].sort((a, b) => {
        const campus = String(a.campus || '').localeCompare(String(b.campus || ''), 'zh')
        if (campus !== 0) return campus
        const teacher = String(a.teacher_text || '').localeCompare(String(b.teacher_text || ''), 'zh')
        if (teacher !== 0) return teacher
        return String(a.classroom_name || '').localeCompare(String(b.classroom_name || ''), 'zh')
      })
    })
  }

  return byWeek
})

const getCell = (week, period, dayIndex) => {
  const items = cellMapByWeek.value[week]?.[`${dayIndex + 1}-${period}`] || []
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

const cellTitle = (item) => {
  if (!item) return ''
  return item[props.titleField] || item.course_name || item.teacher_text || ''
}

const campusText = (item) => {
  const campus = String(item?.campus || '').trim()
  if (!campus) return ''
  return campus.replace(/校区$/, '')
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
  const colorKey = item[props.colorField] || item.course_name || item.classroom_name || 'course'
  const colorIndex = Math.abs(hashCode(colorKey)) % COURSE_COLORS.length
  return COURSE_COLORS[colorIndex]
}

// 监听外部 props.week 修改（顶部切周、周选择器等）
watch(
  () => props.week,
  (newWeek, oldWeek) => {
    const targetIndex = Math.max(0, (newWeek || 1) - 1)
    if (swiperCurrent.value !== targetIndex) {
      isProgrammaticChange.value = true
      if (oldWeek && Math.abs(newWeek - oldWeek) > 1) {
        swiperDuration.value = 0
        swiperCurrent.value = targetIndex
        nextTick(() => {
          setTimeout(() => {
            swiperDuration.value = 250
          }, 50)
        })
      } else {
        swiperDuration.value = 250
        swiperCurrent.value = targetIndex
      }
    }
  }
)

const handleSwiperChange = (e) => {
  const newIndex = e.detail?.current ?? 0
  const newWeek = newIndex + 1
  const oldWeek = props.week

  swiperCurrent.value = newIndex

  if (isProgrammaticChange.value) {
    isProgrammaticChange.value = false
    return
  }

  if (newWeek !== oldWeek) {
    emit('update:week', newWeek)
    emit('change-week', newWeek)
    const dir = newWeek > oldWeek ? 'next' : 'previous'
    emit('swipe-gesture', dir)
  }
}

const handleCellTap = (week, period, dayIndex) => {
  const cell = getCell(week, period, dayIndex)
  if (!cell) return
  emit('course-click', cell)
}
</script>

<style scoped>
/* 网格线颜色见全局 app.css 的 .grid-line */
</style>
