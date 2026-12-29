<template>
  <view class="px-3 divide-y divide-line">
    <view
      v-for="passage in passages"
      :key="passage.key"
      :id="anchorPrefix + passage.key"
      class="py-3"
    >
      <view class="flex items-center gap-2 mb-1">
        <text class="text-brand font-semibold">{{ passage.key }}</text>
        <text v-if="passage.usage" class="text-xs text-fg-muted">{{ passage.usage }}</text>
      </view>
      <text class="block text-sm text-fg leading-relaxed whitespace-pre-wrap break-words" :user-select="true">{{ passage.text }}</text>
    </view>
  </view>
</template>

<script setup>
defineProps({
  passages: { type: Array, required: true },
  anchorPrefix: { type: String, default: 'inline-passage-' },
})
</script>
