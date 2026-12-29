<template>
  <!-- 通知公告卡片 -->
  <view class="px-4">
    <view class="flex justify-between items-center mb-2">
      <text class="text-fg font-medium">信息海洋</text>
      <text
        v-if="authStore.isLoggedIn"
        class="text-brand text-sm"
        @tap="goToNotifications"
      >
        查看全部
      </text>
    </view>

    <!-- 通知公告内容 -->
    <view class="bg-surface rounded-xl shadow-sm">
      <!-- 加载状态 -->
      <view v-if="loading || notificationStore.isLoading" class="flex items-center justify-center py-8">
        <text class="text-fg-muted text-sm">加载中...</text>
      </view>

      <!-- 未登录状态 -->
      <view v-else-if="!authStore.isLoggedIn" class="flex flex-col items-center justify-center py-8">
        <view class="i-lucide-info text-2xl text-fg-subtle mb-2"></view>
        <text class="text-fg-muted text-sm">让信息差无所遁形</text>
      </view>

      <!-- 加载失败状态 -->
      <view v-else-if="loadFailed && notifications.length === 0" class="flex flex-col items-center justify-center py-8">
        <view class="i-lucide-alert-circle text-2xl text-danger mb-2"></view>
        <text class="text-fg-muted text-sm mb-3">信息加载失败</text>
        <view
          class="px-4 py-1.5 rounded-full bg-brand-soft text-brand text-xs font-medium active:opacity-80"
          @tap="loadNotifications()"
        >
          重新加载
        </view>
      </view>

      <!-- 无通知状态 -->
      <view v-else-if="notifications.length === 0" class="flex flex-col items-center justify-center py-8">
        <view class="i-lucide-info text-2xl text-fg-subtle mb-2"></view>
        <text class="text-fg-muted text-sm">暂无信息</text>
      </view>

      <!-- 通知列表 -->
      <view v-else>
        <view
          v-for="(notification, index) in notifications"
          :key="notification.id"
        >
          <view
            class="px-4 py-3 active:bg-page transition-colors"
            @tap="goToNotificationDetail(notification)"
          >
            <view class="flex justify-between items-center gap-2">
              <!-- 通知标题 -->
              <view class="flex items-center gap-1.5 flex-1 min-w-0">
                <!-- 置顶标识（与信息海洋列表页统一） -->
                <view
                  v-if="notification.is_pinned"
                  class="shrink-0 h-5 px-1.5 rounded bg-danger-soft text-danger text-xs font-medium flex items-center gap-0.5"
                >
                  <text class="i-lucide-pin w-3 h-3"></text>
                  <text class="leading-none">置顶</text>
                </view>
                <text class="text-fg font-medium text-base leading-snug flex-1 min-w-0"
                  :class="notification.is_pinned || hasScheduleData(notification) ? 'line-clamp-2' : 'line-clamp-1'"
                >
                  {{ notification.title }}
                </text>
                <!-- 日程图标 -->
                <text v-if="hasScheduleData(notification)" class="i-lucide-calendar text-brand shrink-0 w-4 h-4"></text>
              </view>
              <!-- 只有一个明确的日程结束日期时，优先展示该日期。 -->
              <text v-if="notification.deadlineBadge" class="text-xs shrink-0 tabular-nums" :class="notification.deadlineBadge.color">
                {{ notification.deadlineBadge.label }}
              </text>
              <text v-else-if="!notification.is_pinned" class="text-fg-subtle text-xs shrink-0 tabular-nums">
                {{ formatDate(notification.published_at || notification.created_at) }}
              </text>
            </view>
          </view>
          <!-- 条目分割线：左右内缩，淡色，最后一条不显示 -->
          <view v-if="index < notifications.length - 1" class="mx-4 h-px bg-line"></view>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { useHomeSection } from '../../../composables/useHomeSection'
import { HOME_NOTIFICATION_LIMIT } from '../../../api/home'
import Taro from '@tarojs/taro'
import { useNotificationStore } from '../../../stores/notifications'
import { useAuthStore } from '../../../stores/auth'
import { formatDateTime } from '../../../utils/time'

const notificationStore = useNotificationStore()
const authStore = useAuthStore()
const { visible, loading, failed: loadFailed, reload: loadNotifications } = useHomeSection(
  'notifications', notificationStore,
  items => { notificationStore.notifications = items },
  notificationStore.resetState
)

const now = ref(new Date())
watch(visible, (shown, _, onCleanup) => {
  if (!shown) return
  let timer
  const updateClock = () => {
    now.value = new Date()
    timer = setTimeout(updateClock, 60000 - Date.now() % 60000)
  }
  updateClock()
  onCleanup(() => clearTimeout(timer))
})

const deadlineBadge = (item, today, tomorrow, time) => {
  // 兼容旧版通知列表和本地缓存。
  const slots = item.schedule?.time_slots
  const slot = item.deadline ?? (slots?.length === 1 ? slots[0] : null)
  const end = slot?.end_date
  if (!end || !/^\d{4}-\d{2}-\d{2}$/.test(end)) return null
  const timed = !slot.is_all_day && slot.end_time
  if (end < today || (end === today && timed && time > slot.end_time)) {
    return { label: '已结束', color: 'text-fg-subtle' }
  }
  if (end === today) return { label: '今日截止', color: 'text-danger' }
  if (end === tomorrow) return { label: '明日截止', color: 'text-warning' }
  return { label: end.slice(5) + ' 结束', color: 'text-brand' }
}

const notifications = computed(() => {
  const today = formatDateTime(now.value, 'yyyy-MM-dd')
  const time = formatDateTime(now.value, 'HH:mm')
  const nextDay = new Date(now.value)
  nextDay.setDate(nextDay.getDate() + 1)
  const tomorrow = formatDateTime(nextDay, 'yyyy-MM-dd')
  return notificationStore.notifications.slice(0, HOME_NOTIFICATION_LIMIT).map(item => ({
    ...item,
    deadlineBadge: deadlineBadge(item, today, tomorrow, time),
  }))
})

// 页面跳转
const goToNotifications = () => {
  if (!authStore.requireAuth()) return;
  Taro.navigateTo({
    url: '/pages/notifications/index'
  })
}

const goToNotificationDetail = (notification) => {
  if (!authStore.requireAuth() || !notification?.id) return
  const preloadData = {
    id: notification.id,
    title: notification.title,
    categories: notification.categories || [],
    view_count: notification.view_count || 0,
    created_at: notification.created_at,
    published_at: notification.published_at,
    publisher: notification.publisher,
    schedule: notification.schedule,
  }
  const encodedData = encodeURIComponent(JSON.stringify(preloadData))
  Taro.navigateTo({
    url: `/pages/notifications/detail/index?id=${notification.id}&preloadData=${encodedData}`
  })
}

// 工具函数（兼容 iOS 非 ISO 日期格式）
const parseDateSafe = (value) => {
  if (!value) return null
  let date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    date = new Date(String(value).replace(/-/g, '/'))
  }
  return Number.isNaN(date.getTime()) ? null : date
}

const formatDate = (dateString) => {
  const date = parseDateSafe(dateString)
  if (!date) return ''

  const now = new Date()
  const diff = now.getTime() - date.getTime()
  const days = Math.floor(diff / (1000 * 60 * 60 * 24))

  if (days < 0) return formatDateTime(date, 'MM-dd')
  if (days === 0) {
    const hours = Math.floor(diff / (1000 * 60 * 60))
    if (hours === 0) {
      const minutes = Math.floor(diff / (1000 * 60))
      return minutes <= 0 ? '刚刚' : `${minutes}分钟前`
    }
    return `${hours}小时前`
  }
  if (days === 1) return '昨天'
  if (days < 7) return `${days}天前`
  if (days < 30) {
    const weeks = Math.floor(days / 7)
    return `${weeks}周前`
  }
  if (days < 365) {
    const months = Math.floor(days / 30)
    return `${months}月前`
  }
  return formatDateTime(date, 'yyyy-MM-dd')
}

// 判断通知是否有日程数据
const hasScheduleData = (notification) => {
  return notification.has_schedule ?? (notification.schedule?.time_slots?.length > 0)
}
</script>

<style>
.line-clamp-1 {
  display: -webkit-box;
  -webkit-line-clamp: 1;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.line-clamp-2 {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
</style>
