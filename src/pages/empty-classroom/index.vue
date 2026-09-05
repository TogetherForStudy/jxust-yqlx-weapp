<!-- eslint-disable vue/multi-word-component-names -->
<template>
  <page-meta
    :page-style="themeStore.pageStyle"
    :background-color="themeStore.nativeTheme.pageBg"
    :background-text-style="themeStore.nativeTheme.backgroundTextStyle"
  />
  <view class="h-screen bg-page flex flex-col text-fg" :class="[themeStore.rootClass]">
    <view class="bg-surface px-4 py-3 shadow-sm shrink-0">
      <view class="grid grid-cols-3 gap-2">
        <picker :value="weekIndex" :range="weekLabels" @change="handleWeekChange">
          <view class="bg-surface-muted rounded-lg px-3 py-2">
            <text class="block text-fg-subtle text-xs">周次</text>
            <text class="mt-1 block truncate text-fg text-sm">{{ weekDisplay }}</text>
          </view>
        </picker>
        <picker :value="weekdayIndex" :range="weekdayLabels" @change="handleWeekdayChange">
          <view class="bg-surface-muted rounded-lg px-3 py-2">
            <text class="block text-fg-subtle text-xs">星期</text>
            <text class="mt-1 block truncate text-fg text-sm">{{ weekdayDisplay }}</text>
          </view>
        </picker>
        <picker :value="periodIndex" :range="periodLabels" @change="handlePeriodChange">
          <view class="bg-surface-muted rounded-lg px-3 py-2">
            <text class="block text-fg-subtle text-xs">节次</text>
            <text class="mt-1 block truncate text-fg text-sm">{{ periodDisplay }}</text>
          </view>
        </picker>
      </view>

      <view class="grid grid-cols-2 gap-2 mt-2">
        <picker :value="campusIndex" :range="campusLabels" @change="handleCampusChange">
          <view class="bg-surface-muted rounded-lg px-3 py-2">
            <text class="block text-fg-subtle text-xs">校区</text>
            <text class="mt-1 block truncate text-fg text-sm">{{ campusDisplay }}</text>
          </view>
        </picker>
        <picker :value="buildingIndex" :range="buildingLabels" @change="handleBuildingChange">
          <view class="bg-surface-muted rounded-lg px-3 py-2">
            <text class="block text-fg-subtle text-xs">楼栋</text>
            <text class="mt-1 block truncate text-fg text-sm">{{ buildingDisplay }}</text>
          </view>
        </picker>
      </view>

      <view class="flex items-center justify-between mt-3">
        <text class="text-sm text-fg-muted min-w-0 truncate">{{ listHint }}</text>
        <view
          v-if="!isAtNow"
          class="shrink-0 ml-3 text-sm text-brand"
          @tap="resetToNow"
        >
          回到此刻
        </view>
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

      <view v-else-if="buildings.length === 0" class="flex-1 p-4">
        <view class="bg-surface rounded-lg p-8 text-center shadow-sm">
          <text class="i-lucide-door-closed text-fg-subtle w-10 h-10 block mx-auto mb-3"></text>
          <text class="text-fg-muted block">这个范围没有可查询教室</text>
          <text class="text-fg-subtle text-sm mt-1 block">试试换个校区或楼栋</text>
        </view>
      </view>

      <view v-else class="flex-1 flex flex-col min-h-0">
        <view class="bg-surface px-4 py-2 shrink-0 flex items-center">
          <view
            class="w-8 h-8 flex items-center justify-center"
            :class="buildingPage > 0 ? 'text-fg' : 'text-fg-subtle'"
            @tap="prevBuilding"
          >
            <text class="i-lucide-chevron-left w-5 h-5"></text>
          </view>
          <view class="flex-1 min-w-0 text-center px-2">
            <text class="block text-fg font-medium truncate">
              {{ currentBuilding.campus }} · {{ currentBuilding.building }}
            </text>
            <text class="block text-xs text-fg-muted mt-0.5">
              {{ currentBuilding.emptyCount }} 空闲 · {{ currentBuilding.occupiedCount }} 上课
              <text v-if="buildings.length > 1"> · {{ buildingPage + 1 }}/{{ buildings.length }}</text>
            </text>
          </view>
          <view
            class="w-8 h-8 flex items-center justify-center"
            :class="buildingPage < buildings.length - 1 ? 'text-fg' : 'text-fg-subtle'"
            @tap="nextBuilding"
          >
            <text class="i-lucide-chevron-right w-5 h-5"></text>
          </view>
        </view>

        <view class="flex-1 h-[1px] min-h-0">
          <swiper
            class="h-full"
            style="height: 100%;"
            :current="buildingPage"
            :autoplay="false"
            @change="onBuildingSwiperChange"
          >
            <swiper-item
              v-for="item in buildings"
              :key="item.key"
            >
              <scroll-view :scroll-y="true" class="h-full">
                <view class="p-4 space-y-4">
                  <view v-if="isHoliday" class="bg-warning-soft rounded-lg px-4 py-3">
                    <text class="text-warning text-sm">当前不在学期周内，结果按所选周次显示</text>
                  </view>

                  <view
                    v-for="floor in item.floors"
                    :key="`${item.key}-${floor.key}`"
                  >
                    <view class="flex items-center justify-between mb-2">
                      <text class="text-sm font-medium text-fg">{{ floor.label }}</text>
                      <text class="text-xs text-fg-muted">{{ floor.rooms.length }} 间</text>
                    </view>
                    <view class="grid grid-cols-4 gap-2">
                      <view
                        v-for="room in floor.rooms"
                        :key="room.id || room.name"
                        class="rounded-lg px-1.5 py-2 text-center active:scale-95"
                        :class="room.is_empty
                          ? 'bg-success-soft text-success'
                          : 'bg-surface-muted text-fg-subtle'"
                        @tap="onRoomTap(room)"
                      >
                        <text class="block text-xs font-medium truncate">{{ room.name }}</text>
                      </view>
                    </view>
                  </view>

                  <view class="flex items-center justify-center gap-4 pt-1 pb-2">
                    <view class="flex items-center">
                      <view class="w-3 h-3 rounded bg-success-soft mr-1.5"></view>
                      <text class="text-xs text-fg-muted">空闲</text>
                    </view>
                    <view class="flex items-center">
                      <view class="w-3 h-3 rounded bg-surface-muted mr-1.5"></view>
                      <text class="text-xs text-fg-muted">上课</text>
                    </view>
                  </view>
                </view>
              </scroll-view>
            </swiper-item>
          </swiper>
        </view>
      </view>
    </view>

    <view
      v-if="selectedRoom"
      class="fixed inset-0 bg-overlay flex items-center justify-center z-50 p-4"
      @tap="selectedRoom = null"
    >
      <view class="bg-surface rounded-xl shadow-xl max-w-sm w-full overflow-hidden" @tap.stop>
        <view class="flex items-center justify-between px-4 py-3 border-b border-line">
          <text class="font-semibold text-fg flex-1 pr-4">{{ selectedRoom.name }}</text>
          <view class="w-8 h-8 flex items-center justify-center" @tap="copyText(selectedRoom.name, '教室')">
            <text class="i-lucide-copy text-fg-muted w-5 h-5"></text>
          </view>
          <view class="w-8 h-8 flex items-center justify-center" @tap="selectedRoom = null">
            <text class="i-lucide-x-circle text-fg-muted w-5 h-5"></text>
          </view>
        </view>

        <view v-if="selectedRoom.is_empty" class="p-4">
          <text class="block text-fg">当前时段空闲</text>
          <text class="block text-sm text-fg-muted mt-1">{{ timeSummary }}</text>
        </view>

        <view v-else class="p-4 space-y-3">
          <view v-if="selectedOfferings.length > 1" class="flex flex-wrap gap-2">
            <view
              v-for="(item, index) in selectedOfferings"
              :key="item.id || index"
              class="px-3 py-1 rounded-full text-xs border"
              :class="currentOfferingIndex === index
                ? 'bg-brand text-white border-brand'
                : 'border-line text-fg bg-surface'"
              @tap="currentOfferingIndex = index"
            >
              {{ item.course_name }}
            </view>
          </view>

          <view>
            <text class="block text-sm text-fg-muted mb-1">时间</text>
            <text class="block text-fg">{{ formatOfferingTime(currentOffering) || timeSummary }}</text>
          </view>

          <view v-if="currentOffering.course_name">
            <text class="block text-sm text-fg-muted mb-1">课程名称</text>
            <text class="block text-fg" :user-select="true">{{ currentOffering.course_name }}</text>
          </view>

          <view v-if="currentOffering.teacher_text">
            <text class="block text-sm text-fg-muted mb-1">教师</text>
            <text class="block text-fg" :user-select="true">{{ currentOffering.teacher_text }}</text>
          </view>

          <view v-if="currentOffering.week_text">
            <text class="block text-sm text-fg-muted mb-1">上课周次</text>
            <text class="block text-fg">{{ currentOffering.week_text }}</text>
          </view>

          <view v-if="currentOffering.class_names && currentOffering.class_names.length">
            <text class="block text-sm text-fg-muted mb-1">班级</text>
            <text class="block text-fg">{{ currentOffering.class_names.join('、') }}</text>
          </view>

          <view v-if="!currentOffering.course_name">
            <text class="block text-fg">该教室正在上课</text>
            <text class="block text-sm text-fg-muted mt-1">暂无详细课程信息</text>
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
  formatOfferingTime,
  groupBuildingFloors,
  useScheduleIndex,
} from '../../composables/useScheduleIndex'
import { computed, onMounted, ref } from 'vue'
import Taro from '@tarojs/taro'
import { scheduleIndexAPI } from '../../api'

const themeStore = useThemePage()

const {
  semester,
  isHoliday,
  weekDisplay,
  weekdayDisplay,
  periodDisplay,
  campusDisplay,
  buildingDisplay,
  weekIndex,
  weekdayIndex,
  periodIndex,
  campusIndex,
  buildingIndex,
  weekLabels,
  weekdayLabels,
  periodLabels,
  campusLabels,
  buildingLabels,
  timeSummary,
  isAtNow,
  slot,
  week,
  campus,
  building,
  loadMeta,
  applyNow,
  onWeekChange,
  onWeekdayChange,
  onPeriodChange,
  onCampusChange,
  onBuildingChange,
} = useScheduleIndex({ requireSlot: true })

const pageLoading = ref(true)
const pageError = ref('')
const rooms = ref([])
const emptyCount = ref(0)
const occupiedCount = ref(0)
const buildingPage = ref(0)
const selectedRoom = ref(null)
const currentOfferingIndex = ref(0)
let fetchSeq = 0

const buildings = computed(() => groupBuildingFloors(rooms.value))

const currentBuilding = computed(() => (
  buildings.value[buildingPage.value] || { campus: '', building: '', emptyCount: 0, occupiedCount: 0, floors: [] }
))

const selectedOfferings = computed(() => {
  const list = selectedRoom.value?.offerings
  return Array.isArray(list) ? list : []
})

const currentOffering = computed(() => (
  selectedOfferings.value[currentOfferingIndex.value] || {}
))

const listHint = computed(() => {
  if (pageLoading.value) return '正在查询教室'
  const summary = timeSummary.value
  const emptyHint = `${emptyCount.value} 间空闲`
  if (!summary) return emptyHint
  return `${summary} · ${emptyHint}`
})

const clampBuildingPage = () => {
  if (!buildings.value.length) {
    buildingPage.value = 0
    return
  }
  if (buildingPage.value > buildings.value.length - 1) {
    buildingPage.value = 0
  }
}

const fetchRooms = async () => {
  if (!semester.value || !slot.value) {
    rooms.value = []
    emptyCount.value = 0
    occupiedCount.value = 0
    pageLoading.value = false
    pageError.value = '暂无学期课表信息'
    return
  }

  const seq = ++fetchSeq
  pageLoading.value = true
  pageError.value = ''

  try {
    const result = await scheduleIndexAPI.getEmptyClassrooms({
      semester: semester.value,
      week: week.value,
      slot: slot.value,
      campus: campus.value,
      building: building.value,
    })

    if (seq !== fetchSeq) return
    rooms.value = Array.isArray(result?.list) ? result.list : []
    emptyCount.value = Number(result?.total) || rooms.value.filter((item) => item.is_empty !== false).length
    occupiedCount.value = Number(result?.occupied_count) || 0
    clampBuildingPage()
  } catch (error) {
    if (seq !== fetchSeq) return
    console.error('fetch empty classrooms error', error)
    rooms.value = []
    emptyCount.value = 0
    occupiedCount.value = 0
    pageError.value = error?.statusMessage || '空教室查询失败，请稍后重试'
  } finally {
    if (seq === fetchSeq) pageLoading.value = false
  }
}

const onBuildingSwiperChange = (event) => {
  buildingPage.value = Number(event?.detail?.current) || 0
}

const prevBuilding = () => {
  if (buildingPage.value > 0) buildingPage.value -= 1
}

const nextBuilding = () => {
  if (buildingPage.value < buildings.value.length - 1) buildingPage.value += 1
}

const onRoomTap = (room) => {
  if (!room) return
  selectedRoom.value = room
  currentOfferingIndex.value = 0
}

const handleWeekChange = async (event) => {
  onWeekChange(event)
  await fetchRooms()
}

const handleWeekdayChange = async (event) => {
  onWeekdayChange(event)
  await fetchRooms()
}

const handlePeriodChange = async (event) => {
  onPeriodChange(event)
  await fetchRooms()
}

const handleCampusChange = async (event) => {
  onCampusChange(event)
  buildingPage.value = 0
  await fetchRooms()
}

const handleBuildingChange = async (event) => {
  onBuildingChange(event)
  buildingPage.value = 0
  await fetchRooms()
}

const resetToNow = async () => {
  applyNow()
  await fetchRooms()
}

const reloadPage = async () => {
  pageLoading.value = true
  pageError.value = ''
  try {
    await loadMeta()
    await fetchRooms()
  } catch (error) {
    pageError.value = error?.statusMessage || '课表信息加载失败'
    pageLoading.value = false
  }
}

onMounted(async () => {
  try {
    await loadMeta()
    await fetchRooms()
  } catch (error) {
    pageError.value = error?.statusMessage || '课表信息加载失败'
    pageLoading.value = false
  }
})

Taro.useShareAppMessage(() => ({
  title: '江理一起来学空教室',
  path: '/pages/empty-classroom/index',
}))

Taro.useShareTimeline(() => ({
  title: '江理一起来学空教室',
  path: '/pages/empty-classroom/index',
}))
</script>

<style scoped></style>
