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
      <view v-if="notificationStore.isLoading" class="flex items-center justify-center py-8">
        <text class="text-fg-muted text-sm">加载中...</text>
      </view>

      <!-- 未登录状态 -->
      <view v-else-if="!authStore.isLoggedIn" class="flex flex-col items-center justify-center py-8">
        <view class="i-lucide-info text-2xl text-fg-subtle mb-2"></view>
        <text class="text-fg-muted text-sm">让信息差无所遁形</text>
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
            @tap="goToNotificationDetail(notification.id)"
          >
            <view class="flex justify-between items-start">
                <!-- 通知标题 -->
                <view class="flex items-center flex-1 mr-2">
                  <!-- 置顶标识 -->
                  <view v-if="notification.is_pinned" class="flex items-center justify-center w-4.5 h-4.5 bg-surface rounded-full mr-1.5 shrink-0">
                    <text class="i-lucide-pin text-danger w-3 h-3"></text>
                  </view>
                  <text class="text-fg font-medium leading-tight line-clamp-1">
                    {{ notification.title }}
                  </text>
                  <!-- 日程图标 -->
                  <text v-if="hasScheduleData(notification)" class="i-lucide-calendar text-brand mx-2 shrink-0 text-sm"></text>
                </view>
                  <!-- 发布时间 -->
                  <text v-if="!notification.is_pinned" class="text-fg-subtle text-xs shrink-0">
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
import { computed, onBeforeUnmount, onMounted, watch } from 'vue'
import Taro from '@tarojs/taro'
import { useNotificationStore } from '../../../stores/notifications'
import { useAuthStore } from '../../../stores/auth'
import { formatDateTime } from '../../../utils/time'

const notificationStore = useNotificationStore()
const authStore = useAuthStore()

let cardVisible = false
let pendingRequest = null
let backgroundedAt = 0

// 计算属性
const notifications = computed(() => {
  return notificationStore.notifications.slice(0, 6)
})

// 加载通知
const loadNotifications = async ({ background = false } = {}) => {
  if (!authStore.isLoggedIn || pendingRequest) return
  const task = notificationStore.fetchNotifications({
    page: 1,
    size: 6,
    status: 3
  }, { silent: background })
  pendingRequest = task
  try {
    await task
  } catch (error) {
    console.error('加载信息失败:', error)
  } finally {
    if (pendingRequest === task) pendingRequest = null
  }
}

const activateCard = async () => {
  cardVisible = true
  if (!authStore.isLoggedIn) return
  const loadedAt = notificationStore.notificationsLoadedAt
  const refresh = backgroundedAt > loadedAt
  backgroundedAt = 0
  if (!loadedAt) {
    await loadNotifications()
  } else if (refresh) {
    await loadNotifications({ background: true })
  }
}

const deactivateCard = () => {
  cardVisible = false
}

const handleAppHide = () => {
  backgroundedAt = Date.now()
}

const handleAppShow = () => {
  if (cardVisible && backgroundedAt) activateCard()
}

onMounted(() => {
  Taro.onAppHide(handleAppHide)
  Taro.onAppShow(handleAppShow)
  activateCard()
})

// 页面跳转
const goToNotifications = () => {
  if (!authStore.requireAuth()) return;
  Taro.navigateTo({
    url: '/pages/notifications/index'
  })
}

const goToNotificationDetail = (id) => {
  if (!authStore.requireAuth()) return;
  Taro.navigateTo({
    url: `/pages/notifications/detail/index?id=${id}`
  })
}

// 工具函数
const formatDate = (dateString) => {
  if (!dateString) return ''

  const date = new Date(dateString)
  const now = new Date()
  const diff = now - date
  const days = Math.floor(diff / (1000 * 60 * 60 * 24))

  if (days === 0) {
    const hours = Math.floor(diff / (1000 * 60 * 60))
    if (hours === 0) {
      const minutes = Math.floor(diff / (1000 * 60))
      return minutes <= 0 ? '刚刚' : `${minutes}分钟前`
    }
    return `${hours}小时前`
  } else if (days === 1) {
    return '昨天'
  } else if (days < 7) {
    return `${days}天前`
  } else if (days < 30) {
    const weeks = Math.floor(days / 7)
    return weeks === 1 ? '1周前' : `${weeks}周前`
  } else if (days < 365) {
    const months = Math.floor(days / 30)
    return months === 1 ? '1月前' : `${months}月前`
  } else {
    return formatDateTime(date, 'yyyy-MM-dd HH:mm')
  }
}

// 判断通知是否有日程数据
const hasScheduleData = (notification) => {
  return notification.schedule?.time_slots && Array.isArray(notification.schedule.time_slots) && notification.schedule.time_slots.length > 0
}

Taro.useDidShow(activateCard)

Taro.useDidHide(deactivateCard)

watch(() => authStore.isLoggedIn ? authStore.userId : undefined, (userId) => {
  pendingRequest = null
  notificationStore.resetState()
  if (cardVisible && userId != null) {
    activateCard()
  }
}, { flush: 'sync' })

onBeforeUnmount(() => {
  Taro.offAppHide(handleAppHide)
  Taro.offAppShow(handleAppShow)
  deactivateCard()
})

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
