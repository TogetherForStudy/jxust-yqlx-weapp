<!-- eslint-disable vue/multi-word-component-names -->
<template>
  <page-meta
    :page-style="pageStyle"
    :background-color="pageBackgroundColor"
    :background-text-style="themeStore.nativeTheme.backgroundTextStyle"
  />
  <view
    class="min-h-screen bg-white dark:bg-surface text-fg"
    :class="[themeStore.rootClass]"
    :style="{ backgroundColor: themeStore.isDark ? themeStore.tokens.themeSurface : '#ffffff' }"
  >
    <!-- 骨架屏加载状态 -->
    <SkeletonDetail v-if="isLoading && !notification" :show-extra="true" />

    <!-- 通知详情 -->
    <view v-else-if="notification" class="p-4 pb-12">
      <!-- 通知头部 -->
      <view class="mb-4">
        <!-- 标题 -->
        <text class="font-bold text-base text-fg leading-tight block mb-3" :user-select="true">
          {{ notification.title }}
        </text>

        <!-- 元信息 -->
        <view class="flex flex-wrap items-center gap-3 text-fg-muted text-xs">
          <!-- 发布者 -->
          <view v-if="notification.publisher" class="flex items-center">
            <text class="i-lucide-user w-4 h-4 mr-1"></text>
            <text>{{ notification.publisher.nickname }}</text>
          </view>

          <!-- 发布时间 -->
          <view class="flex items-center">
            <text class="i-lucide-calendar w-4 h-4 mr-1"></text>
            <text>{{ formatDateTime(notification.published_at || notification.created_at) }}</text>
          </view>

          <!-- 浏览量 -->
          <view class="flex items-center">
            <text class="i-lucide-eye w-4 h-4 mr-1"></text>
            <text>{{ notification.view_count || 0 }}</text>
          </view>

          <!-- 状态 -->
          <view v-if="notification.status !== 3" class="flex items-center">
            <view
              class="px-2 py-1 rounded-full"
              :class="getStatusClass(notification.status)"
            >
              {{ getStatusText(notification.status) }}
            </view>
          </view>
        </view>

        <!-- 分类标签 -->
        <view v-if="notification.categories && notification.categories.length > 0" class="flex flex-wrap gap-2 mt-3">
          <view
            v-for="category in notification.categories"
            :key="category.id"
            class="px-3 py-1 bg-brand-soft text-brand rounded-full text-xs"
          >
            {{ category.name }}
          </view>
        </view>
      </view>

      <!-- 分割线 -->
      <view class="border-t border-line my-4"></view>

      <!-- 通知内容 -->
      <view class="mb-6 space-y-3">
        <view v-for="(block, index) in contentBlocks" :key="index">
          <view v-if="block.type === 'images'" class="space-y-2">
            <template v-for="(img, imgIndex) in block.images" :key="imgIndex">
              <image
                v-if="img.src"
                :src="img.src"
                :alt="img.alt"
                :lazy-load="true"
                mode="widthFix"
                class="w-full rounded-lg bg-surface-muted shadow-sm"
                @tap="previewImage(img.src)"
              />
            </template>
          </view>
          <view v-else-if="block.type === 'hr'" class="my-6 h-[1px] w-full" :style="{ background: hrGradientStyle }" />
          <scroll-view
            v-else-if="block.type === 'table'"
            :scroll-x="true"
            :show-scrollbar="true"
            class="w-full"
            style="width: 100%;"
          >
            <view class="inline-block min-w-full py-1">
              <rich-text
                :nodes="block.html"
                :user-select="true"
                class="text-fg leading-relaxed"
                @itemclick="handleLinkTap"
              />
            </view>
          </scroll-view>
          <rich-text
            v-else
            :nodes="block.html"
            :user-select="true"
            class="block text-fg leading-relaxed break-all"
            @itemclick="handleLinkTap"
          />
        </view>
        <text v-if="!contentBlocks.length && notification.content" class="block whitespace-pre-wrap break-all text-fg leading-relaxed" :user-select="true">{{ notification.content }}</text>
      </view>

      <!-- 如果有关联日程信息 -->
      <view v-if="scheduleTimeSlotViews.length > 0" class="mb-4">
        <view class="bg-brand-soft rounded-lg p-3 border-l-4 border-brand">
          <view class="flex items-center mb-2">
            <text class="i-lucide-calendar-check text-brand w-4 h-4 mr-2"></text>
            <text class="text-brand text-sm font-medium">{{ notification.schedule.title }}</text>
          </view>

          <!-- 日程描述 -->
          <view v-if="notification.schedule?.description" class="mb-2">
            <text class="text-brand text-sm">{{ notification.schedule.description }}</text>
          </view>

          <!-- 多个时间段列表 -->
          <view class="space-y-1">
            <view
              v-for="(timeSlot, index) in scheduleTimeSlotViews"
              :key="index"
              class="rounded p-2 border transition-colors"
              :class="timeSlot.isActive
                ? 'bg-success-soft border-success'
                : 'bg-surface border-line'"
            >
              <view class="flex items-center justify-between">
                <view class="flex-1">
                  <!-- 时间段名称和状态 -->
                  <view v-if="timeSlot.name && timeSlot.name !== notification.schedule?.title"
                        class="flex items-center mb-1">
                    <text class="text-sm font-medium"
                          :class="timeSlot.isActive ? 'text-success' : 'text-brand'">
                      {{ timeSlot.name }}
                    </text>
                    <view v-if="timeSlot.isActive" class="ml-2 px-1 py-0.5 bg-success-soft text-success rounded text-xs">
                      进行中
                    </view>
                  </view>

                  <!-- 时间信息 -->
                  <view class="flex items-center text-xs"
                        :class="timeSlot.isActive ? 'text-success' : 'text-brand'">
                    <text class="w-3 h-3 mr-1"
                          :class="timeSlot.isActive ? 'i-lucide-play-circle' : 'i-lucide-clock'"></text>
                    <text v-if="timeSlot.is_all_day">
                      {{ timeSlot.start_date }}{{ timeSlot.end_date && timeSlot.end_date !== timeSlot.start_date ? ' ~ ' + timeSlot.end_date : '' }} (全天)
                    </text>
                    <text v-else>
                      {{ timeSlot.start_date }} {{ timeSlot.start_time }} - {{ timeSlot.end_date || timeSlot.start_date }} {{ timeSlot.end_time }}
                    </text>
                  </view>
                </view>
              </view>
            </view>
          </view>
        </view>
      </view>

      <!-- 投稿信息（如果是从投稿转化来的） -->
      <view v-if="notification.publisher_type == 2" class="mb-4">
        <view class="bg-success-soft rounded-lg p-4 border-l-4 border-success">
          <view class="flex items-center mb-2">
            <text class="i-lucide-heart text-success w-5 h-5 mr-2"></text>
            <text class="text-success text-sm">感谢投稿</text>
          </view>
          <text class="text-success text-sm">来自 {{ notification.contributor_id }} 的投稿</text>
        </view>
      </view>

      <view class="pt-4">
        <text class="text-fg-muted text-xs">@江理一起来学小程序 · 信息海洋</text>
      </view>
    </view>
    <!-- 错误状态 -->
    <view v-else class="p-8">
      <view class="flex flex-col items-center justify-center">
        <text class="i-lucide-alert-circle text-red-400 text-4xl mb-2"></text>
        <text class="text-fg-muted text-sm">信息不存在或已被删除</text>
        <view
          class="mt-4 px-4 py-2 bg-brand text-white rounded-lg active:bg-brand transition-colors"
          @tap="goBack"
        >
          <text class="text-sm">返回</text>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup>
import { useThemePage } from '../../../composables/useThemePage'
import { ref, computed, watch, onMounted } from 'vue'
import Taro from '@tarojs/taro'
import { notificationAPI } from '../../../api/notification'
import SkeletonDetail from '../../../components/SkeletonDetail.vue'
import { safeNavigateBack, getBatchSignedImageUrls } from '../../../utils/index'
import { markdownToBlocks, applyImageUrlMapToBlocks } from '../../../utils/markdown'

const ARTICLE_IMAGE_TTL = 6 * 60 * 60

const themeStore = useThemePage()

const pageStyle = computed(() => {
  const isDark = themeStore.isDark
  const bg = isDark ? themeStore.tokens.themeSurface : '#ffffff'
  let style = themeStore.pageStyle || ''
  style = style.replace(/--theme-page:\s*[^;]+;?/g, `--theme-page: ${bg};`)
  style = style.replace(/background-color:\s*[^;]+;?/g, '')
  return `${style} background-color: ${bg};`
})

const pageBackgroundColor = computed(() => {
  return themeStore.isDark ? themeStore.tokens.themeSurface : '#ffffff'
})

const hrGradientStyle = computed(() => {
  const color = themeStore.isDark ? 'rgba(137, 144, 179, 0.5)' : 'rgba(127, 142, 226, 0.5)'
  return `linear-gradient(to right, transparent, ${color}, transparent)`
})

// 每个详情页独立持有文章，避免返回后上一次请求覆盖新打开的内容。
const notificationId = ref('')
const isLoading = ref(true)
const notification = ref(null)
const signedImageMap = ref({})

// 两级 computed：Markdown 仅解析一次，图片签名返回后只做轻量 URL 替换
const parsedArticle = computed(() => {
  const imageUris = new Set()
  const blocks = markdownToBlocks(notification.value?.content, {}, {
    isDark: themeStore.isDark,
    deferUnsignedLocalImages: true,
    imageUris
  })
  return { blocks, uris: [...imageUris] }
})

const contentBlocks = computed(() => {
  return applyImageUrlMapToBlocks(parsedArticle.value.blocks, signedImageMap.value)
})

const scheduleTimeSlotViews = computed(() => {
  const slots = getScheduleTimeSlots()
  return slots.map((timeSlot) => ({
    ...timeSlot,
    isActive: isTimeSlotActive(timeSlot),
  }))
})

const previewUrls = computed(() => {
  const urls = []
  for (const block of contentBlocks.value) {
    if (block.type === 'images') {
      block.images.forEach((img) => {
        if (img.src) urls.push(img.src)
      })
    }
  }
  return urls
})

const previewImage = (current) => {
  const urls = previewUrls.value
  if (!urls.length) return
  Taro.previewImage({
    current: current || urls[0],
    urls
  })
}

const handleLinkTap = (e) => {
  const href = e?.href || e?.detail?.href || e?.detail?.node?.attrs?.href || ''
  if (!href) return

  Taro.setClipboardData({
    data: href,
    success: () => {
      Taro.showToast({ title: '链接已复制', icon: 'success' })
    }
  })
}

watch(
  () => notification.value?.content,
  async (content, previous, onCleanup) => {
    signedImageMap.value = {}
    if (!content) return
    const { uris } = parsedArticle.value
    if (!uris.length) return
    let active = true
    onCleanup(() => { active = false })
    try {
      const map = await getBatchSignedImageUrls(uris, ARTICLE_IMAGE_TTL, true, false)
      if (active) signedImageMap.value = map || {}
    } catch (error) {
      console.warn('签发正文图片失败', error)
    }
  }
)

// 页面生命周期
onMounted(() => {
  const instance = Taro.getCurrentInstance()
  const params = instance.router?.params || {}
  notificationId.value = params.id
  if (!params.id) {
    isLoading.value = false
    return
  }

  // 尝试从路由参数中获取预加载数据
  if (params.preloadData) {
    try {
      const preload = JSON.parse(decodeURIComponent(params.preloadData))
      if (String(preload?.id) === String(params.id)) notification.value = preload
    } catch (error) {
      console.error('解析预加载数据失败:', error)
    }
  }

  fetchNotificationDetail()
})

// 获取通知详情
const fetchNotificationDetail = async () => {
  try {
    const detail = await notificationAPI.getNotificationDetail(notificationId.value)
    if (String(detail?.id) === String(notificationId.value)) notification.value = detail
  } catch (error) {
    console.error('获取信息详情失败:', error)
  } finally {
    isLoading.value = false
  }
}

// 获取日程时间段列表（支持多种数据结构）
const getScheduleTimeSlots = () => {
  if (!notification.value) return []

  // 新格式：notification.schedule.time_slots (数组)
  if (notification.value.schedule?.time_slots && Array.isArray(notification.value.schedule.time_slots)) {
    return notification.value.schedule.time_slots
  }
  return []
}

// 判断时间段是否在当前时间内
const isTimeSlotActive = (timeSlot) => {
  if (!timeSlot) return false

  const now = new Date()
  const currentDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}` // 本地日期格式：YYYY-MM-DD
  const currentTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}` // 本地时间格式：HH:MM

  // 检查日期范围
  const startDate = timeSlot.start_date
  const endDate = timeSlot.end_date || timeSlot.start_date

  if (currentDate < startDate || currentDate > endDate) {
    return false
  }

  // 如果是全天事件
  if (timeSlot.is_all_day) {
    return true
  }

  // 检查时间范围
  const startTime = timeSlot.start_time || '00:00'
  const endTime = timeSlot.end_time || '23:59'

  // 如果是同一天，直接比较时间
  if (startDate === endDate && startDate === currentDate) {
    return currentTime >= startTime && currentTime <= endTime
  }

  // 如果是跨天事件
  if (currentDate === startDate) {
    // 在开始日期，检查是否在开始时间之后
    return currentTime >= startTime
  } else if (currentDate === endDate) {
    // 在结束日期，检查是否在结束时间之前
    return currentTime <= endTime
  } else {
    // 在中间日期，全天有效
    return true
  }
}

// 工具函数
const getStatusClass = (status) => {
  switch (status) {
    case 1: return 'bg-surface-muted text-fg-muted' // 草稿
    case 2: return 'bg-warning-soft text-warning' // 处理中
    case 3: return 'bg-success-soft text-success' // 已发布
    case 4: return 'bg-danger-soft text-danger' // 已删除
    default: return 'bg-surface-muted text-fg-muted'
  }
}

const getStatusText = (status) => {
  switch (status) {
    case 1: return '草稿'
    case 2: return '处理中'
    case 3: return '已发布'
    case 4: return '已删除'
    default: return '未知'
  }
}

const formatDateTime = (dateString) => {
  if (!dateString) return ''

  const date = new Date(dateString)
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')} ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
}

const goBack = () => {
  safeNavigateBack('/pages/notifications/index')
}

Taro.useShareAppMessage((res) => {
    if (res.from === 'button') {
    }
    return {
      title: notification.value?.title || '信息详情',
      path: '/pages/notifications/detail/index?id='+notificationId.value,
    }
  })

Taro.useShareTimeline((res) => {
    if (res.from === 'button') {
    }
    return {
      title: notification.value?.title || '信息详情',
      path: '/pages/notifications/detail/index?id='+notificationId.value,
    }
  })
</script>

<style>
page {
  background-color: #ffffff;
}

@media (prefers-color-scheme: dark) {
  page {
    background-color: var(--theme-surface, #1e1e20);
  }
}
</style>
