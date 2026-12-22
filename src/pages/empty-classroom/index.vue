<!-- eslint-disable vue/multi-word-component-names -->
<template>
  <page-meta
    :page-style="themeStore.pageStyle"
    :background-color="themeStore.nativeTheme.pageBg"
    :background-text-style="themeStore.nativeTheme.backgroundTextStyle"
  />
  <view class="h-screen bg-page flex flex-col text-fg" :class="[themeStore.rootClass]">
    <view v-if="pageLoading" class="flex-1 flex items-center justify-center">
      <text class="text-fg-muted text-sm">加载中...</text>
    </view>

    <schedule-not-open
      v-else-if="!isSemesterOpen"
      description="当前时间不在学期运行时间内，空教室查询暂未开放"
    />

    <view v-else-if="pageError" class="flex-1 flex flex-col items-center justify-center p-6 text-center">
      <text class="text-danger text-sm block">{{ pageError }}</text>
    </view>

    <template v-else>
      <view class="bg-surface px-3.5 py-2.5 shadow-sm shrink-0">
        <view class="grid grid-cols-3 gap-1.5">
          <picker :value="weekIndex" :range="weekLabels" @change="handleWeekChange">
            <view class="bg-surface-muted rounded-lg px-2.5 py-1.5">
              <text class="block text-fg-subtle text-xs">周次</text>
              <text class="mt-0.5 block truncate text-fg text-sm font-medium">{{ weekDisplay }}</text>
            </view>
          </picker>
          <picker :value="weekdayIndex" :range="weekdayLabels" @change="handleWeekdayChange">
            <view class="bg-surface-muted rounded-lg px-2.5 py-1.5">
              <text class="block text-fg-subtle text-xs">星期</text>
              <text class="mt-0.5 block truncate text-fg text-sm font-medium">{{ weekdayDisplay }}</text>
            </view>
          </picker>
          <view
            class="bg-surface-muted rounded-lg px-2.5 py-1.5 active:opacity-75 cursor-pointer"
            @tap="openPeriodModal"
          >
            <view class="flex items-center justify-between">
              <text class="block text-fg-subtle text-xs">节次范围</text>
              <text class="i-lucide-chevrons-up-down text-fg-subtle w-3 h-3"></text>
            </view>
            <text class="mt-0.5 block truncate text-fg text-sm font-medium">{{ periodDisplay }}</text>
          </view>
        </view>

        <view class="grid grid-cols-2 gap-1.5 mt-1.5">
          <picker :value="campusIndex" :range="campusLabels" @change="handleCampusChange">
            <view class="bg-surface-muted rounded-lg px-2.5 py-1.5">
              <text class="block text-fg-subtle text-xs">校区</text>
              <text class="mt-0.5 block truncate text-fg text-sm font-medium">{{ campusDisplay }}</text>
            </view>
          </picker>
          <picker :value="buildingIndex" :range="buildingLabels" @change="handleBuildingChange">
            <view class="bg-surface-muted rounded-lg px-2.5 py-1.5">
              <text class="block text-fg-subtle text-xs">楼栋</text>
              <text class="mt-0.5 block truncate text-fg text-sm font-medium">{{ buildingDisplay }}</text>
            </view>
          </picker>
        </view>

        <view class="flex items-center justify-between mt-2">
          <text class="text-xs text-fg-muted min-w-0 truncate">{{ listHint }}</text>
          <view
            v-if="!isAtNow"
            class="shrink-0 ml-3 text-xs text-brand font-medium flex items-center active:opacity-75"
            @tap="resetToNow"
          >
            <text class="i-lucide-rotate-ccw w-3.5 h-3.5 mr-1"></text>
            <text>回到此刻</text>
          </view>
        </view>
      </view>

      <view class="flex-1 flex flex-col min-h-0">
        <view v-if="buildings.length === 0" class="flex-1 p-4">
          <view class="bg-surface rounded-lg p-8 text-center shadow-sm">
            <text class="i-lucide-door-closed text-fg-subtle w-10 h-10 block mx-auto mb-3"></text>
            <text class="text-fg-muted block">这个范围没有可查询教室</text>
            <text class="text-fg-subtle text-sm mt-1 block">试试换个校区或楼栋</text>
          </view>
        </view>

        <view v-else class="flex-1 flex flex-col min-h-0">
        <view class="bg-surface px-3.5 pt-2 pb-2 shrink-0 border-b border-line/50">
          <view class="flex items-center justify-between">
            <view
              class="w-8 h-8 flex items-center justify-center rounded-full active:bg-surface-muted"
              :class="buildingPage > 0 ? 'text-fg' : 'text-fg-subtle/50'"
              @tap="prevBuilding"
            >
              <text class="i-lucide-chevron-left w-5 h-5"></text>
            </view>
            <view class="flex-1 min-w-0 text-center px-2">
              <text class="block text-base font-semibold text-fg truncate">
                {{ currentBuilding.campus }} · {{ currentBuilding.building }}
              </text>
            </view>
            <view
              class="w-8 h-8 flex items-center justify-center rounded-full active:bg-surface-muted"
              :class="buildingPage < buildings.length - 1 ? 'text-fg' : 'text-fg-subtle/50'"
              @tap="nextBuilding"
            >
              <text class="i-lucide-chevron-right w-5 h-5"></text>
            </view>
          </view>

          <view class="flex items-center justify-between mt-1 px-1">
            <view class="flex items-center space-x-2.5">
              <view class="flex items-center">
                <view class="w-2.5 h-2.5 rounded-full bg-success mr-1.5"></view>
                <text class="text-xs text-fg font-medium">{{ currentBuilding.emptyCount }} 空闲</text>
              </view>
              <view class="flex items-center">
                <view class="w-2.5 h-2.5 rounded-full bg-fg-subtle/40 mr-1.5"></view>
                <text class="text-xs text-fg-muted">{{ currentBuilding.occupiedCount }} 占用</text>
              </view>
              <text v-if="buildings.length > 1" class="text-xs text-fg-subtle">
                {{ buildingPage + 1 }}/{{ buildings.length }}
              </text>
            </view>

            <view
              class="flex items-center px-2.5 py-0.5 rounded-full text-xs transition-colors"
              :class="onlyEmpty ? 'bg-success-soft text-success font-medium' : 'bg-surface-muted text-fg-muted active:opacity-75'"
              @tap="toggleOnlyEmpty"
            >
              <text class="i-lucide-check w-3.5 h-3.5 mr-1" v-if="onlyEmpty"></text>
              <text class="i-lucide-filter w-3.5 h-3.5 mr-1" v-else></text>
              <text>只看空闲</text>
            </view>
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

                  <view v-if="onlyEmpty && item.emptyCount === 0" class="py-12 text-center">
                    <text class="i-lucide-door-closed text-fg-subtle w-10 h-10 block mx-auto mb-2"></text>
                    <text class="text-fg-muted text-sm block font-medium">该楼栋此时段暂无空闲教室</text>
                    <text class="text-fg-subtle text-xs mt-1 block">可左右滑动切换到其他楼栋，或关闭“只看空闲”</text>
                  </view>

                  <template v-else>
                    <view
                      v-for="floor in item.floors"
                      :key="`${item.key}-${floor.key}`"
                    >
                      <view class="flex items-center justify-between mb-2">
                        <text class="text-sm font-medium text-fg">{{ floor.label }}</text>
                        <text class="text-xs text-fg-muted">
                          {{ onlyEmpty ? `${floor.emptyCount} 间空闲` : `${floor.totalCount} 间` }}
                        </text>
                      </view>

                      <view
                        v-if="onlyEmpty && floor.emptyCount === 0"
                        class="py-2.5 px-3 rounded-lg bg-surface-muted/60 text-center"
                      >
                        <text class="text-xs text-fg-subtle">该层此时段无空闲教室</text>
                      </view>

                      <view v-else class="grid grid-cols-4 gap-2">
                        <view
                          v-for="room in (onlyEmpty ? floor.emptyRooms : floor.rooms)"
                          :key="room.id || room.name"
                          class="rounded-lg py-2 px-1 text-center active:scale-95 flex flex-col items-center justify-center"
                          :class="room.is_empty
                            ? 'bg-success-soft text-success'
                            : 'bg-surface-muted text-fg-subtle'"
                          @tap="onRoomTap(room)"
                        >
                          <text class="block text-sm font-semibold tracking-wide truncate max-w-full">
                            {{ room.shortName }}
                          </text>
                        </view>
                      </view>
                    </view>
                  </template>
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
      :catch-move="true"
      @tap="selectedRoom = null"
    >
      <view class="bg-surface rounded-2xl shadow-2xl max-w-sm w-full overflow-hidden" @tap.stop>
        <view class="flex items-center justify-between px-4 py-3 border-b border-line shrink-0">
          <view class="flex-1 min-w-0 pr-2">
            <text class="font-semibold text-fg block truncate">
              {{ selectedRoom.campus ? `${selectedRoom.campus} · ` : '' }}{{ selectedRoom.name }}
            </text>
          </view>
          <view
            class="flex items-center px-2 py-1 rounded bg-surface-muted text-xs text-fg-muted mr-1 active:opacity-75 cursor-pointer"
            @tap="copyText(selectedRoom.name, '教室名')"
          >
            <text class="i-lucide-copy w-3.5 h-3.5 mr-1"></text>
            <text>复制</text>
          </view>
          <view class="w-8 h-8 flex items-center justify-center rounded-full active:bg-surface-muted cursor-pointer" @tap="selectedRoom = null">
            <text class="i-lucide-x text-fg-muted w-5 h-5"></text>
          </view>
        </view>

        <scroll-view :scroll-y="true" style="max-height: 70vh;" :enhanced="true" :show-scrollbar="false">
          <view v-if="selectedRoom.is_empty" class="p-4 space-y-4">
            <view class="flex items-start">
              <view class="w-8 h-8 rounded-full bg-success-soft flex items-center justify-center shrink-0 mr-3 text-success">
                <text class="i-lucide-sparkles w-4 h-4"></text>
              </view>
              <view class="flex-1 min-w-0">
                <text class="block text-fg font-medium">当前范围全程空闲</text>
                <text class="block text-xs text-fg-muted mt-1">{{ timeSummary }}</text>
                <text class="block text-xs text-success mt-0.5">
                  {{ periods.length > 1 ? `连续 ${periods.length} 大节全程无排课，适合长时自习` : '当前时段无排课记录，可前往自习' }}
                </text>
              </view>
            </view>

            <view class="pt-2 border-t border-line">
              <view
                class="w-full py-2 px-3 rounded-lg bg-surface-muted text-center active:opacity-80 flex items-center justify-center text-xs text-fg-muted font-medium cursor-pointer"
                @tap="openPeriodModalFromRoom"
              >
                <text class="i-lucide-calendar-range w-3.5 h-3.5 mr-1.5"></text>
                <text>调整查询节次范围</text>
              </view>
            </view>
          </view>

          <view v-else-if="periods.length > 1" class="p-4 space-y-3">
            <view class="flex items-center justify-between">
              <text class="text-xs font-medium text-fg">各节次排课明细</text>
              <text class="text-xs text-fg-muted">{{ timeSummary }}</text>
            </view>

            <view class="space-y-2">
              <view
                v-for="p in periods"
                :key="p"
                class="p-2.5 rounded-lg border flex items-center justify-between"
                :class="selectedRoom.periodStatus?.[p]?.isEmpty
                  ? 'bg-success-soft/30 border-success/30'
                  : 'bg-surface-muted/70 border-line'"
              >
                <view class="flex items-center min-w-0 flex-1 pr-2">
                  <view
                    class="w-2 h-2 rounded-full mr-2 shrink-0"
                    :class="selectedRoom.periodStatus?.[p]?.isEmpty ? 'bg-success' : 'bg-fg-subtle/50'"
                  ></view>
                  <view class="min-w-0 flex-1">
                    <text class="text-xs font-medium block text-fg">
                      第{{ p }}节 ({{ TIME_SLOTS[p] }})
                    </text>
                    <text
                      v-if="!selectedRoom.periodStatus?.[p]?.isEmpty && selectedRoom.periodStatus?.[p]?.offerings?.[0]?.course_name"
                      class="text-xs text-fg-muted mt-0.5 block truncate"
                    >
                      {{ selectedRoom.periodStatus[p].offerings[0].course_name }}
                      <text v-if="selectedRoom.periodStatus[p].offerings[0].teacher_text">
                        · {{ selectedRoom.periodStatus[p].offerings[0].teacher_text }}
                      </text>
                    </text>
                    <text
                      v-else-if="selectedRoom.periodStatus?.[p]?.isEmpty"
                      class="text-xs text-success mt-0.5 block font-medium"
                    >
                      空闲无课
                    </text>
                  </view>
                </view>
                <view class="shrink-0">
                  <text
                    class="text-xs px-2 py-0.5 rounded font-medium"
                    :class="selectedRoom.periodStatus?.[p]?.isEmpty
                      ? 'bg-success-soft text-success'
                      : 'bg-surface text-fg-muted'"
                  >
                    {{ selectedRoom.periodStatus?.[p]?.isEmpty ? '空闲' : '上课' }}
                  </text>
                </view>
              </view>
            </view>

            <view class="pt-1">
              <view
                class="w-full py-2 px-3 rounded-lg bg-surface-muted text-center active:opacity-80 flex items-center justify-center text-xs text-fg-muted font-medium cursor-pointer"
                @tap="openPeriodModalFromRoom"
              >
                <text class="i-lucide-calendar-range w-3.5 h-3.5 mr-1.5"></text>
                <text>调整查询节次范围</text>
              </view>
            </view>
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
        </scroll-view>
      </view>
    </view>

    <!-- 节次范围选择面板 (BottomSheet) -->
    <view
      v-if="showPeriodModal"
      class="fixed inset-0 bg-overlay flex flex-col justify-end z-50"
      :catch-move="true"
      @tap="showPeriodModal = false"
    >
      <view class="bg-surface rounded-t-2xl shadow-2xl w-full overflow-hidden" @tap.stop>
        <view class="flex items-center justify-between px-4 pt-4 pb-3 border-b border-line shrink-0">
          <view>
            <text class="text-base font-semibold text-fg block">选择节次范围</text>
            <text class="text-xs text-fg-muted mt-0.5">支持跨节次连续空闲查询</text>
          </view>
          <view class="w-8 h-8 flex items-center justify-center rounded-full active:bg-surface-muted" @tap="showPeriodModal = false">
            <text class="i-lucide-x text-fg-muted w-5 h-5"></text>
          </view>
        </view>

        <!-- 5大节可视化区间选择 -->
        <scroll-view :scroll-y="true" style="max-height: 60vh;">
          <view class="px-4 py-3">
            <view class="flex items-center justify-between mb-2.5">
              <text class="text-xs text-fg-subtle font-medium">起止节次点选 (1~5大节)</text>
              <text class="text-xs text-blue-500 font-medium" v-if="selectionStep === 1">请点击选择结束节次</text>
              <text class="text-xs text-fg-muted" v-else>点击两节确定范围，单节直接生效</text>
            </view>

            <view class="space-y-1.5">
              <view
                v-for="p in [1, 2, 3, 4, 5]"
                :key="p"
                class="flex items-center justify-between px-3.5 py-2.5 rounded-xl border"
                :class="getPClass(p)"
                hover-class="none"
                @tap="handlePeriodSelect(p)"
              >
                <view class="flex items-center">
                  <view
                    class="w-7 h-7 rounded-full flex items-center justify-center text-xs font-semibold mr-3"
                    :class="isPActive(p)
                      ? 'bg-blue-100 text-blue-600 dark:bg-blue-900/40 dark:text-blue-300'
                      : 'bg-surface-muted text-fg-muted'"
                  >
                    {{ p }}
                  </view>
                  <view>
                    <text
                      class="text-sm font-semibold block"
                      :class="isPActive(p) ? 'text-blue-600 dark:text-blue-300' : 'text-fg'"
                    >
                      第{{ p }}节
                    </text>
                    <text
                      class="text-xs block mt-0.5"
                      :class="isPActive(p) ? 'text-blue-400 dark:text-blue-400/80' : 'text-fg-muted'"
                    >
                      {{ TIME_SLOTS[p] }}
                    </text>
                  </view>
                </view>

                <view class="flex items-center">
                  <text
                    v-if="p === tempStartPeriod && selectionStep === 1"
                    class="text-xs font-medium px-2 py-0.5 rounded-md bg-blue-100 text-blue-600 dark:bg-blue-900/50 dark:text-blue-300"
                  >
                    起始
                  </text>
                  <text
                    v-else-if="p === tempStartPeriod && p === tempEndPeriod"
                    class="text-xs font-medium px-2 py-0.5 rounded-md bg-blue-100 text-blue-600 dark:bg-blue-900/50 dark:text-blue-300"
                  >
                    单节
                  </text>
                  <text
                    v-else-if="p === tempStartPeriod"
                    class="text-xs font-medium px-2 py-0.5 rounded-md bg-blue-100 text-blue-600 dark:bg-blue-900/50 dark:text-blue-300"
                  >
                    起始
                  </text>
                  <text
                    v-else-if="p === tempEndPeriod"
                    class="text-xs font-medium px-2 py-0.5 rounded-md bg-blue-100 text-blue-600 dark:bg-blue-900/50 dark:text-blue-300"
                  >
                    结束
                  </text>
                  <text
                    v-else-if="p > tempStartPeriod && p < tempEndPeriod"
                    class="text-xs text-blue-400 dark:text-blue-400 font-medium px-2 py-0.5"
                  >
                    连续
                  </text>
                  <text v-else class="text-xs text-fg-subtle">
                    {{ p <= 2 ? '上午' : (p <= 4 ? '下午' : '晚上') }}
                  </text>
                </view>
              </view>
            </view>
          </view>
        </scroll-view>

        <!-- 底部确定栏 -->
        <view class="px-4 pb-4 pt-3 border-t border-line flex items-center justify-between shrink-0">
          <view class="min-w-0 pr-3">
            <text class="block text-xs text-fg-muted">已选范围</text>
            <text class="block text-sm font-semibold text-fg mt-0.5 truncate">
              {{ tempPeriodSummary }}
            </text>
          </view>
          <view
            class="px-6 py-2.5 rounded-xl bg-brand text-white text-sm font-medium shrink-0 active:opacity-90 shadow-sm cursor-pointer"
            @tap="confirmPeriodRange"
          >
            确定查询
          </view>
        </view>
      </view>
    </view>
    </template>
  </view>
</template>

<script setup>
import { useThemePage } from '../../composables/useThemePage'
import ScheduleNotOpen from '../../components/ScheduleNotOpen.vue'
import {
  copyText,
  formatOfferingTime,
  groupBuildingFloors,
  mergeMultiPeriodRooms,
  toSlot,
  useScheduleIndex,
} from '../../composables/useScheduleIndex'
import { TIME_SLOTS } from '../../utils/constants'
import { computed, onMounted, ref } from 'vue'
import Taro from '@tarojs/taro'
import { scheduleIndexAPI } from '../../api'

const themeStore = useThemePage()

const {
  isSemesterOpen,
  checkSemesterStatus,
  semester,
  isHoliday,
  weekDisplay,
  weekdayDisplay,
  periodDisplay,
  campusDisplay,
  buildingDisplay,
  weekIndex,
  weekdayIndex,
  campusIndex,
  buildingIndex,
  weekLabels,
  weekdayLabels,
  campusLabels,
  buildingLabels,
  timeSummary,
  isAtNow,
  slot,
  week,
  weekday,
  period,
  startPeriod,
  endPeriod,
  periods,
  setPeriodRange,
  campus,
  building,
  loadMeta,
  applyNow,
  onWeekChange,
  onWeekdayChange,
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
const onlyEmpty = ref(false)
let fetchSeq = 0

// 短期内存缓存（3分钟），加速多节次跨度查询与往返切换
const roomQueryCache = new Map()
const ROOM_CACHE_TTL = 3 * 60 * 1000

const getCachedOrFetchSlot = async (params, p) => {
  const cacheKey = `${params.semester}|${params.week}|${params.slot}|${params.campus || ''}|${params.building || ''}`
  const cached = roomQueryCache.get(cacheKey)
  const now = Date.now()

  if (cached && now - cached.time < ROOM_CACHE_TTL) {
    return {
      ...cached.data,
      period: p,
    }
  }

  const res = await scheduleIndexAPI.getEmptyClassrooms(params)
  roomQueryCache.set(cacheKey, {
    data: res,
    time: now,
  })
  return {
    ...res,
    period: p,
  }
}

// 节次范围选择面板状态
const showPeriodModal = ref(false)
const tempStartPeriod = ref(1)
const tempEndPeriod = ref(1)
const selectionStep = ref(0)

const openPeriodModal = () => {
  tempStartPeriod.value = startPeriod.value || period.value || 1
  tempEndPeriod.value = endPeriod.value || tempStartPeriod.value
  selectionStep.value = 0
  showPeriodModal.value = true
}

const openPeriodModalFromRoom = () => {
  selectedRoom.value = null
  openPeriodModal()
}

const handlePeriodSelect = (p) => {
  if (selectionStep.value === 0) {
    tempStartPeriod.value = p
    tempEndPeriod.value = p
    selectionStep.value = 1
  } else {
    if (p >= tempStartPeriod.value) {
      tempEndPeriod.value = p
    } else {
      tempEndPeriod.value = tempStartPeriod.value
      tempStartPeriod.value = p
    }
    selectionStep.value = 0
  }
}

const isPActive = (p) => (
  p >= tempStartPeriod.value && p <= tempEndPeriod.value
)

const getPClass = (p) => {
  if (p === tempStartPeriod.value || p === tempEndPeriod.value) {
    return 'bg-blue-50/80 border-blue-300/80 dark:bg-blue-950/30 dark:border-blue-800/50'
  }
  if (p > tempStartPeriod.value && p < tempEndPeriod.value) {
    return 'bg-blue-50/50 border-blue-200 dark:bg-blue-950/20 dark:border-blue-800/30'
  }
  return 'bg-surface border-line'
}

const tempPeriodSummary = computed(() => {
  const s = tempStartPeriod.value
  const e = tempEndPeriod.value
  if (s === e) {
    return `第${s}节 (${TIME_SLOTS[s]})`
  }
  const startT = TIME_SLOTS[s]?.split('-')[0]
  const endT = TIME_SLOTS[e]?.split('-')[1]
  return `第${s}–${e}节 (${startT}–${endT} · 共${e - s + 1}节课)`
})

const confirmPeriodRange = async () => {
  setPeriodRange(tempStartPeriod.value, tempEndPeriod.value)
  showPeriodModal.value = false
  await fetchRooms()
}

const toggleOnlyEmpty = () => {
  onlyEmpty.value = !onlyEmpty.value
}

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
  if (!isSemesterOpen.value) {
    rooms.value = []
    emptyCount.value = 0
    occupiedCount.value = 0
    pageLoading.value = false
    return
  }

  if (!semester.value || !weekday.value || !periods.value.length) {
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
    const currentPeriods = [...periods.value]
    const requests = currentPeriods.map((p) => {
      const pSlot = toSlot(weekday.value, p)
      const params = {
        semester: semester.value,
        week: week.value,
        slot: pSlot,
        campus: campus.value,
        building: building.value,
      }
      return getCachedOrFetchSlot(params, p)
    })

    const results = await Promise.all(requests)

    if (seq !== fetchSeq) return

    const merged = mergeMultiPeriodRooms(results)
    rooms.value = merged.list
    emptyCount.value = merged.emptyCount
    occupiedCount.value = merged.occupiedCount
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
    const status = await checkSemesterStatus()
    if (!status?.isOpen) {
      pageLoading.value = false
      return
    }
    await loadMeta()
    await fetchRooms()
  } catch (error) {
    pageError.value = error?.statusMessage || error?.message || '课表信息加载失败'
    pageLoading.value = false
  }
}

onMounted(async () => {
  await reloadPage()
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
