<template>
  <view
    class="app-modal fixed inset-0 z-50 flex justify-center bg-overlay"
    :class="sheet ? 'items-end' : 'items-center px-4'"
    :catch-move="true"
    @tap="closable && $emit('close')"
  >
    <view
      class="app-modal-panel flex flex-col bg-surface text-fg shadow-2xl overflow-hidden max-h-[90vh]"
      :class="[sheet ? 'app-modal-sheet rounded-t-2xl' : 'rounded-2xl', compact ? '' : 'w-full max-w-md']"
      role="dialog"
      :aria-label="title"
      @tap.stop
    >
      <view v-if="title" class="flex items-center gap-2 px-4 py-1.5 min-h-13 shrink-0 border-b border-line">
        <text v-if="icon" class="w-5 h-5 text-brand shrink-0" :class="icon"></text>
        <view class="flex-1 min-w-0 py-1">
          <text class="block text-base font-semibold leading-snug break-all">{{ title }}</text>
          <text v-if="subtitle" class="block text-xs text-fg-muted mt-1">{{ subtitle }}</text>
        </view>
        <slot name="actions" />
        <view
          v-if="closable"
          class="w-10 h-10 -mr-2 flex items-center justify-center shrink-0 rounded-full active:bg-surface-muted"
          role="button"
          aria-label="关闭"
          @tap="$emit('close')"
        >
          <text class="i-lucide-x w-5 h-5 text-fg-muted"></text>
        </view>
      </view>
      <slot />
      <view v-if="$slots.footer" class="flex items-center justify-between gap-3 px-4 py-3 shrink-0 border-t border-line">
        <slot name="footer" />
      </view>
    </view>
  </view>
</template>

<script setup>
defineProps({
  title: { type: String, default: '' },
  subtitle: { type: String, default: '' },
  icon: { type: String, default: '' },
  closable: { type: Boolean, default: true },
  sheet: Boolean,
  compact: Boolean
})

defineEmits(['close'])
</script>
