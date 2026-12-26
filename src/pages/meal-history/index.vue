<!-- eslint-disable vue/multi-word-component-names -->
<template>
  <page-meta
    :page-style="themeStore.pageStyle"
    :background-color="themeStore.nativeTheme.pageBg"
    :background-text-style="themeStore.nativeTheme.backgroundTextStyle"
  />
  <view class="min-h-screen bg-page text-fg" :class="themeStore.rootClass">
    <view
      class="px-4 pt-4"
      :style="{ paddingBottom: 'calc(16px + env(safe-area-inset-bottom))' }"
    >
      <button
        class="meal-contact-btn mb-3 px-4 py-3 bg-surface rounded-xl shadow-sm text-sm text-fg-muted"
        hover-class="meal-contact-btn-hover"
        open-type="contact"
        aria-label="推荐菜品、店铺或纠错"
      >
        <view class="flex items-center gap-2">
          <text class="i-lucide-headset w-4 h-4 shrink-0"></text>
          <text>推荐菜品、店铺或纠错</text>
        </view>
        <text class="i-lucide-chevron-right w-4 h-4 text-fg-subtle shrink-0"></text>
      </button>

      <view v-if="records.length" class="mb-3 text-xs text-fg-muted">每次推荐只计一票，再点一次可撤回。</view>

      <view v-for="item in records" :key="item.id" class="mb-3 p-4 bg-surface rounded-xl shadow-sm">
        <view class="flex items-center justify-between text-xs text-fg-muted mb-2">
          <text>{{ item.campus }}</text>
          <text class="tabular-nums">{{ item.time }}</text>
        </view>
        <text class="block text-lg font-semibold break-all">{{ item.name }}</text>
        <view v-if="item.location" class="flex items-center gap-1 text-sm text-fg-muted mt-1">
          <text class="i-lucide-map-pin w-3.5 h-3.5 shrink-0"></text>
          <text class="break-all">{{ item.location }}</text>
        </view>
        <MealTip :meal-id="item.meal_id" />
        <view class="flex gap-2 mt-3 text-sm" :class="saving[item.meal_id] ? 'opacity-50' : ''">
          <view
            class="flex flex-1 justify-center items-center gap-2 py-2 rounded-lg active:opacity-75"
            :class="item.rating === 1 ? 'bg-success-soft text-success font-semibold' : 'bg-surface-muted text-fg-muted'"
            @tap="rate(item, 1)"
          >
            <text class="i-lucide-thumbs-up w-4 h-4"></text>
            <text>好吃</text>
          </view>
          <view
            class="flex flex-1 justify-center items-center gap-2 py-2 rounded-lg active:opacity-75"
            :class="item.rating === -1 ? 'bg-danger-soft text-danger font-semibold' : 'bg-surface-muted text-fg-muted'"
            @tap="rate(item, -1)"
          >
            <text class="i-lucide-thumbs-down w-4 h-4"></text>
            <text>不好吃</text>
          </view>
        </view>
      </view>

      <view v-if="loading" class="py-6 text-center text-sm text-fg-muted">加载中…</view>
      <view v-else-if="failed" class="py-6 text-center text-sm text-brand active:opacity-70" @tap="loadMore">加载失败，点此重试</view>
      <view v-else-if="!records.length" class="flex flex-col items-center py-16 gap-3">
        <text class="i-lucide-soup w-10 h-10 text-warning"></text>
        <text class="text-fg-muted text-sm">还没有推荐记录，去首页试试吧</text>
        <view class="bg-brand text-white text-sm rounded-xl py-2 px-5 active:opacity-85" @tap="goHome">去首页</view>
      </view>
      <view v-else-if="hasMore" class="py-4 text-brand text-center text-sm active:opacity-70" @tap="loadMore">查看更多</view>
    </view>
  </view>
</template>

<script setup>
import { ref, reactive } from 'vue'
import Taro, { useLoad, useReachBottom } from '@tarojs/taro'
import MealTip from '../../components/MealTip.vue'
import { useThemePage } from '../../composables/useThemePage'
import { formatDateTime } from '../../utils/time'
import { mealAPI } from '../../api'

const themeStore = useThemePage()
const records = ref([])
const loading = ref(false)
const failed = ref(false)
const hasMore = ref(true)
const saving = reactive({})
let page = 1

function parseDateSafe(value) {
  if (!value) return null
  const direct = new Date(value)
  if (!Number.isNaN(direct.getTime())) return direct
  const fallback = new Date(String(value).trim().replace(/-/g, '/'))
  return Number.isNaN(fallback.getTime()) ? null : fallback
}

function goHome() {
  Taro.switchTab({ url: '/pages/home/index' })
}

async function loadMore() {
  if (loading.value || !hasMore.value) return
  loading.value = true
  failed.value = false
  try {
    const result = await mealAPI.history(page, 20)
    const ratings = new Map(records.value.map(item => [item.meal_id, item.rating]))
    for (const item of result.data) {
      const parsedDate = parseDateSafe(item.created_at)
      records.value.push({
        ...item,
        rating: ratings.get(item.meal_id) ?? item.rating,
        time: parsedDate ? formatDateTime(parsedDate) : ''
      })
    }
    hasMore.value = records.value.length < result.total
    page++
  } catch {
    failed.value = true
  } finally {
    loading.value = false
  }
}

async function rate(item, value) {
  if (saving[item.meal_id]) return
  saving[item.meal_id] = true
  const rating = item.rating === value ? 0 : value
  try {
    await mealAPI.rate(item.id, rating)
    for (const record of records.value) {
      if (record.meal_id === item.meal_id) record.rating = rating
    }
    Taro.showToast({ title: rating ? '已记录口味' : '已撤回', icon: 'none' })
  } catch {
    // 请求工具已展示错误，保留上一次成功提交的选择。
  } finally {
    delete saving[item.meal_id]
  }
}

useLoad(loadMore)
useReachBottom(loadMore)
</script>

<style>
.meal-contact-btn {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  margin: 0 0 24rpx 0;
  border: 0;
  line-height: inherit;
  text-align: left;
  font-weight: normal;
  box-sizing: border-box;
}

.meal-contact-btn::after {
  border: 0;
}

.meal-contact-btn-hover {
  background-color: var(--theme-surface-muted) !important;
}
</style>
