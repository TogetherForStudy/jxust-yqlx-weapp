<template>
  <!-- 今日课程卡片 -->
  <view class="px-4">
      <view class="flex items-center gap-2 mb-2 min-w-0">
        <text class="text-fg font-medium shrink-0">今日课程</text>
        <text v-if="todayHeaderMeta" class="text-xs text-fg-subtle truncate tabular-nums">
          {{ todayHeaderMeta }}
        </text>
      </view>

      <!-- 今日课程内容 -->
      <view
        class="bg-surface rounded-xl shadow-sm"
      >
        <!-- 加载状态 -->
        <view v-if="scheduleStore.isLoading" class="flex items-center justify-center py-8">
          <text class="text-fg-muted text-sm">加载中...</text>
        </view>

        <!-- 未登录 / 未绑定班级状态 -->
        <view
          v-else-if="!authStore.isLoggedIn || !authStore.userClass"
          class="flex flex-col items-center justify-center py-8 active:bg-page rounded-xl"
          @tap="authStore.isLoggedIn ? goToBindClass() : goToLogin()"
        >
          <view class="i-lucide-book-open text-2xl text-fg-subtle mb-2"></view>
          <text class="text-fg-muted text-sm">
            {{ authStore.isLoggedIn ? '绑定课表后查看今日课程' : '登录后查看今日课程' }}
          </text>
          <text v-if="authStore.isLoggedIn" class="text-brand text-xs mt-1">
            点击前往绑定 ›
          </text>
        </view>

        <!-- 非当前学期状态 -->
        <view
          v-else-if="scheduleStore.isSemesterMismatch"
          class="flex flex-col items-center justify-center py-8 active:bg-page rounded-xl"
          @tap="goToSchedule"
        >
          <view class="i-lucide-info text-2xl text-warning mb-2"></view>
          <text class="text-fg font-medium">非本学期课表</text>
          <text class="text-fg-muted text-sm mt-0.5">查看今日课程需切换至当前学期</text>
          <text class="text-brand text-xs mt-1.5">点击前往切换 ›</text>
        </view>

        <!-- 今日无课程状态 -->
        <view
          v-else-if="todayCourses.length === 0"
          class="flex flex-col items-center justify-center py-8 active:bg-page rounded-xl"
          @tap="goToSchedule"
        >
          <view class="i-lucide-coffee text-2xl text-success mb-2"></view>
          <text class="text-fg font-medium">今日无课程</text>
          <text class="text-fg-muted text-sm mt-0.5">享受轻松的一天</text>
        </view>

        <!-- 全部课程已结束 -->
        <view
          v-else-if="allCoursesFinished"
          class="flex flex-col items-center justify-center py-8 active:bg-page rounded-xl"
          @tap="goToSchedule"
        >
          <view class="i-lucide-coffee text-2xl text-success mb-2"></view>
          <text class="text-fg font-medium">今日课程已全部结束</text>
          <text class="text-fg-muted text-sm mt-0.5">学习一天啦，好好休息</text>
        </view>

        <!-- 有课程时显示课程列表（按时间段分组） -->
        <view v-else class="p-2 space-y-0">
          <view
            v-for="group in groupedCourses"
            :key="group.period"
          >
            <!-- 单门课程：直接显示 -->
            <template v-if="group.courses.length === 1">
              <view
                class="flex items-center px-2 py-1.5 rounded-lg active:opacity-80 transition-all duration-200"
                :class="getCourseStatusClass(group.courses[0].timeStatus, group.courses[0].minutesToStart)"
                @tap="goToSchedule"
              >
                <view class="shrink-0 mr-2.5">
                  <view
                    class="w-1 h-11 rounded-full"
                    :class="getTimeSlotColorClass(group.courses[0].timeStatus, group.courses[0].minutesToStart)"
                  ></view>
                </view>
                <view class="flex-1 min-w-0">
                  <view class="font-semibold text-fg text-base leading-snug mb-1 truncate">
                    {{ group.courses[0].course }}
                  </view>
                  <view class="grid grid-cols-3 text-sm text-fg-muted">
                    <view class="flex items-center col-span-1">
                      <view class="i-lucide-user w-3 h-3 mr-1.5 text-fg-subtle shrink-0"></view>
                      <text class="truncate">{{ group.courses[0].teacher }}</text>
                    </view>
                    <view class="flex items-center col-span-2">
                      <view class="i-lucide-map-pin w-3 h-3 mx-1.5 text-fg-subtle shrink-0"></view>
                      <text class="truncate">{{ group.courses[0].classroom }}</text>
                    </view>
                  </view>
                </view>
                <view class="shrink-0 text-right ml-2">
                  <view class="text-sm font-medium text-fg mb-1 whitespace-nowrap tabular-nums">
                    {{ getTimeSlotTime(group.period) }}
                  </view>
                  <view>
                    <view v-if="group.courses[0].timeStatus === 'ongoing'" class="text-sm text-success font-medium">
                      {{ group.courses[0].remainingMinutes }}分钟后下课
                    </view>
                    <view v-else-if="group.courses[0].timeStatus === 'upcoming' && group.courses[0].minutesToStart <= 20" class="text-sm text-warning font-medium">
                      {{ group.courses[0].minutesToStart }}分钟后上课
                    </view>
                  </view>
                </view>
              </view>
            </template>

            <!-- 多门课程：折叠显示 -->
            <template v-else>
              <view>
                <!-- 第一门课程（始终显示） -->
                <view
                  class="flex items-center px-2 py-1.5 active:opacity-80 transition-all duration-200"
                  :class="getCourseStatusClass(group.courses[0].timeStatus, group.courses[0].minutesToStart)"
                  @tap="goToSchedule"
                >
                  <view class="shrink-0 mr-2.5">
                    <view
                      class="w-1 h-11 rounded-full"
                      :class="getTimeSlotColorClass(group.courses[0].timeStatus, group.courses[0].minutesToStart)"
                    ></view>
                  </view>
                  <view class="flex-1 min-w-0">
                    <view class="font-semibold text-fg text-base leading-snug mb-1 truncate">
                      {{ group.courses[0].course }}
                    </view>
                    <view class="grid grid-cols-3 text-sm text-fg-muted">
                      <view class="flex items-center col-span-1">
                        <view class="i-lucide-user w-3 h-3 mr-1.5 text-fg-subtle shrink-0"></view>
                        <text class="truncate">{{ group.courses[0].teacher }}</text>
                      </view>
                      <view class="flex items-center col-span-2">
                        <view class="i-lucide-map-pin w-3 h-3 mx-1.5 text-fg-subtle shrink-0"></view>
                        <text class="truncate">{{ group.courses[0].classroom }}</text>
                      </view>
                    </view>
                  </view>
                  <view class="shrink-0 text-right ml-2">
                    <view class="text-sm font-medium text-fg mb-1 whitespace-nowrap tabular-nums">
                      {{ getTimeSlotTime(group.period) }}
                    </view>
                    <view>
                      <view v-if="group.courses[0].timeStatus === 'ongoing'" class="text-sm text-success font-medium">
                        {{ group.courses[0].remainingMinutes }}分钟后下课
                      </view>
                      <view v-else-if="group.courses[0].timeStatus === 'upcoming' && group.courses[0].minutesToStart <= 20" class="text-sm text-warning font-medium">
                        {{ group.courses[0].minutesToStart }}分钟后上课
                      </view>
                    </view>
                  </view>
                </view>

                <!-- 其余课程项之间的分隔 + 展开内容 -->
                <view v-if="expandedPeriods[group.period]">
                  <view
                    v-for="(course, cIndex) in group.courses.slice(1)"
                    :key="`${group.period}-${cIndex}-${course.course}`"
                    class="flex items-center px-2 py-1.5 border-t border-line active:opacity-80 transition-all duration-200"
                    :class="getCourseStatusClass(course.timeStatus, course.minutesToStart)"
                    @tap="goToSchedule"
                  >
                    <view class="shrink-0 mr-2.5">
                      <view
                        class="w-1 h-11 rounded-full"
                        :class="getTimeSlotColorClass(course.timeStatus, course.minutesToStart)"
                      ></view>
                    </view>
                    <view class="flex-1 min-w-0">
                      <view class="font-semibold text-fg text-base leading-snug mb-1 truncate">
                        {{ course.course }}
                      </view>
                      <view class="grid grid-cols-3 text-sm text-fg-muted">
                        <view class="flex items-center col-span-1">
                          <view class="i-lucide-user w-3 h-3 mr-1.5 text-fg-subtle shrink-0"></view>
                          <text class="truncate">{{ course.teacher }}</text>
                        </view>
                        <view class="flex items-center col-span-2">
                          <view class="i-lucide-map-pin w-3 h-3 mx-1.5 text-fg-subtle shrink-0"></view>
                          <text class="truncate">{{ course.classroom }}</text>
                        </view>
                      </view>
                    </view>
                    <view class="shrink-0 text-right ml-2">
                      <view class="text-sm font-medium text-fg mb-1 whitespace-nowrap tabular-nums">
                        {{ getTimeSlotTime(course.period) }}
                      </view>
                      <view>
                        <view v-if="course.timeStatus === 'ongoing'" class="text-sm text-success font-medium">
                          {{ course.remainingMinutes }}分钟后下课
                        </view>
                        <view v-else-if="course.timeStatus === 'upcoming' && course.minutesToStart <= 20" class="text-sm text-warning font-medium">
                          {{ course.minutesToStart }}分钟后上课
                        </view>
                      </view>
                    </view>
                  </view>
                </view>

                <!-- 展开/收起按钮（居中药丸） -->
                <view class="flex justify-center pt-1 pb-0.5">
                  <view
                    @tap="togglePeriod(group.period)"
                    class="flex items-center gap-1 px-3 py-1 rounded-full bg-surface-muted active:bg-line transition-colors"
                  >
                    <text class="text-xs text-fg-muted">
                      {{ expandedPeriods[group.period] ? '收起' : `还有 ${group.courses.length - 1} 门课` }}
                    </text>
                    <view
                      class="i-lucide-chevron-down w-3 h-3 text-fg-subtle transition-transform duration-200"
                      :class="{ 'rotate-180': expandedPeriods[group.period] }"
                    ></view>
                  </view>
                </view>
              </view>
            </template>
          </view>
        </view>
      </view>
    </view>
  </template>

<script setup>
import { computed, onMounted, onBeforeUnmount, ref, watch } from 'vue'
import Taro from '@tarojs/taro'
import { useScheduleStore } from '../../../stores/schedule'
import { useAuthStore } from '../../../stores/auth'
import { BIZ_STATUS_CODES } from '../../../utils/constants'

defineOptions({
  name: 'TodayCourse'
})

const props = defineProps({
  debugDate: {
    type: Date,
    default: null
  }
})

const scheduleStore = useScheduleStore()
const authStore = useAuthStore()

const goToBindClass = () => {
  Taro.navigateTo({ url: '/pages/schedule/schedule-bind/index' })
}

const goToSchedule = () => {
  Taro.switchTab({ url: '/pages/schedule/index' })
}

const goToLogin = () => {
  Taro.navigateTo({ url: '/pages/login/index' })
}

const WEEKDAY_NAMES = ['周一', '周二', '周三', '周四', '周五', '周六', '周日']
const todayHeaderMeta = computed(() => {
  forceUpdate.value
  const weekday = WEEKDAY_NAMES[getTodayIndex()]
  if (scheduleStore.currentSemesterInfo && scheduleStore.isInSemesterWeek) {
    return `第 ${scheduleStore.calculateWeekNumber(getNow())} 周 · ${weekday}`
  }
  return weekday
})

const forceUpdate = ref(0)
const expandedPeriods = ref({})

const timeSlots = [
  { period: 1, label: '1-2节', time: '08:30-10:05', startMinutes: 510, endMinutes: 605 },
  { period: 2, label: '3-4节', time: '10:25-12:00', startMinutes: 625, endMinutes: 720 },
  { period: 3, label: '5-6节', time: '14:00-15:35', startMinutes: 840, endMinutes: 935 },
  { period: 4, label: '7-8节', time: '15:55-17:30', startMinutes: 955, endMinutes: 1050 },
  { period: 5, label: '9-10节', time: '19:00-20:35', startMinutes: 1140, endMinutes: 1235 }
]

const getNow = () => props.debugDate || new Date()

const getTodayIndex = () => {
  const today = getNow().getDay()
  return today === 0 ? 6 : today - 1
}

const getCurrentMinutes = () => {
  const now = getNow()
  return now.getHours() * 60 + now.getMinutes()
}

const todayCourses = computed(() => {
  forceUpdate.value

  if (!scheduleStore.courseData || Object.keys(scheduleStore.courseData).length === 0) {
    return []
  }

  const todayIndex = getTodayIndex()
  const courses = []
  const currentMinutes = getCurrentMinutes()
  const todayWeek = scheduleStore.calculateWeekNumber(getNow())

  for (let period = 1; period <= 5; period++) {
    const courseIndex = todayIndex * 5 + period
    const courseData = scheduleStore.courseData[courseIndex.toString()]

    if (courseData) {
      const slot = timeSlots.find(s => s.period === period)
      if (!slot) continue

      let timeStatus, remainingMinutes = 0, minutesToStart = 0

      if (currentMinutes < slot.startMinutes) {
        timeStatus = 'upcoming'
        minutesToStart = slot.startMinutes - currentMinutes
      } else if (currentMinutes >= slot.startMinutes && currentMinutes <= slot.endMinutes) {
        timeStatus = 'ongoing'
        remainingMinutes = slot.endMinutes - currentMinutes
      } else {
        timeStatus = 'finished'
      }

      const coursesArray = Array.isArray(courseData) ? courseData : [courseData]

      coursesArray.forEach(course => {
        if (scheduleStore.isCourseInWeek(course.week, todayWeek)) {
          courses.push({
            ...course,
            period,
            isInCurrentWeek: true,
            timeStatus,
            remainingMinutes,
            minutesToStart
          })
        }
      })
    }
  }

  return courses
})

// 按时间段分组
const groupedCourses = computed(() => {
  const groups = new Map()
  for (const course of todayCourses.value) {
    if (!groups.has(course.period)) {
      groups.set(course.period, { period: course.period, courses: [] })
    }
    groups.get(course.period).courses.push(course)
  }
  return Array.from(groups.values())
})

const togglePeriod = (period) => {
  expandedPeriods.value[period] = !expandedPeriods.value[period]
}

// 检查是否所有课程都已结束
const allCoursesFinished = computed(() => {
  if (todayCourses.value.length === 0) return false
  return todayCourses.value.every(course => course.timeStatus === 'finished')
})

// 获取时间段具体时间
const getTimeSlotTime = (period) => {
  const slot = timeSlots.find(s => s.period === period)
  return slot ? slot.time : ''
}

// 获取时间段颜色指示器类
const getTimeSlotColorClass = (timeStatus, minutesToStart = 0) => {
  switch (timeStatus) {
    case 'finished':
      return 'bg-line'  // 已结束 - 灰色
    case 'ongoing':
      return 'bg-success' // 正在进行 - 绿色
    case 'upcoming':
      // 30分钟内即将开始 - 橙色，否则蓝色
      return minutesToStart <= 20 ? 'bg-warning' : 'bg-brand'
    default:
      return 'bg-line'
  }
}

// 获取课程状态样式类（普通课程透明，仅状态课程用柔和色区分）
const getCourseStatusClass = (timeStatus, minutesToStart = 0) => {
  switch (timeStatus) {
    case 'finished':
      return 'opacity-60'
    case 'ongoing':
      return 'bg-success-soft'
    case 'upcoming':
      // 20分钟内即将开始 - 橙色背景，否则透明
      return minutesToStart <= 20 ? 'bg-warning-soft' : ''
    default:
      return ''
  }
}

// 加载数据
const loadData = async () => {
  // 未登录时不发起请求
  if (!authStore.isLoggedIn || !authStore.userClass) {
    return
  }

  try {
    await scheduleStore.initialize()
  } catch (error) {
    if (Number(error?.businessStatusCode) === BIZ_STATUS_CODES.COURSE_TABLE_SCHEDULE_NOT_FOUND) {
      console.warn('该学期暂无课表')
    } else {
      console.error('获取课程表失败:', error)
    }
  }
}

// 定时更新状态（仅在页面可见时运行，且仅在分钟变化时触发重算）
let statusUpdateInterval = null
let lastMinuteKey = -1

const updateIfMinuteChanged = () => {
  const minuteKey = Math.floor(Date.now() / 60000)
  if (minuteKey !== lastMinuteKey) {
    lastMinuteKey = minuteKey
    forceUpdate.value++
  }
}

const startStatusTimer = () => {
  if (statusUpdateInterval) return
  statusUpdateInterval = setInterval(updateIfMinuteChanged, 60000)
}

const stopStatusTimer = () => {
  if (statusUpdateInterval) {
    clearInterval(statusUpdateInterval)
    statusUpdateInterval = null
  }
}

const activateCard = () => {
  updateIfMinuteChanged()
  startStatusTimer()
  return loadData()
}

onMounted(activateCard)
Taro.useDidShow(activateCard)
Taro.useDidHide(stopStatusTimer)

watch([() => authStore.userId, () => authStore.userClass], () => {
  if (statusUpdateInterval) loadData()
})

onBeforeUnmount(stopStatusTimer)
</script>
