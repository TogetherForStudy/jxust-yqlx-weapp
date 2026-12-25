<template>
  <view
    class="rounded-full shrink-0 box-border p-0.5"
    :class="sizeClass"
    :style="ringStyle"
    role="progressbar"
    :aria-valuenow="safePercent"
    aria-valuemin="0"
    aria-valuemax="100"
  >
    <view class="rounded-full bg-surface w-full h-full"></view>
  </view>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  percent: {
    type: Number,
    default: 0,
  },
  size: {
    type: String,
    default: 'md', // 'sm' | 'md'
  },
})

// 使用 Tailwind 标准尺寸与 p-0.5 box-border，避免任意 px 被 Taro 转为 rpx 后小于内圆导致遮盖
const sizeClass = computed(() =>
  props.size === 'sm' ? 'w-4 h-4' : 'w-4 h-4'
)

const safePercent = computed(() =>
  Math.max(0, Math.min(100, Number(props.percent) || 0))
)

const ringStyle = computed(() => {
  // 已有进度但比例很小时保底 8%，确保在 16px 小环上清晰可见起跑弧段
  const display = safePercent.value > 0 && safePercent.value < 8 ? 8 : safePercent.value
  return {
    background: `conic-gradient(var(--theme-brand) ${display}%, var(--theme-line) 0)`,
  }
})
</script>
