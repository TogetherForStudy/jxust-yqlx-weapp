<template>
  <view class="flex-1 flex flex-col items-center justify-center p-6 text-center min-h-[50vh]">
    <text class="i-lucide-calendar-off text-fg-subtle w-12 h-12 block mx-auto mb-3"></text>
    <text class="text-base font-semibold text-fg block mb-1">{{ title }}</text>
    <text class="text-xs text-fg-muted block leading-relaxed">{{ description }}</text>
  </view>
</template>

<script setup>
defineProps({
  title: {
    type: String,
    default: '课表未开放',
  },
  description: {
    type: String,
    default: '当前时间不在学期运行时间内',
  },
})
</script>
