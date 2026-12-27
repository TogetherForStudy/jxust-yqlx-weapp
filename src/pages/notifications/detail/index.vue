<!-- eslint-disable vue/multi-word-component-names -->
<template>
  <page-meta
    :page-style="pageStyle"
    :background-color="pageBackgroundColor"
    :background-text-style="themeStore.nativeTheme.backgroundTextStyle"
  />
  <view
    class="min-h-screen bg-surface text-fg"
    :class="[themeStore.rootClass]"
    :style="{ backgroundColor: pageBackgroundColor }"
  >
    <!-- 未登录引导（从分享链接直达时避免直接报错） -->
    <view v-if="!authStore.isLoggedIn" class="min-h-screen bg-page flex items-center justify-center p-6">
      <view class="bg-surface rounded-2xl shadow-sm p-8 w-full text-center">
        <text class="i-lucide-file-text w-12 h-12 text-brand block mx-auto mb-3"></text>
        <text class="text-fg font-medium text-base block">登录后查看信息详情</text>
        <view
          @tap="goToLogin"
          class="mt-5 bg-brand text-white rounded-xl py-2.5 px-6 inline-flex items-center justify-center active:opacity-90"
        >
          <text class="i-lucide-log-in w-4 h-4 mr-1.5"></text>
          <text class="text-sm font-medium">立即登录</text>
        </view>
      </view>
    </view>

    <!-- 骨架屏加载状态（无预加载数据时） -->
    <SkeletonDetail v-else-if="isLoading && !notification" :show-extra="true" />

    <!-- 通知详情 -->
    <view
      v-else-if="notification"
      class="p-4"
      style="padding-bottom: calc(28px + env(safe-area-inset-bottom));"
    >
      <!-- 通知头部 -->
      <view class="mb-4 flex flex-col gap-3">
        <!-- 标题 -->
        <text class="font-bold text-xl text-fg leading-snug block" :user-select="true">
          {{ notification.title }}
        </text>

        <!-- 元信息 -->
        <view class="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-fg-muted text-xs tabular-nums">
          <!-- 发布者 -->
          <view v-if="notification.publisher?.nickname" class="flex items-center gap-1">
            <text class="i-lucide-user w-3.5 h-3.5 shrink-0"></text>
            <text>{{ notification.publisher.nickname }}</text>
          </view>

          <!-- 发布时间 -->
          <view v-if="notification.published_at || notification.created_at" class="flex items-center gap-1">
            <text class="i-lucide-calendar w-3.5 h-3.5 shrink-0"></text>
            <text>{{ formatDateTime(notification.published_at || notification.created_at) }}</text>
          </view>

          <!-- 浏览量 -->
          <view class="flex items-center gap-1">
            <text class="i-lucide-eye w-3.5 h-3.5 shrink-0"></text>
            <text>{{ notification.view_count || 0 }}</text>
          </view>

          <!-- 非已发布状态 -->
          <view v-if="notification.status && notification.status !== 3" class="flex items-center">
            <view
              class="px-2 py-0.5 rounded-full text-xs"
              :class="getStatusClass(notification.status)"
            >
              {{ getStatusText(notification.status) }}
            </view>
          </view>
        </view>

        <!-- 分类标签 -->
        <view
          v-if="notification.categories && notification.categories.length > 0"
          class="flex flex-wrap gap-2"
        >
          <view
            v-for="category in notification.categories"
            :key="category.id"
            class="h-6 px-2.5 bg-brand-soft text-brand rounded-full text-xs flex items-center"
          >
            <text class="leading-none">{{ category.name }}</text>
          </view>
        </view>
      </view>

      <!-- 分割线 -->
      <view class="border-t border-line my-4"></view>

      <!-- 正文区域 -->
      <view class="mb-6 flex flex-col gap-3">
        <!-- 预加载标题后等待正文返回 -->
        <view v-if="isLoading && !notification.content" class="py-4 flex flex-col gap-3">
          <view class="h-4 bg-surface-muted rounded w-full animate-pulse"></view>
          <view class="h-4 bg-surface-muted rounded w-11/12 animate-pulse"></view>
          <view class="h-4 bg-surface-muted rounded w-4/5 animate-pulse"></view>
          <view class="h-4 bg-surface-muted rounded w-2/3 animate-pulse"></view>
        </view>

        <!-- 正文加载失败（带内联重试） -->
        <view
          v-else-if="loadError && !notification.content"
          class="bg-page rounded-2xl p-6 text-center"
        >
          <text class="i-lucide-alert-circle w-8 h-8 text-danger block mx-auto mb-2"></text>
          <text class="text-fg-muted text-sm block">{{ loadError }}</text>
          <view
            @tap="fetchNotificationDetail"
            class="mt-4 inline-flex items-center gap-1.5 bg-brand text-white px-4 py-2 rounded-xl text-xs font-medium active:opacity-90"
          >
            <text class="i-lucide-refresh-cw w-3.5 h-3.5"></text>
            <text>重新加载正文</text>
          </view>
        </view>

        <!-- Markdown 解析块 -->
        <template v-else>
          <view v-for="(block, index) in contentBlocks" :key="index">
            <view v-if="block.type === 'images'" class="flex flex-col gap-2">
              <template v-for="(img, imgIndex) in block.images" :key="imgIndex">
                <image
                  v-if="img.src"
                  :src="img.src"
                  :alt="img.alt"
                  :lazy-load="true"
                  mode="widthFix"
                  class="w-full rounded-xl bg-surface-muted shadow-sm"
                  @tap="previewImage(img.src)"
                  @error="onImageError(img)"
                />
              </template>
            </view>
            <view
              v-else-if="block.type === 'hr'"
              class="my-6 h-[1px] w-full"
              :style="{ background: hrGradientStyle }"
            />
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
          <text
            v-if="!contentBlocks.length && notification.content"
            class="block whitespace-pre-wrap break-all text-fg leading-relaxed"
            :user-select="true"
          >{{ notification.content }}</text>
        </template>
      </view>

      <!-- 关联日程信息 -->
      <view v-if="scheduleTimeSlotViews.length > 0" class="mb-5">
        <view class="bg-brand-soft rounded-2xl p-3.5 border-l-4 border-brand flex flex-col gap-2.5">
          <view class="flex items-center gap-2">
            <text class="i-lucide-calendar-check text-brand w-4 h-4 shrink-0"></text>
            <text class="text-brand text-sm font-semibold flex-1 min-w-0">
              {{ notification.schedule.title }}
            </text>
          </view>

          <text v-if="notification.schedule?.description" class="text-fg-muted text-xs leading-relaxed">
            {{ notification.schedule.description }}
          </text>

          <!-- 时间段列表 -->
          <view class="flex flex-col gap-2">
            <view
              v-for="(timeSlot, index) in scheduleTimeSlotViews"
              :key="index"
              class="rounded-xl px-3 py-2.5 border flex flex-col gap-1"
              :class="timeSlot.cardClass"
            >
              <view
                v-if="timeSlot.name && timeSlot.name !== notification.schedule?.title"
                class="flex items-center justify-between gap-2"
              >
                <text
                  class="text-sm font-medium flex-1 min-w-0"
                  :class="timeSlot.titleClass"
                >
                  {{ timeSlot.name }}
                </text>
                <view
                  class="h-5 px-2 rounded-md text-xs font-medium shrink-0 flex items-center"
                  :class="timeSlot.badgeClass"
                >
                  <text class="leading-none">{{ timeSlot.statusLabel }}</text>
                </view>
              </view>

              <view class="flex items-center justify-between gap-2">
                <view class="flex items-center gap-1.5 text-xs tabular-nums min-w-0 flex-1" :class="timeSlot.timeClass">
                  <text class="w-3.5 h-3.5 shrink-0" :class="timeSlot.iconClass"></text>
                  <text v-if="timeSlot.is_all_day">
                    {{ timeSlot.start_date }}{{ timeSlot.end_date && timeSlot.end_date !== timeSlot.start_date ? ' ~ ' + timeSlot.end_date : '' }}（全天）
                  </text>
                  <text v-else>
                    {{ timeSlot.start_date }} {{ timeSlot.start_time }} - {{ timeSlot.end_date || timeSlot.start_date }} {{ timeSlot.end_time }}
                  </text>
                </view>
                <view
                  v-if="!timeSlot.name || timeSlot.name === notification.schedule?.title"
                  class="h-5 px-2 rounded-md text-xs font-medium shrink-0 flex items-center"
                  :class="timeSlot.badgeClass"
                >
                  <text class="leading-none">{{ timeSlot.statusLabel }}</text>
                </view>
              </view>
            </view>
          </view>
        </view>
      </view>

      <!-- 投稿致谢 -->
      <view v-if="notification.publisher_type == 2" class="mb-5">
        <view class="bg-success-soft rounded-2xl px-4 py-3 border-l-4 border-success flex items-center gap-2.5">
          <text class="i-lucide-heart text-success w-4 h-4 shrink-0"></text>
          <text class="text-success text-xs font-medium">
            感谢 {{ notification.contributor?.nickname || '热心同学' }} 的投稿分享
          </text>
        </view>
      </view>

      <!-- 底部署名与转发 -->
      <view class="pt-4 border-t border-line flex items-center justify-between gap-3">
        <text class="text-fg-subtle text-xs">@江理一起来学小程序 · 信息海洋</text>
        <button
          open-type="share"
          class="share-btn h-8 px-3 rounded-full bg-brand-soft text-brand text-xs font-medium flex items-center gap-1.5 shrink-0 active:opacity-80"
        >
          <text class="i-lucide-share-2 w-3.5 h-3.5"></text>
          <text class="leading-none">分享给同学</text>
        </button>
      </view>
    </view>

    <!-- 错误状态（无数据时） -->
    <view v-else class="min-h-screen flex items-center justify-center p-8">
      <view class="flex flex-col items-center justify-center text-center">
        <text class="i-lucide-alert-circle text-danger w-11 h-11 mb-2.5"></text>
        <text class="text-fg font-medium text-sm">
          {{ loadError || '信息不存在或已被删除' }}
        </text>
        <view class="mt-5 flex items-center gap-3">
          <view
            v-if="!isNotFound && notificationId"
            class="px-4 py-2 bg-brand text-white rounded-xl text-xs font-medium active:opacity-90"
            @tap="fetchNotificationDetail"
          >
            重新加载
          </view>
          <view
            class="px-4 py-2 bg-surface-muted text-fg rounded-xl text-xs font-medium active:opacity-80"
            @tap="goBack"
          >
            返回
          </view>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup>
import { useThemePage } from '../../../composables/useThemePage'
import { useAuthStore } from '../../../stores/auth'
import { ref, computed, watch, onMounted } from 'vue'
import Taro, { useDidShow } from '@tarojs/taro'
import { notificationAPI } from '../../../api/notification'
import SkeletonDetail from '../../../components/SkeletonDetail.vue'
import { safeNavigateBack, getBatchSignedImageUrls } from '../../../utils/index'
import { trackImageRenderError } from '../../../utils/image'
import { markdownToBlocks, applyImageUrlMapToBlocks } from '../../../utils/markdown'

const ARTICLE_IMAGE_TTL = 6 * 60 * 60

const themeStore = useThemePage()
const authStore = useAuthStore()

const pageBackgroundColor = computed(() => {
  return themeStore.isDark ? themeStore.tokens.themeSurface : '#ffffff'
})

const pageStyle = computed(() => {
  const bg = pageBackgroundColor.value
  let style = themeStore.pageStyle || ''
  style = style.replace(/--theme-page:\s*[^;]+;?/g, `--theme-page: ${bg};`)
  style = style.replace(/background-color:\s*[^;]+;?/g, '')
  return `${style} background-color: ${bg};`
})

const hrGradientStyle = computed(() => {
  const color = themeStore.isDark ? 'rgba(137, 144, 179, 0.5)' : 'rgba(127, 142, 226, 0.5)'
  return `linear-gradient(to right, transparent, ${color}, transparent)`
})

const notificationId = ref('')
const isLoading = ref(true)
const loadError = ref('')
const isNotFound = ref(false)
const notification = ref(null)
const signedImageMap = ref({})

const parsedArticle = computed(() => {
  const imageUris = new Set()
  const blocks = markdownToBlocks(notification.value?.content, {}, {
    isDark: themeStore.isDark,
    deferUnsignedLocalImages: true,
    imageUris,
  })
  return { blocks, uris: [...imageUris] }
})

const contentBlocks = computed(() => {
  return applyImageUrlMapToBlocks(parsedArticle.value.blocks, signedImageMap.value)
})

const getTimeSlotStatus = (timeSlot) => {
  if (!timeSlot || !timeSlot.start_date) return 'upcoming'
  const now = new Date()
  const currentDate = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
  const currentTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`

  const startDate = timeSlot.start_date
  const endDate = timeSlot.end_date || timeSlot.start_date

  if (currentDate < startDate) return 'upcoming'
  if (currentDate > endDate) return 'ended'
  if (timeSlot.is_all_day) return 'active'

  const startTime = timeSlot.start_time || '00:00'
  const endTime = timeSlot.end_time || '23:59'

  if (startDate === endDate) {
    if (currentTime < startTime) return 'upcoming'
    if (currentTime > endTime) return 'ended'
    return 'active'
  }
  if (currentDate === startDate) return currentTime >= startTime ? 'active' : 'upcoming'
  if (currentDate === endDate) return currentTime <= endTime ? 'active' : 'ended'
  return 'active'
}

const scheduleTimeSlotViews = computed(() => {
  const slots = notification.value?.schedule?.time_slots
  if (!Array.isArray(slots)) return []

  return slots.map((timeSlot) => {
    const status = getTimeSlotStatus(timeSlot)
    if (status === 'active') {
      return {
        ...timeSlot,
        statusLabel: '进行中',
        cardClass: 'bg-success-soft border-success',
        titleClass: 'text-success',
        timeClass: 'text-success',
        badgeClass: 'bg-surface text-success',
        iconClass: 'i-lucide-play-circle',
      }
    }
    if (status === 'ended') {
      return {
        ...timeSlot,
        statusLabel: '已结束',
        cardClass: 'bg-surface border-line opacity-75',
        titleClass: 'text-fg-muted',
        timeClass: 'text-fg-subtle',
        badgeClass: 'bg-surface-muted text-fg-subtle',
        iconClass: 'i-lucide-check-circle-2',
      }
    }
    return {
      ...timeSlot,
      statusLabel: '未开始',
      cardClass: 'bg-surface border-line',
      titleClass: 'text-fg',
      timeClass: 'text-brand',
      badgeClass: 'bg-brand-soft text-brand',
      iconClass: 'i-lucide-clock',
    }
  })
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

const onImageError = (img) => {
  trackImageRenderError(img.rawHref, 'notifications')
}

const previewImage = (current) => {
  const urls = previewUrls.value
  if (!urls.length) return
  Taro.previewImage({
    current: current || urls[0],
    urls,
  })
}

const handleLinkTap = (e) => {
  const href = e?.href || e?.detail?.href || e?.detail?.node?.attrs?.href || ''
  if (!href) return

  Taro.setClipboardData({
    data: href,
    success: () => {
      Taro.showToast({ title: '链接已复制', icon: 'success' })
    },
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

onMounted(() => {
  const instance = Taro.getCurrentInstance()
  const params = instance.router?.params || {}
  notificationId.value = params.id || ''
  if (!notificationId.value) {
    isLoading.value = false
    isNotFound.value = true
    loadError.value = '信息不存在或已被删除'
    return
  }

  if (params.preloadData) {
    try {
      const preload = JSON.parse(decodeURIComponent(params.preloadData))
      if (String(preload?.id) === String(notificationId.value)) {
        notification.value = preload
      }
    } catch (error) {
      console.error('解析预加载数据失败:', error)
    }
  }

  if (authStore.isLoggedIn) {
    fetchNotificationDetail()
  } else {
    isLoading.value = false
  }
})

useDidShow(() => {
  if (
    authStore.isLoggedIn &&
    notificationId.value &&
    !isLoading.value &&
    !isNotFound.value &&
    (!notification.value || !notification.value.content)
  ) {
    fetchNotificationDetail()
  }
})

const fetchNotificationDetail = async () => {
  if (!notificationId.value) return
  isLoading.value = true
  loadError.value = ''
  isNotFound.value = false

  try {
    const detail = await notificationAPI.getNotificationDetail(notificationId.value, { silent: true })
    if (String(detail?.id) === String(notificationId.value)) {
      notification.value = detail
    }
  } catch (error) {
    console.error('获取信息详情失败:', error)
    const msg = error?.message || ''
    if (error?.statusCode === 404 || msg.includes('不存在') || msg.includes('未发布')) {
      isNotFound.value = true
      loadError.value = '信息不存在或已被删除'
    } else {
      loadError.value = '正文加载失败，请检查网络后重试'
    }
  } finally {
    isLoading.value = false
  }
}

const getStatusClass = (status) => {
  switch (status) {
    case 1: return 'bg-surface-muted text-fg-muted'
    case 2: return 'bg-warning-soft text-warning'
    case 3: return 'bg-success-soft text-success'
    case 4: return 'bg-danger-soft text-danger'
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
  let date = new Date(dateString)
  if (Number.isNaN(date.getTime())) {
    date = new Date(String(dateString).replace(/-/g, '/'))
  }
  if (Number.isNaN(date.getTime())) return ''
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')} ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
}

const goBack = () => {
  safeNavigateBack('/pages/notifications/index')
}

const goToLogin = () => {
  Taro.navigateTo({ url: '/pages/login/index' })
}

Taro.useShareAppMessage(() => ({
  title: notification.value?.title || '信息详情 - 江理一起来学',
  path: `/pages/notifications/detail/index?id=${notificationId.value}`,
}))

Taro.useShareTimeline(() => ({
  title: notification.value?.title || '信息详情 - 江理一起来学',
  query: notificationId.value ? `id=${notificationId.value}` : '',
}))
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

.share-btn {
  margin: 0;
  border: none;
  line-height: normal;
}

.share-btn::after {
  border: none;
}
</style>
