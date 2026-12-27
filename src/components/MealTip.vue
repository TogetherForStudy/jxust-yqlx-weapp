<template>
  <view v-if="tip" class="mt-2.5 flex items-start gap-2 text-sm leading-relaxed">
    <text class="shrink-0 font-medium text-brand">同学建议</text>
    <text class="min-w-0 flex-1 whitespace-pre-line break-all text-fg-muted">{{ tip }}</text>
  </view>
</template>

<script setup>
defineProps({
  tip: { type: String, default: '' }
})
</script>
