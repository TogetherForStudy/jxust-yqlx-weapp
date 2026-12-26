<template>
  <view class="px-4">
    <view class="flex justify-between items-center mb-2">
      <text class="text-fg font-medium">番茄钟</text>
      <view
        class="flex shrink-0 items-center gap-0.5 pl-1 py-1 text-sm text-brand active:opacity-60"
        role="button"
        @tap="openRankingModal"
      >
        <text class="i-lucide-trophy w-4 h-4"></text>
        <text>排行榜</text>
      </view>
    </view>

    <view class="bg-surface rounded-xl shadow-sm overflow-hidden">
      <view class="p-4">
        <view class="flex gap-2 mb-4">
          <view
            v-for="preset in modePresets"
            :key="preset.key"
            class="flex-1 rounded-xl border px-2 py-2 text-center transition-colors"
            :class="[
              mode === preset.key ? preset.activeClass : preset.inactiveClass,
              isRunning && mode !== preset.key ? 'opacity-50' : ''
            ]"
            @tap="switchMode(preset.key)"
          >
            <text class="block text-sm font-semibold">{{ preset.label }}</text>
            <text class="block text-xs opacity-80 mt-1">{{ preset.shortLabel }}</text>
          </view>
        </view>

        <view
          class="rounded-2xl p-4 bg-gradient-to-br text-fg shadow-sm border"
          :class="currentPreset.panelClass"
        >
          <view class="flex items-center justify-between gap-3">
            <view class="pomodoro-clock flex items-center text-fg">
              <text class="pomodoro-digits">{{ formattedMinutes }}</text>
              <view
                class="flex flex-col items-center justify-center gap-1.5 mx-2"
                :class="isRunning ? 'pomodoro-colon-pulse' : 'opacity-85'"
              >
                <view class="w-1.5 h-1.5 rounded-full" :class="currentPreset.progressClass"></view>
                <view class="w-1.5 h-1.5 rounded-full" :class="currentPreset.progressClass"></view>
              </view>
              <text class="pomodoro-digits">{{ formattedSeconds }}</text>
            </view>
            <view
              class="px-2.5 py-1 rounded-full text-xs font-medium border bg-surface shrink-0"
              :class="currentPreset.badgeClass"
            >
              {{ isRunning ? '进行中' : '待开始' }}
            </view>
          </view>

          <view class="mt-4">
            <view class="h-2 rounded-full overflow-hidden" :class="currentPreset.trackClass">
              <view
                class="h-full rounded-full transition-all duration-300"
                :class="currentPreset.progressClass"
                :style="{ width: `${progressPercent}%` }"
              ></view>
            </view>
            <view class="flex items-center justify-between mt-2 text-xs text-fg-muted">
              <text>{{ progressText }}</text>
              <text>{{ currentPreset.shortLabel }}</text>
            </view>
          </view>

          <view class="grid grid-cols-2 gap-3 mt-4">
            <view
              class="rounded-xl py-3 text-center text-sm font-semibold text-white active:opacity-90"
              :class="currentPreset.primaryButtonClass"
              @tap="toggleTimer"
            >
              <view class="flex items-center justify-center leading-none">
                <text
                  :class="isRunning ? 'i-lucide-pause' : 'i-lucide-play'"
                  class="w-4 h-4 mr-1.5 leading-none shrink-0"
                ></text>
                <text class="leading-none">{{ isRunning ? '暂停' : '开始' }}</text>
              </view>
            </view>
            <view
              class="rounded-xl py-3 text-center text-sm font-semibold border bg-surface transition-opacity"
              :class="[
                currentPreset.secondaryButtonClass,
                canReset ? 'active:opacity-80' : 'opacity-45'
              ]"
              @tap="confirmResetTimer"
            >
              <view class="flex items-center justify-center leading-none">
                <text class="i-lucide-rotate-ccw w-4 h-4 mr-1.5 leading-none shrink-0"></text>
                <text class="leading-none">重置</text>
              </view>
            </view>
          </view>
        </view>

      </view>
    </view>

    <AppModal v-if="showRankingModal" title="专注排行榜" @close="showRankingModal = false">
      <view
        v-if="authStore.isLoggedIn"
        class="px-4 py-2.5 bg-page border-b border-line flex items-center justify-center shrink-0"
      >
        <text class="text-sm text-fg-muted">我的累计完成</text>
        <text class="text-sm font-semibold text-fg ml-2">{{ completedCount }} 次</text>
      </view>

      <view v-if="!authStore.isLoggedIn" class="flex flex-col items-center justify-center py-10 px-6">
        <view class="i-lucide-timer-reset text-2xl text-fg-subtle mb-3"></view>
        <text class="text-base text-fg">登录后查看排行榜与同步进度</text>
        <text class="text-sm text-fg-muted mt-1">当前仍可使用本地番茄钟</text>
      </view>

      <view v-else-if="isLoadingRanking && ranking.length === 0" class="flex items-center justify-center py-10">
        <text class="text-sm text-fg-muted">加载中...</text>
      </view>

      <view v-else-if="ranking.length === 0" class="flex flex-col items-center justify-center py-10 px-6">
        <view class="i-lucide-award text-2xl text-fg-subtle mb-3"></view>
        <text class="text-base text-fg">还没有排行数据</text>
        <text class="text-sm text-fg-muted mt-1">完成一个番茄后会自动同步</text>
      </view>

      <scroll-view v-else :scroll-y="true" style="max-height: 52vh;">
        <view class="px-4 py-2 border-b border-line bg-page grid grid-cols-[44px_1fr_84px] gap-3 text-xs text-fg-muted font-medium">
          <text></text>
          <text>昵称</text>
          <text class="text-right whitespace-nowrap">专注次数</text>
        </view>
        <view class="divide-y divide-line">
          <view
            v-for="(item, index) in ranking"
            :key="`${item.nickname || 'rank'}-${index}`"
            class="px-4 py-2 grid grid-cols-[44px_1fr_84px] gap-3 items-center bg-surface"
          >
            <view class="flex items-center">
              <view
                class="w-7 h-7 rounded-md flex items-center justify-center text-xs font-semibold shrink-0"
                :class="getRankBadgeClass(index)"
              >
                {{ index + 1 }}
              </view>
            </view>
            <view class="min-w-0">
              <text class="block text-sm font-medium text-fg truncate">番茄{{ item.nickname }}</text>
            </view>
            <text class="text-sm font-semibold text-fg text-right tabular-nums">{{ item.pomodoro_count }}</text>
          </view>
        </view>
      </scroll-view>
    </AppModal>
  </view>
</template>

<script setup>
import AppModal from '../../../components/AppModal.vue'
import './pomodoro-font.css'
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import Taro from '@tarojs/taro'
import { showNativeModal } from '../../../utils/modal'
import { pomodoroAPI } from '../../../api'
import { useAuthStore } from '../../../stores/auth'

defineOptions({
  name: 'PomodoroCard'
})

const emit = defineEmits(['modal-visibility-change'])

const STORAGE_KEY = 'home-pomodoro-state-v1'
const DEFAULT_MODE = 'focus'
const FOCUS_SESSIONS_PER_LONG_BREAK = 4

const modePresets = [
  {
    key: 'focus',
    label: '专注',
    shortLabel: '25 分钟',
    duration: 25 * 60,
    panelClass: 'from-rose-50 to-orange-50 border-rose-100 dark:from-rose-900/40 dark:to-orange-900/30 dark:border-rose-800/50',
    activeClass: 'bg-rose-400 border-rose-400 text-white dark:bg-rose-500/80 dark:border-rose-500/75',
    inactiveClass: 'bg-surface border-line text-fg-muted',
    badgeClass: 'text-rose-500 border-rose-200 dark:text-rose-300 dark:border-rose-800',
    trackClass: 'bg-black/5 dark:bg-white/10',
    progressClass: 'bg-rose-400 dark:bg-rose-400',
    primaryButtonClass: 'bg-rose-400 dark:bg-rose-500/90',
    secondaryButtonClass: 'border-rose-200 text-rose-500 dark:border-rose-800 dark:text-rose-300'
  },
  {
    key: 'shortBreak',
    label: '短休',
    shortLabel: '5 分钟',
    duration: 5 * 60,
    panelClass: 'from-emerald-50 to-teal-50 border-emerald-100 dark:from-emerald-900/40 dark:to-teal-900/30 dark:border-emerald-800/50',
    activeClass: 'bg-emerald-500 border-emerald-500 text-white dark:bg-emerald-600/85 dark:border-emerald-600/80',
    inactiveClass: 'bg-surface border-line text-fg-muted',
    badgeClass: 'text-emerald-600 border-emerald-200 dark:text-emerald-300 dark:border-emerald-800',
    trackClass: 'bg-black/5 dark:bg-white/10',
    progressClass: 'bg-emerald-500 dark:bg-emerald-400',
    primaryButtonClass: 'bg-emerald-500 dark:bg-emerald-600',
    secondaryButtonClass: 'border-emerald-200 text-emerald-600 dark:border-emerald-800 dark:text-emerald-300'
  },
  {
    key: 'longBreak',
    label: '长休',
    shortLabel: '15 分钟',
    duration: 15 * 60,
    panelClass: 'from-sky-50 to-indigo-50 border-sky-100 dark:from-sky-900/40 dark:to-indigo-900/30 dark:border-sky-800/50',
    activeClass: 'bg-sky-500 border-sky-500 text-white dark:bg-sky-600/85 dark:border-sky-600/80',
    inactiveClass: 'bg-surface border-line text-fg-muted',
    badgeClass: 'text-sky-600 border-sky-200 dark:text-sky-300 dark:border-sky-800',
    trackClass: 'bg-black/5 dark:bg-white/10',
    progressClass: 'bg-sky-500 dark:bg-sky-400',
    primaryButtonClass: 'bg-sky-500 dark:bg-sky-600',
    secondaryButtonClass: 'border-sky-200 text-sky-600 dark:border-sky-800 dark:text-sky-300'
  }
]

const modePresetMap = modePresets.reduce((accumulator, preset) => {
  accumulator[preset.key] = preset
  return accumulator
}, {})

const authStore = useAuthStore()

const mode = ref(DEFAULT_MODE)
const remainingSeconds = ref(modePresetMap[DEFAULT_MODE].duration)
const isRunning = ref(false)
const endTimestamp = ref(null)
const timer = ref(null)
const completionInFlight = ref(false)
const completedFocusSessions = ref(0)
const cycleDate = ref('')

const completedCount = ref(0)
const ranking = ref([])
const isLoadingCount = ref(false)
const isLoadingRanking = ref(false)
const showRankingModal = ref(false)

// 通知父页面弹窗显隐，以便锁定/恢复页面滚动，避免滚动穿透
watch(showRankingModal, (visible) => {
  emit('modal-visibility-change', visible)
})

const currentPreset = computed(() => modePresetMap[mode.value] || modePresetMap[DEFAULT_MODE])
const canReset = computed(() => isRunning.value || remainingSeconds.value !== currentPreset.value.duration)
const formattedMinutes = computed(() => {
  const normalized = Math.max(0, Number(remainingSeconds.value) || 0)
  return String(Math.floor(normalized / 60)).padStart(2, '0')
})
const formattedSeconds = computed(() => {
  const normalized = Math.max(0, Number(remainingSeconds.value) || 0)
  return String(normalized % 60).padStart(2, '0')
})
const progressPercent = computed(() => {
  const total = currentPreset.value.duration
  if (total <= 0) return 0

  const percent = ((total - remainingSeconds.value) / total) * 100
  return Math.min(100, Math.max(0, Number(percent.toFixed(1))))
})
const progressText = computed(() => {
  if (remainingSeconds.value === currentPreset.value.duration) {
    return '准备开始'
  }

  const elapsedMinutes = Math.floor((currentPreset.value.duration - remainingSeconds.value) / 60)
  return `已进行 ${elapsedMinutes} 分钟`
})

const getTodayKey = () => {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

const ensureDailyCycleState = () => {
  const todayKey = getTodayKey()

  if (cycleDate.value !== todayKey) {
    completedFocusSessions.value = 0
    cycleDate.value = todayKey
  }
}

const normalizePomodoroCount = (payload) => {
  const count = Number(payload?.pomodoro_count)
  return Number.isFinite(count) ? count : 0
}

const normalizePomodoroRanking = (payload) => {
  if (!Array.isArray(payload)) {
    return []
  }

  return payload
    .map((item, index) => {
      const count = Number(item?.pomodoro_count)

      return {
        nickname: String(item?.nickname ?? `${index + 1}`),
        pomodoro_count: Number.isFinite(count) ? count : 0
      }
    })
    .sort((left, right) => right.pomodoro_count - left.pomodoro_count)
}

const persistState = () => {
  try {
    Taro.setStorageSync(STORAGE_KEY, {
      mode: mode.value,
      remainingSeconds: remainingSeconds.value,
      isRunning: isRunning.value,
      endTimestamp: endTimestamp.value,
      completedFocusSessions: completedFocusSessions.value,
      cycleDate: cycleDate.value || getTodayKey()
    })
  } catch (error) {
    console.error('保存番茄钟状态失败:', error)
  }
}

const stopTimer = () => {
  if (timer.value) {
    clearInterval(timer.value)
    timer.value = null
  }
}

const syncRemainingFromTimestamp = () => {
  if (!isRunning.value || !endTimestamp.value) {
    return remainingSeconds.value
  }

  const nextRemaining = Math.max(0, Math.ceil((endTimestamp.value - Date.now()) / 1000))
  remainingSeconds.value = nextRemaining
  return nextRemaining
}

const startTimer = () => {
  stopTimer()
  timer.value = setInterval(() => {
    const nextRemaining = syncRemainingFromTimestamp()
    if (nextRemaining <= 0) {
      void handleSessionCompletion()
    }
  }, 1000)
}

const restoreState = () => {
  try {
    const savedState = Taro.getStorageSync(STORAGE_KEY)
    if (!savedState || typeof savedState !== 'object') {
      resetTimer()
      return
    }

    const nextMode = modePresetMap[savedState.mode] ? savedState.mode : DEFAULT_MODE
    mode.value = nextMode

    const presetDuration = modePresetMap[nextMode].duration
    const storedRemaining = Number(savedState.remainingSeconds)
    remainingSeconds.value = Number.isFinite(storedRemaining)
      ? Math.min(presetDuration, Math.max(0, storedRemaining))
      : presetDuration
    const storedCompletedFocusSessions = Number(savedState.completedFocusSessions)
    completedFocusSessions.value = Number.isFinite(storedCompletedFocusSessions)
      ? Math.max(0, storedCompletedFocusSessions)
      : 0
    cycleDate.value = typeof savedState.cycleDate === 'string' && savedState.cycleDate
      ? savedState.cycleDate
      : getTodayKey()
    ensureDailyCycleState()

    isRunning.value = Boolean(savedState.isRunning)
    const storedEndTimestamp = Number(savedState.endTimestamp)
    endTimestamp.value = Number.isFinite(storedEndTimestamp) ? storedEndTimestamp : null

    if (isRunning.value && endTimestamp.value) {
      const nextRemaining = syncRemainingFromTimestamp()
      if (nextRemaining <= 0) {
        void handleSessionCompletion()
      } else {
        startTimer()
      }
    } else {
      isRunning.value = false
      endTimestamp.value = null
    }

    persistState()
  } catch (error) {
    console.error('恢复番茄钟状态失败:', error)
    resetTimer()
  }
}

const loadCountData = async () => {
  if (!authStore.isLoggedIn || isLoadingCount.value) {
    return
  }

  isLoadingCount.value = true

  try {
    const countData = await pomodoroAPI.getCount()
    completedCount.value = normalizePomodoroCount(countData)
  } catch (error) {
    console.error('加载专注次数失败:', error)
  } finally {
    isLoadingCount.value = false
  }
}

const loadRankingData = async () => {
  if (!authStore.isLoggedIn || isLoadingRanking.value) {
    return
  }

  isLoadingRanking.value = true

  try {
    const rankingData = await pomodoroAPI.getRanking()
    ranking.value = normalizePomodoroRanking(rankingData)
  } catch (error) {
    console.error('加载排行榜失败:', error)
  } finally {
    isLoadingRanking.value = false
  }
}

const openRankingModal = async () => {
  showRankingModal.value = true
  await Promise.all([
    loadCountData(),
    loadRankingData()
  ])
}

const switchMode = async (nextMode) => {
  if (!modePresetMap[nextMode] || mode.value === nextMode) {
    return
  }

  if (isRunning.value) {
    Taro.showToast({
      title: '请先暂停当前计时',
      icon: 'none'
    })
    return
  }

  const hasProgress = remainingSeconds.value !== currentPreset.value.duration
  if (hasProgress) {
    const result = await showNativeModal({
      title: '切换状态',
      content: '切换后会清除当前计时，确定继续吗？',
      confirmText: '切换',
      destructive: true
    })

    if (!result.confirm) {
      return
    }
  }

  stopTimer()
  mode.value = nextMode
  isRunning.value = false
  endTimestamp.value = null
  remainingSeconds.value = modePresetMap[nextMode].duration
  persistState()
}

const toggleTimer = () => {
  if (isRunning.value) {
    stopTimer()
    syncRemainingFromTimestamp()
    isRunning.value = false
    endTimestamp.value = null
    persistState()
    return
  }

  if (remainingSeconds.value <= 0) {
    remainingSeconds.value = currentPreset.value.duration
  }

  isRunning.value = true
  endTimestamp.value = Date.now() + remainingSeconds.value * 1000
  persistState()
  startTimer()
}

const resetTimer = () => {
  stopTimer()
  isRunning.value = false
  endTimestamp.value = null
  remainingSeconds.value = currentPreset.value.duration
  persistState()
}

const confirmResetTimer = async () => {
  if (!canReset.value) return
  const result = await showNativeModal({
    title: '重置番茄钟',
    content: '确定要重置当前计时吗？',
    confirmText: '重置',
    destructive: true
  })

  if (!result.confirm) {
    return
  }

  resetTimer()
}

const handleSessionCompletion = async () => {
  if (completionInFlight.value) {
    return
  }

  completionInFlight.value = true
  stopTimer()

  const completedMode = mode.value
  let nextMode = 'focus'

  isRunning.value = false
  endTimestamp.value = null
  remainingSeconds.value = 0
  persistState()

  try {
    try {
      Taro.vibrateShort()
    } catch (error) {
      console.error('触发振动提醒失败:', error)
    }

    if (completedMode === 'focus' && authStore.isLoggedIn) {
      await pomodoroAPI.increment()
      if (showRankingModal.value) {
        await Promise.all([
          loadCountData(),
          loadRankingData()
        ])
      }
    }

    if (completedMode === 'focus') {
      ensureDailyCycleState()
      completedFocusSessions.value += 1
      nextMode = completedFocusSessions.value % FOCUS_SESSIONS_PER_LONG_BREAK === 0
        ? 'longBreak'
        : 'shortBreak'
    } else {
      ensureDailyCycleState()
      nextMode = 'focus'
      if (completedMode === 'longBreak') {
        completedFocusSessions.value = 0
      }
    }

    mode.value = nextMode
    remainingSeconds.value = modePresetMap[nextMode].duration
    persistState()

    Taro.showToast({
      title: completedMode === 'focus'
        ? (nextMode === 'longBreak' ? '进入长休' : '专注完成')
        : '休息结束',
      icon: 'success'
    })
  } catch (error) {
    console.error('处理番茄钟完成事件失败:', error)
    mode.value = nextMode
    remainingSeconds.value = modePresetMap[nextMode].duration
    persistState()
  } finally {
    completionInFlight.value = false
  }
}

const getRankBadgeClass = (index) => {
  if (index === 0) return 'bg-warning-soft text-warning'
  if (index === 1) return 'bg-brand-soft text-brand'
  if (index === 2) return 'bg-warning-soft text-warning'
  return 'bg-surface-muted text-fg-muted'
}

watch(
  () => authStore.isLoggedIn,
  (isLoggedIn) => {
    if (!isLoggedIn) {
      completedCount.value = 0
      ranking.value = []
    }
  },
  { immediate: true }
)

Taro.useDidShow(() => {
  restoreState()
})

Taro.useDidHide(() => {
  stopTimer()
  if (isRunning.value) {
    syncRemainingFromTimestamp()
  }
  persistState()
})

onBeforeUnmount(() => {
  stopTimer()
  if (isRunning.value) {
    syncRemainingFromTimestamp()
  }
  persistState()
})
</script>

<style>
.pomodoro-clock,
.pomodoro-digits {
  font-family: 'PomodoroDigits', ui-rounded, 'SF Pro Rounded', -apple-system, sans-serif;
  font-weight: 600;
  font-size: 84rpx;
  line-height: 1;
  letter-spacing: 0.02em;
  font-variant-numeric: tabular-nums;
  font-feature-settings: 'tnum' 1;
}

.pomodoro-digits {
  display: inline-block;
  min-width: 1.22em;
  text-align: center;
}

.pomodoro-colon-pulse {
  animation: pomodoro-colon-pulse 1s ease-in-out infinite;
}

@keyframes pomodoro-colon-pulse {
  0%, 100% { opacity: 0.95; }
  50% { opacity: 0.25; }
}
</style>
