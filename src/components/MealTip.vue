<template>
  <view v-if="tip" class="mt-2.5 flex items-start gap-2 text-sm leading-relaxed">
    <text class="shrink-0 font-medium text-brand">同学建议</text>
    <text class="min-w-0 flex-1 whitespace-pre-line break-all text-fg-muted">{{ tip }}</text>
  </view>
</template>

<script>
import { computed, shallowRef } from 'vue'
import { configAPI } from '../api/config'

// 首页和全部历史记录共用一份配置，键为推荐 ID，值为同学建议。
const tips = shallowRef(null)
let loading = false

async function loadTips() {
  if (tips.value || loading) return
  loading = true
  try {
    const { value } = await configAPI.getConfig('mealTips', { silent: true })
    const data = typeof value === 'string' ? JSON.parse(value) : value
    if (data && typeof data === 'object' && !Array.isArray(data)) tips.value = data
  } catch (error) {
    console.warn('读取同学建议失败', error)
  } finally {
    loading = false
  }
}

export default {
  props: {
    mealId: { type: Number, required: true }
  },
  setup(props) {
    loadTips()
    const tip = computed(() => {
      const value = tips.value?.[props.mealId]
      return typeof value === 'string' ? value.trim() : ''
    })
    return { tip }
  }
}
</script>
