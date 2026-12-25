<template>
  <view class="px-4">
    <view class="flex items-center justify-between mb-2">
      <text class="text-fg font-medium">{{ periodTitles[period] }}</text>
      <view
        v-if="authStore.isLoggedIn"
        class="flex shrink-0 items-center gap-0.5 pl-1 py-1 text-sm text-brand active:opacity-60"
        role="button"
        aria-label="美食记录"
        @tap="openHistory"
      >
        <text class="i-lucide-history w-4 h-4"></text>
        <text>历史</text>
      </view>
    </view>
    <view class="bg-surface rounded-xl shadow-sm p-3">
      <view v-if="!meal" class="grid grid-cols-4 gap-1.5">
        <view
          v-for="item in campuses"
          :key="item"
          class="text-center rounded-lg text-sm py-2"
          :class="campus === item ? 'bg-brand-soft text-brand font-semibold' : 'bg-surface-muted text-fg-muted'"
          @tap="chooseCampus(item)"
        >{{ item }}</view>
      </view>

      <view v-else :key="meal.id" class="meal-reveal flex items-center gap-3 px-1">
        <view class="bg-warning-soft w-11 h-11 shrink-0 rounded-full flex items-center justify-center">
          <text class="i-lucide-soup text-warning w-6 h-6"></text>
        </view>
        <view class="min-w-0 flex-1 break-all">
          <text class="block text-lg font-semibold">{{ meal.name }}</text>
          <view class="flex items-center gap-1 text-sm text-fg-muted mt-0.5">
            <text class="i-lucide-map-pin shrink-0 w-3.5 h-3.5"></text>
            <text>{{ meal.campus }}{{ meal.location ? ' · ' + meal.location : '' }}</text>
          </view>
        </view>
      </view>
      <MealTip v-if="meal" :meal-id="meal.id" />
      <view v-if="errorText" class="mt-3 text-sm text-center text-fg-muted">{{ errorText }}</view>

      <view v-if="meal" class="mt-3 flex items-center justify-center gap-1.5 py-2.5 bg-surface-muted rounded-lg text-sm text-fg-muted">
        <text class="i-lucide-clock w-4 h-4"></text>
        {{ period }}已推荐 · 下一餐再来
      </view>
      <view
        v-else
        class="mt-3 flex items-center justify-center gap-2 rounded-lg py-2.5 text-sm font-medium"
        :class="buttonEnabled ? 'bg-brand text-white active:opacity-80' : 'bg-surface-muted text-fg-muted'"
        @tap="draw"
      >
        <text v-if="loading" class="i-lucide-loader-circle w-4 h-4 animate-spin"></text>
        <text v-else-if="campus" class="i-lucide-dices w-5 h-5"></text>
        {{ buttonLabel }}
      </view>
    </view>
  </view>
</template>

<script setup>
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import Taro from '@tarojs/taro'
import { mealAPI } from '../../../api'
import MealTip from '../../../components/MealTip.vue'
import { useAuthStore } from '../../../stores/auth'

const authStore = useAuthStore()
const campuses = ['三江东园', '三江西园', '红旗校区', '南昌校区']
const periodTitles = { 午餐: '中午吃什么', 晚餐: '晚上吃什么', 夜宵: '来点夜宵' }
const campus = ref('')
const status = ref(null)
const meal = computed(() => status.value?.id ? status.value : null)
const period = ref('午餐')
const loading = ref('')
const errorText = ref('')
let refreshTimer
let requestVersion = 0
let visible = true
let nextRefreshAt = 0

const buttonEnabled = computed(() => !loading.value && (!status.value || !!campus.value))

const buttonLabel = computed(() => {
  if (!authStore.isLoggedIn) return '登录后推荐'
  if (loading.value) return loading.value
  if (!status.value) return '重新加载'
  if (!campus.value) return '先选一个校区'
  return '随机推荐 · 每餐一次'
})

function getBeijingNow() {
  return new Date(Date.now() + 8 * 3600000)
}

function resolvePeriod(beijing) {
  const hour = beijing.getUTCHours()
  return hour < 6 || hour >= 21 ? '夜宵' : hour < 16 ? '午餐' : '晚餐'
}

function getNextPeriodDelay(beijing) {
  const hour = beijing.getUTCHours()
  const nextHour = [6, 16, 21, 30].find(start => start > hour)
  const nextPeriod = new Date(beijing)
  nextPeriod.setUTCHours(nextHour, 0, 0, 0)
  return Math.max(100, nextPeriod.getTime() - beijing.getTime())
}

function scheduleRefresh(delay) {
  clearTimeout(refreshTimer)
  nextRefreshAt = Date.now() + delay
  if (!visible) return
  refreshTimer = setTimeout(() => {
    nextRefreshAt = 0
    refreshPeriod()
  }, delay)
}

function restoreCampus(userId, previousUserId) {
  // 游客在首页先选校区，再跳转登录时沿用本次选择。
  if (userId && !previousUserId && campus.value) {
    saveCampus()
    return
  }
  campus.value = ''
  if (!userId) return
  try {
    const saved = Taro.getStorageSync(`mealCampus:${userId}`)
    if (campuses.includes(saved)) campus.value = saved
  } catch (error) {
    console.warn('读取校区失败', error)
  }
}

function saveCampus() {
  if (!authStore.userId) return
  try {
    Taro.setStorageSync(`mealCampus:${authStore.userId}`, campus.value)
  } catch (error) {
    console.warn('保存校区失败', error)
  }
}

function chooseCampus(item) {
  if (meal.value || loading.value || campus.value === item) return
  campus.value = item
  errorText.value = ''
  saveCampus()
}

function openHistory() {
  Taro.navigateTo({ url: '/pages/meal-history/index' })
}

function draw() {
  if (!authStore.isLoggedIn) {
    Taro.navigateTo({ url: '/pages/login/index' })
    return
  }
  if (!buttonEnabled.value || meal.value) return
  requestStatus(!!status.value)
}

function refreshPeriod() {
  if (!visible) return
  clearTimeout(refreshTimer)
  const beijing = getBeijingNow()
  const currentPeriod = resolvePeriod(beijing)
  if (currentPeriod !== period.value) {
    period.value = currentPeriod
    requestVersion++
    loading.value = ''
    status.value = null
    errorText.value = ''
  }
  if (loading.value) return
  if (authStore.isLoggedIn) requestStatus(false)
  else scheduleRefresh(getNextPeriodDelay(beijing))
}

async function requestStatus(isDraw) {
  const version = ++requestVersion
  clearTimeout(refreshTimer)
  nextRefreshAt = 0
  loading.value = isDraw ? '正在推荐…' : '加载中…'
  errorText.value = ''
  try {
    const result = isDraw ? await mealAPI.draw(campus.value) : await mealAPI.current()
    if (version !== requestVersion) return
    status.value = result
    period.value = result.period
    const refreshAfterMs = Number(result.refresh_after_ms)
    scheduleRefresh(Number.isFinite(refreshAfterMs) && refreshAfterMs > 0
      ? Math.max(100, refreshAfterMs)
      : getNextPeriodDelay(getBeijingNow()))
  } catch (error) {
    if (version !== requestVersion) return
    if (isDraw && error.businessStatusCode === 10004) {
      errorText.value = period.value === '夜宵'
        ? '这个校区暂时没有合适的夜宵'
        : '这个校区暂时没有可推荐的菜品或店铺'
    } else {
      status.value = null
      errorText.value = '暂时无法获取本餐结果，请重试'
    }
    scheduleRefresh(60000)
  } finally {
    if (version === requestVersion) loading.value = ''
  }
}

watch(() => authStore.userId, (userId, previousUserId) => {
  requestVersion++
  loading.value = ''
  status.value = null
  errorText.value = ''
  clearTimeout(refreshTimer)
  nextRefreshAt = 0
  restoreCampus(userId, previousUserId)
  refreshPeriod()
}, { immediate: true })

Taro.useDidShow(() => {
  visible = true
  const beijing = getBeijingNow()
  const currentPeriod = resolvePeriod(beijing)
  if (currentPeriod !== period.value || !authStore.isLoggedIn) {
    refreshPeriod()
    return
  }
  const remainingDelay = nextRefreshAt - Date.now()
  if (remainingDelay <= 0) refreshPeriod()
  else scheduleRefresh(remainingDelay)
})

Taro.useDidHide(() => {
  visible = false
  clearTimeout(refreshTimer)
})

onBeforeUnmount(() => {
  requestVersion++
  clearTimeout(refreshTimer)
})
</script>

<style>
.meal-reveal {
  animation: meal-reveal 260ms ease-out;
}
@keyframes meal-reveal {
  from { opacity: 0; transform: translateY(8px); }
  to { opacity: 1; transform: translateY(0); }
}
</style>
