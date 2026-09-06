<template>
  <view class="schedule-grid flex flex-col h-full bg-surface">
    <view class="flex-1 flex min-h-0 overflow-hidden">
      <!-- 时间列：固定在最左侧 -->
      <view class="w-8 flex flex-col shrink-0">
        <!-- 左上角占位：顶栏统一不加竖向框线，仅保留底部分割线 -->
        <view
          class="h-11 border-b border-line grid-line shrink-0"
          @tap="goToCurrentWeek"
        />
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

      <!-- 课表主体 Swiper：时间列固定在左侧，星期表头与课程网格在 Swiper 内平滑连续滑动 -->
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
              <view
                class="h-11 border-b border-line grid-line flex items-center shrink-0"
                @tap="goToCurrentWeek"
              >
                <view
                  v-for="(day, index) in getDisplayDays(week)"
                  :key="index"
                  class="flex-1 h-full flex flex-col items-center justify-center"
                >
                  <view
                    class="text-xs leading-tight"
                    :class="isToday(day.date) ? 'text-brand font-bold' : 'text-fg'"
                  >
                    {{ day.name }}
                  </view>
                  <view
                    class="text-xs leading-tight mt-0.5"
                    :class="isToday(day.date) ? 'text-brand font-bold' : 'text-fg-muted'"
                  >
                    {{ day.date.split('/').slice(1).join('/') }}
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
                    @tap="handleCourseClick(week, timeSlot.period, dayIndex)"
                  >
                    <!-- 课程卡片 -->
                    <view
                      v-if="getCourse(week, timeSlot.period, dayIndex)"
                      class="relative h-full w-full min-w-0 flex flex-col shrink-0 rounded-md p-2 shadow-sm overflow-hidden transform transition-transform duration-200 active:scale-95"
                      :class="[
                        getCourseColorConfig(getCourse(week, timeSlot.period, dayIndex))?.backgroundColor,
                        getCourseColorConfig(getCourse(week, timeSlot.period, dayIndex))?.textColor
                      ]"
                    >
                      <view class="text-xs font-bold leading-tight mb-1 line-clamp-2">
                        {{ getCourse(week, timeSlot.period, dayIndex).course }}
                      </view>
                      <view class="text-xs line-clamp-2">
                        {{ '@' + getCourse(week, timeSlot.period, dayIndex).classroom }}
                      </view>
                      <view class="text-xs line-clamp-1">
                        {{ getCourse(week, timeSlot.period, dayIndex).teacher }}
                      </view>
                      <!-- 多课程指示器 -->
                      <view
                        v-if="getCourse(week, timeSlot.period, dayIndex)"
                        v-show="getCourse(week, timeSlot.period, dayIndex).hasMultipleCourses"
                        class="absolute bottom-1 right-1 bg-surface/95 text-xs px-1 rounded-full font-bold"
                        :class="getCourseColorConfig(getCourse(week, timeSlot.period, dayIndex))?.textColor"
                        :style="{
                          minWidth: '20px',
                          textAlign: 'center',
                          lineHeight: '1.2',
                          zIndex: 20
                        }"
                      >
                        +{{ getCourse(week, timeSlot.period, dayIndex).totalCourses - 1 }}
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
import { useScheduleStore } from '../../../stores/schedule'
import { WEEK_DAYS, TIME_SLOTS, COURSE_COLORS } from '../../../utils/constants'

const props = defineProps({
  showWeekend: {
    type: Boolean,
    default: false
  },
  showNotCurrentWeek: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['course-click', 'empty-cell-click', 'swipe-gesture'])

const scheduleStore = useScheduleStore()

const swiperCurrent = ref(scheduleStore.currentWeek > 0 ? scheduleStore.currentWeek - 1 : 0)
const swiperDuration = ref(250)
const isProgrammaticChange = ref(false)

// 总周数列表
const totalWeeks = computed(() => {
  const count = Math.max(1, Number(scheduleStore.maxWeeks) || 20)
  return Array.from({ length: count }, (_, i) => i + 1)
})

// 课程时间段
const timeSlots = computed(() => {
  return Object.keys(TIME_SLOTS).map((period) => ({
    period: parseInt(period),
    time: TIME_SLOTS[period]
  }))
})

// 今天日期字符串
const todayDateString = computed(() => {
  const today = new Date()
  return `${today.getFullYear()}/${today.getMonth() + 1}/${today.getDate()}`
})

// 判断给定日期是否是今天
const isToday = (dateString) => dateString === todayDateString.value

// 按周缓存星期日期信息
const displayDaysByWeek = computed(() => {
  const map = {}
  const days = props.showWeekend ? WEEK_DAYS : WEEK_DAYS.slice(0, 5)
  const startDate = scheduleStore.semesterStartDate ? new Date(scheduleStore.semesterStartDate) : new Date()

  totalWeeks.value.forEach((w) => {
    const weekStart = new Date(startDate)
    weekStart.setDate(weekStart.getDate() + (w - 1) * 7)

    map[w] = days.map((dayName, index) => {
      const d = new Date(weekStart)
      d.setDate(d.getDate() + index)
      return {
        name: dayName,
        date: `${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()}`,
        index
      }
    })
  })
  return map
})

const getDisplayDays = (week) => {
  return displayDaysByWeek.value[week] || []
}

// 监听外部对 currentWeek 的修改（如顶部左右切换按钮、周选择器弹窗、回到本周）
watch(
  () => scheduleStore.currentWeek,
  (newWeek, oldWeek) => {
    const targetIndex = Math.max(0, newWeek - 1)
    if (swiperCurrent.value !== targetIndex) {
      isProgrammaticChange.value = true
      // 如果跨越多周跳转，临时将动画时长设为 0，避免连续多页滑过的视觉眩晕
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

// 滑动切换处理
const handleSwiperChange = (e) => {
  const newIndex = e.detail?.current ?? 0
  const newWeek = newIndex + 1
  const oldWeek = scheduleStore.currentWeek

  swiperCurrent.value = newIndex

  if (isProgrammaticChange.value) {
    isProgrammaticChange.value = false
    return
  }

  if (newWeek !== oldWeek) {
    scheduleStore.setCurrentWeek(newWeek)
    const dir = newWeek > oldWeek ? 'next' : 'previous'
    emit('swipe-gesture', dir)
  }
}

// 回到当前周
const goToCurrentWeek = () => {
  const currentWeekNumber = scheduleStore.currentWeekNumber
  if (currentWeekNumber < 1 || currentWeekNumber > scheduleStore.maxWeeks) {
    return
  }
  scheduleStore.setCurrentWeek(currentWeekNumber)
}

// 获取指定周、节次、星期位置的课程
const getCourse = (week, period, dayIndex) => {
  const courseIndex = dayIndex * 5 + period
  const courses = scheduleStore.courseData[courseIndex.toString()]

  if (Array.isArray(courses) && courses.length > 0) {
    const currentWeekCourses = courses.filter((course) =>
      scheduleStore.isCourseInWeek(course.week, week)
    )

    const notCurrentWeekCourses = courses.filter((course) =>
      !scheduleStore.isCourseInWeek(course.week, week)
    )

    if (currentWeekCourses.length > 0) {
      const allCoursesForModal = props.showNotCurrentWeek
        ? [...currentWeekCourses, ...notCurrentWeekCourses]
        : currentWeekCourses

      return {
        ...currentWeekCourses[0],
        hasMultipleCourses: allCoursesForModal.length > 1,
        allCourses: allCoursesForModal,
        totalCourses: allCoursesForModal.length,
        isCurrentWeek: true
      }
    }

    if (props.showNotCurrentWeek && notCurrentWeekCourses.length > 0) {
      return {
        ...notCurrentWeekCourses[0],
        hasMultipleCourses: notCurrentWeekCourses.length > 1,
        allCourses: notCurrentWeekCourses,
        totalCourses: notCurrentWeekCourses.length,
        isCurrentWeek: false
      }
    }
  }

  return null
}

// 获取课程颜色配置
const getCourseColorConfig = (course) => {
  if (!course) return null

  if (!course.isCurrentWeek) {
    return {
      backgroundColor: 'bg-surface-muted',
      textColor: 'text-fg-muted'
    }
  }

  const colorKey = `${course.course}-${course.teacher}`
  let colorIndex = scheduleStore.courseColors.get(colorKey)

  if (colorIndex === undefined) {
    colorIndex = scheduleStore.generateCourseColorIndex(colorKey)
    scheduleStore.courseColors.set(colorKey, colorIndex)
  }

  return COURSE_COLORS[colorIndex % COURSE_COLORS.length]
}

// 处理课程点击
const handleCourseClick = (week, period, dayIndex) => {
  const course = getCourse(week, period, dayIndex)
  const displayDays = getDisplayDays(week)
  const timeInfo = {
    period,
    dayIndex,
    dayName: displayDays[dayIndex]?.name || '',
    time: TIME_SLOTS[period]
  }

  if (course) {
    emit('course-click', {
      ...course,
      ...timeInfo
    })
  } else {
    emit('empty-cell-click', timeInfo)
  }
}
</script>

<style scoped>
/* 网格线颜色见全局 app.css 的 .grid-line —— Taro 运行时不给节点加 scoped
   的 data-v 属性，scoped 选择器无法匹配运行时创建的节点，故放到全局。 */
</style>
