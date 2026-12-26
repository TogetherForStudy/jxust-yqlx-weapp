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

    <view class="bg-surface rounded-xl shadow-sm p-3.5 overflow-hidden">
      <!-- 状态 1：已揭晓本餐结果 -->
      <template v-if="meal">
        <view
          :key="`${meal.id}-${justRevealed ? 'reveal' : 'static'}`"
          class="relative"
          :class="justRevealed ? 'meal-pop' : 'meal-reveal'"
        >
          <!-- 刚刚揭晓时的惊喜彩带微粒子 -->
          <view v-if="justRevealed" class="meal-confetti-wrap" aria-hidden="true">
            <view class="meal-confetti meal-confetti-1"></view>
            <view class="meal-confetti meal-confetti-2"></view>
            <view class="meal-confetti meal-confetti-3"></view>
            <view class="meal-confetti meal-confetti-4"></view>
            <view class="meal-confetti meal-confetti-5"></view>
            <view class="meal-confetti meal-confetti-6"></view>
            <view class="meal-confetti meal-confetti-7"></view>
            <view class="meal-confetti meal-confetti-8"></view>
          </view>

          <view class="bg-warning-soft rounded-xl p-3 flex items-center gap-3">
            <view
              class="bg-surface w-12 h-12 shrink-0 rounded-2xl shadow-xs flex items-center justify-center"
              :class="{ 'meal-badge-bounce': justRevealed }"
            >
              <text class="i-lucide-utensils-crossed text-warning w-6 h-6"></text>
            </view>
            <view class="min-w-0 flex-1 flex flex-col gap-1">
              <text class="block text-lg font-semibold text-fg leading-snug break-all">{{ meal.name }}</text>
              <view class="flex items-center gap-1 text-xs text-fg-muted">
                <text class="i-lucide-map-pin shrink-0 w-3.5 h-3.5 text-warning"></text>
                <text class="truncate">{{ meal.campus }}{{ meal.location ? ' · ' + meal.location : '' }}</text>
              </view>
            </view>
          </view>
        </view>

        <MealTip :meal-id="meal.id" />

        <view
          class="mt-3 flex items-center justify-center gap-1.5 py-2 bg-surface-muted rounded-lg text-xs text-fg-muted"
        >
          <text class="i-lucide-clock w-3.5 h-3.5"></text>
          <text>{{ period }}已推荐 · 下一餐再来</text>
        </view>
      </template>

      <!-- 状态 2：正在摇奖滚动中 -->
      <template v-else-if="isRolling">
        <view class="bg-warning-soft rounded-xl px-4 py-4 flex flex-col items-center justify-center gap-2.5">
          <view class="flex items-center gap-1.5 text-xs text-warning font-medium">
            <text class="i-lucide-dices w-4 h-4 meal-dice-spin"></text>
            <text>正在挑选{{ period }}...</text>
          </view>
          <view class="h-9 flex items-center justify-center overflow-hidden w-full">
            <text
              :key="rollStep"
              class="meal-slot-tick text-lg font-bold text-fg text-center truncate px-2"
            >
              {{ rollingDish }}
            </text>
          </view>
          <view class="flex items-center gap-1.5">
            <view class="w-1.5 h-1.5 rounded-full bg-warning meal-dot-1"></view>
            <view class="w-1.5 h-1.5 rounded-full bg-warning meal-dot-2"></view>
            <view class="w-1.5 h-1.5 rounded-full bg-warning meal-dot-3"></view>
          </view>
        </view>

        <view class="mt-3 h-10 rounded-xl bg-surface-muted text-fg-muted text-sm font-medium flex items-center justify-center gap-2">
          <text class="i-lucide-loader-circle w-4 h-4 animate-spin"></text>
          <text class="leading-none">推荐中...</text>
        </view>
      </template>

      <!-- 状态 3：本地尚未选定常驻校区 -> 先引导选择校区 -->
      <template v-else-if="!campus">
        <view class="flex flex-col gap-3">
          <view class="flex items-center gap-2.5">
            <view class="w-9 h-9 rounded-xl bg-warning-soft text-warning flex items-center justify-center shrink-0">
              <text class="i-lucide-map-pin w-4 h-4"></text>
            </view>
            <view class="min-w-0 flex-1 flex flex-col gap-0.5">
              <text class="text-sm font-semibold text-fg">选择所在校区</text>
              <text class="text-xs text-fg-subtle">选择后自动记住，随时可切换</text>
            </view>
          </view>

          <view class="grid grid-cols-2 gap-2">
            <view
              v-for="item in campuses"
              :key="item"
              class="h-10 rounded-xl bg-surface-muted text-fg text-sm font-medium flex items-center justify-center active:bg-brand-soft active:text-brand transition-colors"
              @tap="chooseCampus(item)"
            >
              <text class="leading-none">{{ item }}</text>
            </view>
          </view>
        </view>
      </template>

      <!-- 状态 4：已选定校区，准备推荐 -->
      <template v-else>
        <!-- 顶部当前校区与切换入口 -->
        <view class="flex items-center justify-between gap-2 mb-2.5">
          <view
            class="h-7 px-2.5 rounded-full bg-surface-muted text-fg text-xs font-medium inline-flex items-center gap-1 active:opacity-75"
            @tap="showCampusPicker = !showCampusPicker"
          >
            <text class="i-lucide-map-pin w-3 h-3 text-brand shrink-0"></text>
            <text class="leading-none">{{ campus }}</text>
            <text
              :class="[
                showCampusPicker ? 'i-lucide-chevron-up' : 'i-lucide-chevron-down',
                'w-3 h-3 text-fg-subtle shrink-0'
              ]"
            ></text>
          </view>
          <text class="text-xs text-fg-subtle">每餐一次</text>
        </view>

        <!-- 展开的校区快速切换条 -->
        <view v-if="showCampusPicker" class="grid grid-cols-4 gap-1.5 mb-2.5">
          <view
            v-for="item in campuses"
            :key="item"
            class="text-center rounded-lg text-xs py-2 transition-colors active:opacity-80"
            :class="campus === item ? 'bg-brand-soft text-brand font-semibold' : 'bg-surface-muted text-fg-muted'"
            @tap="chooseCampus(item)"
          >
            {{ item }}
          </view>
        </view>

        <!-- 推荐展示窗 -->
        <view
          class="bg-warning-soft rounded-xl px-4 py-3.5 flex items-center gap-3 active:opacity-90"
          @tap="draw"
        >
          <view class="w-11 h-11 rounded-2xl bg-surface text-warning shadow-xs flex items-center justify-center shrink-0 meal-float">
            <text class="i-lucide-utensils-crossed w-5 h-5"></text>
          </view>
          <view class="flex-1 min-w-0 flex flex-col gap-0.5">
            <text class="text-sm font-semibold text-fg">{{ readyTitle }}</text>
            <text class="text-xs text-fg-muted">{{ readySubtitle }}</text>
          </view>
        </view>

        <view v-if="errorText" class="mt-2.5 text-xs text-center text-danger">
          {{ errorText }}
        </view>

        <!-- 开盲盒主按钮 -->
        <view
          class="mt-3 h-10 rounded-xl flex items-center justify-center gap-2 text-sm font-medium transition-opacity"
          :class="buttonEnabled ? 'bg-brand text-white active:opacity-85' : 'bg-surface-muted text-fg-muted'"
          @tap="draw"
        >
          <text v-if="loading" class="i-lucide-loader-circle w-4 h-4 animate-spin"></text>
          <text v-else class="i-lucide-dices w-4 h-4"></text>
          <text class="leading-none">{{ buttonLabel }}</text>
        </view>
      </template>
    </view>
  </view>
</template>

<script setup>
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import Taro from '@tarojs/taro'
import { mealAPI } from '../../../api'
import { getHomeSection } from '../../../api/home'
import MealTip from '../../../components/MealTip.vue'
import { useAuthStore } from '../../../stores/auth'

const authStore = useAuthStore()
const campuses = ['三江东园', '三江西园', '红旗校区', '南昌校区']
const periodTitles = { 午餐: '中午吃什么', 晚餐: '晚上吃什么', 夜宵: '来点夜宵' }

const DAY_DISHES = [
  '黄焖鸡米饭',
  '瓦罐汤配拌粉',
  '脆皮鸡拌饭',
  '麻辣香锅',
  '隆江猪脚饭',
  '招牌牛肉面',
  '石锅烤肉拌饭',
  '酸菜鱼米饭',
  '江西炒粉',
  '螺蛳粉',
  '铁板煎饺',
  '轻食鸡胸沙拉',
]

const NIGHT_DISHES = [
  '炭火烧烤小串',
  '铁板蛋炒饭',
  '加辣螺蛳粉',
  '香酥炸鸡汉堡',
  '卤味拼盘',
  '鲜虾砂锅粥',
  '烤冷面加肠',
  '手抓饼加培根',
  '关东煮热汤',
  '炒花甲配冰饮',
]

const campus = ref('')
const showCampusPicker = ref(false)
const status = ref(null)
const meal = computed(() => (status.value?.id ? status.value : null))
const period = ref('午餐')
const loading = ref('')
const errorText = ref('')

// 摇奖与揭晓动画状态
const isRolling = ref(false)
const rollingDish = ref(DAY_DISHES[0])
const rollStep = ref(0)
const justRevealed = ref(false)

let refreshTimer
let rollTimer
let revealBadgeTimer
let requestVersion = 0
let visible = true
let nextRefreshAt = 0

const buttonEnabled = computed(() => !loading.value && !isRolling.value)

const buttonLabel = computed(() => {
  if (!authStore.isLoggedIn) return '登录后推荐'
  if (loading.value) return loading.value
  if (!status.value) return '重新加载'
  return '随机推荐'
})

const readyTitle = computed(() => {
  if (period.value === '夜宵') return '今晚夜宵吃什么？'
  return `今天${period.value}吃什么？`
})

const readySubtitle = computed(() => {
  if (!authStore.isLoggedIn) return '登录后为你随机推荐'
  return `在${campus.value}随机推荐一家`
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

function stopRolling() {
  clearTimeout(rollTimer)
  rollTimer = null
  isRolling.value = false
}

function safeVibrate(type = 'light') {
  try {
    Taro.vibrateShort({ type })
  } catch {
    // 开发者工具或不支持震动类型的设备忽略即可
  }
}

function restoreCampus(userId, previousUserId) {
  // 游客在首页先选校区，再跳转登录时沿用本次选择。
  if (userId && !previousUserId && campus.value) {
    saveCampus()
    return
  }
  campus.value = ''
  showCampusPicker.value = false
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
  if (meal.value || loading.value || isRolling.value) return
  campus.value = item
  showCampusPicker.value = false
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
  if (!buttonEnabled.value || meal.value || !campus.value) return
  if (!status.value) {
    requestCurrent()
    return
  }
  startDrawWithSurprise()
}

function startDrawWithSurprise() {
  const version = ++requestVersion
  clearTimeout(refreshTimer)
  clearTimeout(revealBadgeTimer)
  nextRefreshAt = 0
  errorText.value = ''
  showCampusPicker.value = false
  justRevealed.value = false
  isRolling.value = true
  rollStep.value = 0

  const pool = period.value === '夜宵' ? NIGHT_DISHES : DAY_DISHES
  let poolIndex = Math.floor(Math.random() * pool.length)
  rollingDish.value = pool[poolIndex]
  safeVibrate('light')

  let drawResult = null
  let drawError = null
  let drawFinished = false

  mealAPI.draw(campus.value)
    .then((res) => {
      drawResult = res
      drawFinished = true
    })
    .catch((err) => {
      drawError = err
      drawFinished = true
    })

  // 由快到慢的阶梯滚动间隔，总计约 1.4 秒制造开盲盒惊喜感
  const stepDelays = [75, 80, 85, 95, 105, 120, 140, 165, 195, 230]
  let idx = 0

  const finishDraw = () => {
    if (version !== requestVersion) return
    stopRolling()

    if (drawError) {
      if (drawError.businessStatusCode === 10004) {
        errorText.value = period.value === '夜宵'
          ? '这个校区暂时没有合适的夜宵，可以换个校区看看'
          : '这个校区暂时没有可推荐的菜品或店铺'
      } else {
        status.value = null
        errorText.value = '暂时无法获取本餐结果，请重试'
      }
      scheduleRefresh(60000)
      return
    }

    status.value = drawResult
    if (drawResult?.period) period.value = drawResult.period
    justRevealed.value = true
    safeVibrate('medium')

    const refreshAfterMs = Number(drawResult?.refresh_after_ms)
    scheduleRefresh(
      Number.isFinite(refreshAfterMs) && refreshAfterMs > 0
        ? Math.max(100, refreshAfterMs)
        : getNextPeriodDelay(getBeijingNow())
    )

    revealBadgeTimer = setTimeout(() => {
      justRevealed.value = false
    }, 1800)
  }

  const tick = () => {
    if (version !== requestVersion) return
    poolIndex = (poolIndex + 1 + Math.floor(Math.random() * 2)) % pool.length
    rollingDish.value = pool[poolIndex]
    rollStep.value += 1

    if (idx >= stepDelays.length && drawFinished) {
      finishDraw()
      return
    }

    // 减速阶段给 2 次轻震动，增强轮盘减速质感
    if (idx === 7 || idx === 9) {
      safeVibrate('light')
    }

    const delay = idx < stepDelays.length ? stepDelays[idx] : 160
    idx += 1
    rollTimer = setTimeout(tick, delay)
  }

  rollTimer = setTimeout(tick, stepDelays[0])
}

function refreshPeriod() {
  if (!visible) return
  clearTimeout(refreshTimer)
  const beijing = getBeijingNow()
  const currentPeriod = resolvePeriod(beijing)
  if (currentPeriod !== period.value) {
    period.value = currentPeriod
    requestVersion++
    stopRolling()
    loading.value = ''
    status.value = null
    justRevealed.value = false
    errorText.value = ''
  }
  if (loading.value || isRolling.value) return
  if (authStore.isLoggedIn) requestCurrent()
  else scheduleRefresh(getNextPeriodDelay(beijing))
}

async function requestCurrent() {
  const version = ++requestVersion
  clearTimeout(refreshTimer)
  nextRefreshAt = 0
  loading.value = '加载中…'
  errorText.value = ''
  try {
    const result = await getHomeSection('meal')
    if (version !== requestVersion) return
    status.value = result
    period.value = result.period
    const refreshAfterMs = Number(result.refresh_after_ms)
    scheduleRefresh(
      Number.isFinite(refreshAfterMs) && refreshAfterMs > 0
        ? Math.max(100, refreshAfterMs)
        : getNextPeriodDelay(getBeijingNow())
    )
  } catch {
    if (version !== requestVersion) return
    status.value = null
    errorText.value = '暂时无法获取本餐状态，请重试'
    scheduleRefresh(60000)
  } finally {
    if (version === requestVersion) loading.value = ''
  }
}

watch(() => authStore.userId, (userId, previousUserId) => {
  requestVersion++
  stopRolling()
  clearTimeout(revealBadgeTimer)
  loading.value = ''
  status.value = null
  justRevealed.value = false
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
  if (isRolling.value) {
    requestVersion++
    stopRolling()
  }
})

onBeforeUnmount(() => {
  requestVersion++
  clearTimeout(refreshTimer)
  clearTimeout(revealBadgeTimer)
  stopRolling()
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

.meal-pop {
  animation: meal-pop 460ms cubic-bezier(0.22, 1.28, 0.36, 1);
}

@keyframes meal-pop {
  0% { opacity: 0; transform: scale(0.88) translateY(8px); }
  65% { opacity: 1; transform: scale(1.03) translateY(-2px); }
  100% { opacity: 1; transform: scale(1) translateY(0); }
}

.meal-badge-bounce {
  animation: meal-badge-bounce 520ms cubic-bezier(0.22, 1.35, 0.36, 1);
}

@keyframes meal-badge-bounce {
  0% { transform: scale(0.6) rotate(-18deg); }
  60% { transform: scale(1.12) rotate(8deg); }
  100% { transform: scale(1) rotate(0deg); }
}

.meal-float {
  animation: meal-float 2.4s ease-in-out infinite;
}

@keyframes meal-float {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-3px); }
}

.meal-dice-spin {
  animation: meal-dice-spin 600ms linear infinite;
}

@keyframes meal-dice-spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

.meal-slot-tick {
  animation: meal-slot-tick 110ms ease-out;
}

@keyframes meal-slot-tick {
  from { opacity: 0.35; transform: translateY(8px); }
  to { opacity: 1; transform: translateY(0); }
}

.meal-dot-1 { animation: meal-dot-pulse 900ms ease-in-out 0ms infinite; }
.meal-dot-2 { animation: meal-dot-pulse 900ms ease-in-out 180ms infinite; }
.meal-dot-3 { animation: meal-dot-pulse 900ms ease-in-out 360ms infinite; }

@keyframes meal-dot-pulse {
  0%, 100% { opacity: 0.3; transform: scale(0.8); }
  50% { opacity: 1; transform: scale(1.2); }
}

/* 揭晓彩带微粒子 */
.meal-confetti-wrap {
  position: absolute;
  left: 36px;
  top: 36px;
  width: 0;
  height: 0;
  pointer-events: none;
  z-index: 10;
}

.meal-confetti {
  position: absolute;
  width: 6px;
  height: 6px;
  border-radius: 9999px;
  opacity: 0;
}

.meal-confetti-1 { background: #f97316; animation: meal-burst-1 820ms ease-out forwards; }
.meal-confetti-2 { background: #2563eb; animation: meal-burst-2 860ms ease-out forwards; }
.meal-confetti-3 { background: #22c55e; animation: meal-burst-3 800ms ease-out forwards; }
.meal-confetti-4 { background: #eab308; animation: meal-burst-4 880ms ease-out forwards; }
.meal-confetti-5 { background: #ec4899; animation: meal-burst-5 840ms ease-out forwards; }
.meal-confetti-6 { background: #06b6d4; animation: meal-burst-6 820ms ease-out forwards; }
.meal-confetti-7 { background: #f59e0b; border-radius: 2px; animation: meal-burst-7 860ms ease-out forwards; }
.meal-confetti-8 { background: #ef4444; border-radius: 2px; animation: meal-burst-8 840ms ease-out forwards; }

@keyframes meal-burst-1 {
  0% { opacity: 1; transform: translate(0, 0) scale(0.6); }
  100% { opacity: 0; transform: translate(-28px, -32px) scale(1.1); }
}
@keyframes meal-burst-2 {
  0% { opacity: 1; transform: translate(0, 0) scale(0.6); }
  100% { opacity: 0; transform: translate(26px, -34px) scale(1); }
}
@keyframes meal-burst-3 {
  0% { opacity: 1; transform: translate(0, 0) scale(0.6); }
  100% { opacity: 0; transform: translate(42px, -12px) scale(1.1); }
}
@keyframes meal-burst-4 {
  0% { opacity: 1; transform: translate(0, 0) scale(0.6); }
  100% { opacity: 0; transform: translate(34px, 24px) scale(0.9); }
}
@keyframes meal-burst-5 {
  0% { opacity: 1; transform: translate(0, 0) scale(0.6); }
  100% { opacity: 0; transform: translate(-34px, 20px) scale(1); }
}
@keyframes meal-burst-6 {
  0% { opacity: 1; transform: translate(0, 0) scale(0.6); }
  100% { opacity: 0; transform: translate(-40px, -6px) scale(0.95); }
}
@keyframes meal-burst-7 {
  0% { opacity: 1; transform: translate(0, 0) rotate(0deg) scale(0.6); }
  100% { opacity: 0; transform: translate(6px, -40px) rotate(140deg) scale(1.1); }
}
@keyframes meal-burst-8 {
  0% { opacity: 1; transform: translate(0, 0) rotate(0deg) scale(0.6); }
  100% { opacity: 0; transform: translate(-10px, 34px) rotate(-120deg) scale(1); }
}
</style>
