<template>
  <view
    v-if="isMounted"
    class="sem-backdrop fixed inset-0 z-50 flex items-center justify-center px-8"
    :class="{ 'sem-backdrop-leaving': isLeaving }"
    :catch-move="true"
  >
    <view
      class="sem-card relative w-full max-w-[540rpx] rounded-[32rpx] bg-surface text-fg shadow-xl overflow-hidden"
      :class="{ 'sem-card-leaving': isLeaving }"
      role="dialog"
      aria-label="进入新学期"
      @tap.stop
    >
      <view class="flex flex-col items-center px-6 pt-[58rpx] pb-[52rpx] text-center">
        <!-- 灵动纸飞机舞台 -->
        <view
          class="sem-sky-stage relative mb-[28rpx]"
          @tap="handlePlaneTap"
        >
          <!-- 入场虚线航迹（随纸飞机滑翔渐显） -->
          <view
            v-if="status === 'idle'"
            :key="`trail-${enterKey}`"
            class="sem-trail-clip"
            :class="{ 'sem-trail-enter': !hasStartedSwitch }"
            aria-hidden="true"
          >
            <view
              class="sem-trail-inner"
              :class="{ 'sem-trail-inner-enter': !hasStartedSwitch }"
            >
              <view class="sem-trail-svg"></view>
            </view>
          </view>

          <!-- 切换载入中：沿飞行轴疾掠的气流风线 -->
          <view v-if="status === 'loading'" class="sem-wind-layer" aria-hidden="true">
            <view class="sem-wind-line sem-wind-1"></view>
            <view class="sem-wind-line sem-wind-2"></view>
            <view class="sem-wind-line sem-wind-3"></view>
          </view>

          <!-- 纸飞机外层：承载滑翔入场 / 轻点跃动 / 巡航 / 起飞离场 -->
          <view
            :key="`flight-${enterKey}-${hopKey}`"
            class="sem-plane-flight"
            :class="flightClass"
          >
            <!-- 纸飞机内层：空闲时的轻盈微风悬停 -->
            <view
              class="sem-plane-bob"
              :class="{ 'sem-bob-idle': status === 'idle' }"
            >
              <view class="sem-plane-shape">
                <view class="sem-plane-layer sem-plane-fold"></view>
                <view class="sem-plane-layer sem-plane-keel"></view>
                <view class="sem-plane-layer sem-plane-wings"></view>
              </view>
            </view>
          </view>

          <!-- 底部柔和悬空投影（随飞机起伏同步呼吸） -->
          <view
            class="sem-plane-shadow"
            :class="{
              'sem-shadow-idle': status === 'idle',
              'sem-shadow-cruise': status === 'loading',
              'sem-shadow-gone': status === 'success'
            }"
            aria-hidden="true"
          ></view>
        </view>

        <!-- 标题 -->
        <text class="sem-fade-1 text-lg font-semibold text-fg block">
          进入新学期
        </text>

        <!-- 学期号灵动翻滚 -->
        <view v-if="newSemester" class="sem-fade-2 sem-slot-window mt-[10rpx]">
          <view
            v-if="showSemesterTransition"
            :key="`prev-${enterKey}`"
            class="sem-slot-prev text-sm font-medium text-fg-subtle tabular-nums"
          >
            <text class="leading-none">{{ previousSemester }}</text>
          </view>
          <view
            :key="`next-${enterKey}`"
            class="text-sm font-medium text-brand tabular-nums"
            :class="showSemesterTransition ? 'sem-slot-next' : 'sem-slot-single'"
          >
            <text class="leading-none">{{ newSemester }}</text>
          </view>
        </view>

        <!-- 异常重试提示 -->
        <text
          v-if="errorMessage && status === 'idle'"
          class="sem-error text-xs text-danger mt-[14rpx] block"
        >
          {{ errorMessage }}
        </text>

        <!-- 极简圆形图标按钮 -->
        <view
          class="sem-fade-3 sem-action-btn mt-[48rpx]"
          :class="{
            'sem-action-idle': status === 'idle',
            'sem-action-busy': status === 'loading',
            'sem-action-done': status === 'success'
          }"
          role="button"
          aria-label="切换至新学期"
          @tap="handleConfirm"
        >
          <text
            v-if="status === 'loading'"
            class="i-lucide-loader-circle w-5 h-5 animate-spin"
          ></text>
          <text
            v-else-if="status === 'success'"
            class="i-lucide-check w-5 h-5 sem-icon-in"
          ></text>
          <text
            v-else
            class="i-lucide-arrow-right w-5 h-5"
          ></text>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup>
import { computed, onBeforeUnmount, ref, watch } from 'vue'

defineOptions({
  name: 'SemesterChangeModal'
})

const props = defineProps({
  visible: {
    type: Boolean,
    default: false
  },
  newSemester: {
    type: String,
    default: ''
  },
  previousSemester: {
    type: String,
    default: ''
  },
  status: {
    type: String,
    default: 'idle'
  },
  errorMessage: {
    type: String,
    default: ''
  }
})

const emit = defineEmits(['confirm', 'close', 'exited'])

const isMounted = ref(false)
const isLeaving = ref(false)
const hasStartedSwitch = ref(false)
const enterKey = ref(0)
const hopKey = ref(0)

let leaveTimer = null

const clearTimers = () => {
  if (leaveTimer) {
    clearTimeout(leaveTimer)
    leaveTimer = null
  }
}

const showSemesterTransition = computed(() => {
  return Boolean(
    props.previousSemester &&
    props.newSemester &&
    props.previousSemester !== props.newSemester
  )
})

const flightClass = computed(() => {
  if (props.status === 'loading') return 'sem-flight-cruise'
  if (props.status === 'success') return 'sem-flight-takeoff'
  if (hopKey.value > 0) return 'sem-flight-hop'
  if (!hasStartedSwitch.value) return 'sem-flight-enter'
  return ''
})

watch(
  () => props.visible,
  (visible) => {
    clearTimers()
    if (visible) {
      isLeaving.value = false
      hasStartedSwitch.value = false
      hopKey.value = 0
      isMounted.value = true
      enterKey.value += 1
    } else if (isMounted.value) {
      isLeaving.value = true
      leaveTimer = setTimeout(() => {
        isMounted.value = false
        isLeaving.value = false
        emit('exited')
      }, 220)
    }
  },
  { immediate: true }
)

watch(
  () => props.status,
  (nextStatus, prevStatus) => {
    if (nextStatus === 'loading') {
      hasStartedSwitch.value = true
      hopKey.value = 0
    } else if (nextStatus === 'success' && prevStatus !== 'success') {
      hasStartedSwitch.value = true
      hopKey.value = 0
    }
  }
)

const handlePlaneTap = () => {
  if (props.status !== 'idle' || isLeaving.value) return
  hopKey.value += 1
}

const handleConfirm = () => {
  if (props.status !== 'idle' || isLeaving.value) return
  emit('confirm')
}

onBeforeUnmount(() => {
  clearTimers()
})
</script>

<style>
/* ====== 遮罩层 ====== */
.sem-backdrop {
  background-color: var(--theme-overlay);
  -webkit-backdrop-filter: blur(8rpx);
  backdrop-filter: blur(8rpx);
  animation: sem-fade-in 200ms ease-out both;
}

.sem-backdrop-leaving {
  animation: sem-fade-out 210ms ease-in forwards;
}

@keyframes sem-fade-in {
  from { opacity: 0; }
  to { opacity: 1; }
}

@keyframes sem-fade-out {
  from { opacity: 1; }
  to { opacity: 0; }
}

/* ====== 弹窗卡片 ====== */
.sem-card {
  border: 1PX solid var(--theme-line);
  animation: sem-card-in 320ms cubic-bezier(0.22, 1.08, 0.36, 1) both;
}

.sem-card-leaving {
  animation: sem-card-out 210ms cubic-bezier(0.4, 0, 1, 1) forwards;
}

@keyframes sem-card-in {
  from {
    opacity: 0;
    transform: translateY(22rpx) scale(0.95);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

@keyframes sem-card-out {
  from {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
  to {
    opacity: 0;
    transform: translateY(-10rpx) scale(0.97);
  }
}

/* ====== 纸飞机舞台 ====== */
.sem-sky-stage {
  width: 280rpx;
  height: 176rpx;
  display: flex;
  align-items: center;
  justify-content: center;
}

/* 曲线航迹（双层 GPU transform 裁切渐显，无 layout 抖动） */
.sem-trail-clip {
  position: absolute;
  left: 16rpx;
  bottom: 24rpx;
  width: 176rpx;
  height: 112rpx;
  overflow: hidden;
  pointer-events: none;
}

.sem-trail-enter {
  animation: sem-trail-clip-in 620ms cubic-bezier(0.22, 1, 0.36, 1) 80ms both;
}

.sem-trail-inner {
  width: 176rpx;
  height: 112rpx;
}

.sem-trail-inner-enter {
  animation: sem-trail-inner-in 620ms cubic-bezier(0.22, 1, 0.36, 1) 80ms both;
}

@keyframes sem-trail-clip-in {
  from { transform: translateX(-100%); }
  to { transform: translateX(0); }
}

@keyframes sem-trail-inner-in {
  from { transform: translateX(100%); }
  to { transform: translateX(0); }
}

.sem-trail-svg {
  width: 100%;
  height: 100%;
  background-color: var(--theme-brand);
  opacity: 0.28;
  -webkit-mask-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 132 84'%3E%3Cpath fill='none' stroke='black' stroke-width='2.6' stroke-linecap='round' stroke-dasharray='4 8' d='M8 74 C 34 78, 48 54, 72 48 C 90 43, 102 44, 118 28'/%3E%3C/svg%3E");
  mask-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 132 84'%3E%3Cpath fill='none' stroke='black' stroke-width='2.6' stroke-linecap='round' stroke-dasharray='4 8' d='M8 74 C 34 78, 48 54, 72 48 C 90 43, 102 44, 118 28'/%3E%3C/svg%3E");
  -webkit-mask-repeat: no-repeat;
  mask-repeat: no-repeat;
  -webkit-mask-size: 100% 100%;
  mask-size: 100% 100%;
}

/* 切换中沿飞行轴疾掠的气流风线 */
.sem-wind-layer {
  position: absolute;
  inset: 0;
  transform: rotate(-28deg);
  pointer-events: none;
}

.sem-wind-line {
  position: absolute;
  height: 4rpx;
  border-radius: 9999rpx;
  background-color: var(--theme-brand);
  opacity: 0;
}

.sem-wind-1 {
  width: 52rpx;
  top: 48rpx;
  left: 166rpx;
  animation: sem-wind-zip 560ms linear 0ms infinite;
}

.sem-wind-2 {
  width: 38rpx;
  top: 88rpx;
  left: 186rpx;
  animation: sem-wind-zip 560ms linear 190ms infinite;
}

.sem-wind-3 {
  width: 44rpx;
  top: 122rpx;
  left: 158rpx;
  animation: sem-wind-zip 560ms linear 370ms infinite;
}

@keyframes sem-wind-zip {
  0% {
    opacity: 0;
    transform: translateX(46rpx);
  }
  25% {
    opacity: 0.34;
  }
  75% {
    opacity: 0.24;
  }
  100% {
    opacity: 0;
    transform: translateX(-164rpx);
  }
}

/* 纸飞机飞行容器 */
.sem-plane-flight {
  position: relative;
  z-index: 3;
  width: 124rpx;
  height: 124rpx;
  margin-left: 18rpx;
  margin-bottom: 12rpx;
}

.sem-flight-enter {
  animation: sem-plane-glide-in 760ms cubic-bezier(0.22, 1.04, 0.36, 1) 40ms both;
}

@keyframes sem-plane-glide-in {
  0% {
    opacity: 0;
    transform: translate(-112rpx, 64rpx) rotate(22deg) scale(0.62);
  }
  42% {
    opacity: 1;
    transform: translate(-18rpx, 6rpx) rotate(4deg) scale(0.96);
  }
  72% {
    opacity: 1;
    transform: translate(10rpx, -10rpx) rotate(-7deg) scale(1.04);
  }
  100% {
    opacity: 1;
    transform: translate(0, 0) rotate(0deg) scale(1);
  }
}

.sem-flight-hop {
  animation: sem-plane-hop 540ms cubic-bezier(0.22, 1.15, 0.36, 1) both;
}

@keyframes sem-plane-hop {
  0% { transform: translate(0, 0) rotate(0deg); }
  35% { transform: translate(14rpx, -18rpx) rotate(-13deg) scale(1.05); }
  72% { transform: translate(-4rpx, 4rpx) rotate(3deg) scale(0.98); }
  100% { transform: translate(0, 0) rotate(0deg) scale(1); }
}

.sem-flight-cruise {
  animation: sem-plane-cruise 680ms ease-in-out infinite;
}

@keyframes sem-plane-cruise {
  0%, 100% { transform: translate(-4rpx, 2rpx) rotate(-5deg); }
  50% { transform: translate(6rpx, -6rpx) rotate(-9deg); }
}

.sem-flight-takeoff {
  animation: sem-plane-takeoff 440ms cubic-bezier(0.32, 0, 0.2, 1) forwards;
}

@keyframes sem-plane-takeoff {
  0% {
    opacity: 1;
    transform: translate(0, 0) rotate(-6deg) scale(1);
  }
  26% {
    /* 起飞前轻压蓄力 */
    opacity: 1;
    transform: translate(-10rpx, 8rpx) rotate(4deg) scale(0.96);
  }
  100% {
    /* 利落爬升飞离 */
    opacity: 0;
    transform: translate(144rpx, -96rpx) rotate(-18deg) scale(0.68);
  }
}

/* 空闲时的轻盈微风悬停 */
.sem-plane-bob {
  width: 100%;
  height: 100%;
}

.sem-bob-idle {
  animation: sem-plane-float 3.2s ease-in-out 760ms infinite;
}

@keyframes sem-plane-float {
  0%, 100% {
    transform: translate(0, 0) rotate(0deg);
  }
  33% {
    transform: translate(3rpx, -7rpx) rotate(-3deg);
  }
  66% {
    transform: translate(-2rpx, 3rpx) rotate(2deg);
  }
}

/* 三层几何折纸飞机（纯主题品牌色，自动适配浅/深色） */
.sem-plane-shape {
  position: relative;
  width: 100%;
  height: 100%;
}

.sem-plane-layer {
  position: absolute;
  inset: 0;
  background-color: var(--theme-brand);
  -webkit-mask-repeat: no-repeat;
  mask-repeat: no-repeat;
  -webkit-mask-size: 100% 100%;
  mask-size: 100% 100%;
}

/* 机翼主面（完整实色） */
.sem-plane-wings {
  opacity: 1;
  -webkit-mask-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Cpath fill='black' d='M56.8 11.4c1.6-.5 3.1 1 2.4 2.5L43.6 50.8c-.7 1.5-2.6 1.8-3.7.6L31 41.2 55 15.8 23.6 34.8 7.8 28.4c-1.6-.6-1.5-2.9.2-3.4z'/%3E%3C/svg%3E");
  mask-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Cpath fill='black' d='M56.8 11.4c1.6-.5 3.1 1 2.4 2.5L43.6 50.8c-.7 1.5-2.6 1.8-3.7.6L31 41.2 55 15.8 23.6 34.8 7.8 28.4c-1.6-.6-1.5-2.9.2-3.4z'/%3E%3C/svg%3E");
}

/* 中央折痕机身（浅透折面） */
.sem-plane-fold {
  opacity: 0.36;
  -webkit-mask-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Cpath fill='black' d='M56.4 13L23.4 34.6l2.4 14.2L31.6 41z'/%3E%3C/svg%3E");
  mask-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Cpath fill='black' d='M56.4 13L23.4 34.6l2.4 14.2L31.6 41z'/%3E%3C/svg%3E");
}

/* 腹底折翼阴影（立体层次） */
.sem-plane-keel {
  opacity: 0.68;
  -webkit-mask-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Cpath fill='black' d='M25.8 48.6c.3 1.3 1.9 1.7 2.8.7L36.6 45l-5.4-4.2z'/%3E%3C/svg%3E");
  mask-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Cpath fill='black' d='M25.8 48.6c.3 1.3 1.9 1.7 2.8.7L36.6 45l-5.4-4.2z'/%3E%3C/svg%3E");
}

/* 悬空地面柔和投影 */
.sem-plane-shadow {
  position: absolute;
  bottom: 12rpx;
  left: 50%;
  width: 68rpx;
  height: 12rpx;
  margin-left: -26rpx;
  border-radius: 9999rpx;
  background-color: rgba(15, 23, 42, 0.08);
  transition: opacity 280ms ease, transform 280ms ease;
  pointer-events: none;
}

.dark .sem-plane-shadow {
  background-color: rgba(0, 0, 0, 0.35);
}

.sem-shadow-idle {
  animation:
    sem-shadow-in 680ms ease-out 120ms both,
    sem-shadow-breathe 3.2s ease-in-out 760ms infinite;
}

.sem-shadow-cruise {
  animation: sem-shadow-cruise 680ms ease-in-out infinite;
}

.sem-shadow-gone {
  opacity: 0;
  transform: translateX(36rpx) scale(0.45);
}

@keyframes sem-shadow-in {
  from { opacity: 0; transform: translateX(-44rpx) scale(0.5); }
  to { opacity: 1; transform: translateX(0) scale(1); }
}

@keyframes sem-shadow-breathe {
  0%, 100% { transform: scale(1); opacity: 1; }
  33% { transform: scale(0.84); opacity: 0.62; }
  66% { transform: scale(1.06); opacity: 1; }
}

@keyframes sem-shadow-cruise {
  0%, 100% { transform: scale(0.92); opacity: 0.8; }
  50% { transform: scale(0.78); opacity: 0.55; }
}

/* ====== 克制的层次入场 ====== */
.sem-fade-1 { animation: sem-up-in 300ms cubic-bezier(0.22, 1, 0.36, 1) 120ms both; }
.sem-fade-2 { animation: sem-up-in 300ms cubic-bezier(0.22, 1, 0.36, 1) 170ms both; }
.sem-fade-3 { animation: sem-up-in 320ms cubic-bezier(0.22, 1.12, 0.36, 1) 230ms both; }

@keyframes sem-up-in {
  from {
    opacity: 0;
    transform: translateY(10rpx);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

/* ====== 学期号轻弹翻滚 ====== */
.sem-slot-window {
  position: relative;
  height: 40rpx;
  overflow: hidden;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.sem-slot-prev {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  white-space: nowrap;
  animation: sem-slot-out 360ms cubic-bezier(0.4, 0, 0.2, 1) 360ms forwards;
}

.sem-slot-next {
  display: inline-block;
  white-space: nowrap;
  animation: sem-slot-in 420ms cubic-bezier(0.22, 1.18, 0.36, 1) 400ms both;
}

.sem-slot-single {
  display: inline-block;
  white-space: nowrap;
}

@keyframes sem-slot-out {
  from {
    opacity: 0.8;
    transform: translateY(0);
  }
  to {
    opacity: 0;
    transform: translateY(-108%);
  }
}

@keyframes sem-slot-in {
  0% {
    opacity: 0;
    transform: translateY(108%);
  }
  70% {
    opacity: 1;
    transform: translateY(-8%);
  }
  100% {
    opacity: 1;
    transform: translateY(0);
  }
}

/* ====== 错误轻提示 ====== */
.sem-error {
  animation: sem-fade-in 200ms ease-out both;
}

/* ====== 极简圆形主按钮 ====== */
.sem-action-btn {
  width: 92rpx;
  height: 92rpx;
  border-radius: 9999rpx;
  background-color: var(--theme-brand);
  color: #ffffff;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: transform 140ms ease, opacity 180ms ease;
}

.sem-action-idle:active {
  transform: scale(0.93);
  opacity: 0.86;
}

.sem-action-busy {
  opacity: 0.82;
}

.sem-action-done {
  opacity: 0.96;
}

.sem-icon-in {
  animation: sem-icon-in 280ms cubic-bezier(0.22, 1.28, 0.36, 1) both;
}

@keyframes sem-icon-in {
  from {
    opacity: 0;
    transform: scale(0.68);
  }
  to {
    opacity: 1;
    transform: scale(1);
  }
}

/* ====== 减少动态效果 ====== */
@media (prefers-reduced-motion: reduce) {
  .sem-backdrop,
  .sem-backdrop-leaving,
  .sem-card,
  .sem-card-leaving,
  .sem-trail-enter,
  .sem-trail-inner-enter,
  .sem-wind-line,
  .sem-flight-enter,
  .sem-flight-hop,
  .sem-flight-cruise,
  .sem-flight-takeoff,
  .sem-bob-idle,
  .sem-shadow-idle,
  .sem-shadow-cruise,
  .sem-fade-1,
  .sem-fade-2,
  .sem-fade-3,
  .sem-slot-prev,
  .sem-slot-next,
  .sem-icon-in {
    animation: none !important;
  }

  .sem-wind-layer,
  .sem-slot-prev {
    display: none;
  }
}
</style>
