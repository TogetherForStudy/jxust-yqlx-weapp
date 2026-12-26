<template>
  <AppModal v-if="visible" :closable="false">
    <view class="flex flex-col items-center px-6 pt-7 pb-6 text-center">
      <view class="w-14 h-14 rounded-2xl bg-brand-soft text-brand flex items-center justify-center mb-4">
        <text class="i-lucide-calendar-check-2 w-7 h-7"></text>
      </view>

      <text class="text-lg font-semibold text-fg block">新学期课表已就绪</text>
      <text v-if="newSemester" class="text-sm text-brand font-medium tabular-nums mt-1.5 block">
        {{ newSemester }}
      </text>
      <text class="text-xs text-fg-muted mt-1.5 mb-6 block">
        点击下方按钮切换到最新学期课表
      </text>

      <view
        @tap="handleConfirm"
        class="w-full h-10 rounded-xl bg-brand text-white text-sm font-medium flex items-center justify-center gap-1.5 active:opacity-85"
      >
        <text class="leading-none">切换至新学期</text>
        <text class="i-lucide-arrow-right w-4 h-4"></text>
      </view>
    </view>
  </AppModal>
</template>

<script setup>
import AppModal from '../../../components/AppModal.vue'

defineOptions({
  name: 'SemesterChangeModal'
})

defineProps({
  visible: {
    type: Boolean,
    default: false
  },
  newSemester: {
    type: String,
    default: ''
  }
})

const emit = defineEmits(['confirm', 'close'])

const handleConfirm = () => {
  emit('confirm')
}
</script>
