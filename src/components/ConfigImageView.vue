<template>
  <view
    class="min-h-screen bg-page text-fg"
    :class="[themeStore.rootClass]"
    style="padding-bottom: calc(20px + env(safe-area-inset-bottom));"
  >
    <!-- 未登录引导（从分享链接直达时避免直接报错） -->
    <view v-if="!authStore.isLoggedIn" class="min-h-screen flex items-center justify-center p-6">
      <view class="bg-surface rounded-2xl shadow-sm p-8 w-full text-center">
        <text :class="[icon, 'w-12 h-12 text-brand block mx-auto mb-3']"></text>
        <text class="text-fg font-medium text-base block">{{ loginTitle }}</text>
        <text class="text-fg-subtle text-xs mt-1.5 block">{{ loginSubtitle }}</text>
        <view
          @tap="goToLogin"
          class="mt-5 bg-brand text-white rounded-xl py-2.5 px-6 inline-flex items-center justify-center active:opacity-90"
        >
          <text class="i-lucide-log-in w-4 h-4 mr-1.5"></text>
          <text class="text-sm font-medium">立即登录</text>
        </view>
      </view>
    </view>

    <!-- 主内容区 -->
    <view v-else class="p-4 flex flex-col gap-3.5">
      <slot name="header" />

      <!-- 图片展示卡片 -->
      <view class="bg-surface rounded-2xl shadow-sm overflow-hidden">
        <view v-if="title" class="px-4 pt-3.5 pb-2.5 flex items-center gap-1.5">
          <text :class="[icon, 'w-4 h-4 text-brand shrink-0']"></text>
          <text class="text-base font-semibold text-fg truncate">{{ title }}</text>
        </view>

        <view :class="title ? 'px-3 pb-3' : 'p-3'">
          <!-- 加载中 -->
          <view
            v-if="loading"
            class="h-56 rounded-xl bg-page flex flex-col items-center justify-center gap-2.5"
          >
            <view class="w-6 h-6 border-2 border-brand border-t-transparent rounded-full animate-spin"></view>
            <text class="text-xs text-fg-muted">正在加载图片...</text>
          </view>

          <!-- 加载失败 -->
          <view
            v-else-if="error"
            class="py-12 px-6 rounded-xl bg-page text-center"
          >
            <text class="i-lucide-image-off w-10 h-10 text-danger block mx-auto mb-2.5"></text>
            <text class="text-danger text-sm block">{{ error }}</text>
            <view
              @tap="reloadImage"
              class="mt-4 inline-flex items-center gap-1.5 bg-brand text-white px-4 py-2 rounded-lg text-xs font-medium active:opacity-90"
            >
              <text class="i-lucide-refresh-cw w-3.5 h-3.5"></text>
              <text>重新加载</text>
            </view>
          </view>

          <!-- 图片展示 -->
          <view
            v-else-if="imageUrl"
            @tap="previewImage"
            class="rounded-xl overflow-hidden bg-page active:opacity-95"
          >
            <image
              :src="imageUrl"
              mode="widthFix"
              class="w-full block"
              @error="onImageError"
            />
          </view>

          <!-- 无数据 -->
          <view v-else class="py-12 px-6 rounded-xl bg-page text-center">
            <text class="text-fg-muted text-sm">暂无图片数据</text>
          </view>
        </view>

        <!-- 高清预览操作栏 -->
        <view
          v-if="imageUrl && !loading && !error"
          class="px-3 pb-3.5"
        >
          <view
            @tap="previewImage"
            class="w-full h-10 rounded-xl bg-brand text-white flex items-center justify-center gap-1.5 active:opacity-90"
          >
            <text class="i-lucide-maximize-2 w-4 h-4"></text>
            <text class="text-sm font-medium leading-none">全屏高清查看</text>
          </view>
        </view>
      </view>

      <slot name="footer" />

      <view v-if="footnote" class="text-xs text-fg-subtle text-center pt-1 pb-1">
        {{ footnote }}
      </view>
    </view>
  </view>
</template>

<script setup>
import { useThemePage } from '../composables/useThemePage'
import { useAuthStore } from '../stores/auth'
import { onBeforeUnmount, onMounted, ref } from 'vue'
import Taro from '@tarojs/taro'
import { clearImageCache, getSignedImageUrl } from '../utils/index.js'
import { getPageImageUri } from '../utils/pageImages.js'

const props = defineProps({
  field: {
    type: String,
    required: true,
  },
  title: {
    type: String,
    default: '',
  },
  icon: {
    type: String,
    default: 'i-lucide-image',
  },
  loginTitle: {
    type: String,
    default: '登录后查看内容',
  },
  loginSubtitle: {
    type: String,
    default: '支持全屏高清缩放查看',
  },
  footnote: {
    type: String,
    default: '',
  },
})

const themeStore = useThemePage()
const authStore = useAuthStore()

const loading = ref(true)
const error = ref('')
const imageUrl = ref('')
let lastUri = ''
let isMounted = true

onBeforeUnmount(() => {
  isMounted = false
})

const loadImage = async ({ forceRefresh = false } = {}) => {
  if (!authStore.isLoggedIn) {
    loading.value = false
    return
  }
  try {
    loading.value = true
    error.value = ''

    const uri = await getPageImageUri(props.field)
    if (!isMounted) return
    if (!uri) {
      error.value = '未获取到图片地址'
      return
    }
    lastUri = uri

    if (forceRefresh) {
      await clearImageCache(uri, true)
      if (!isMounted) return
    }

    const signed = await getSignedImageUrl(uri)
    if (!isMounted) return
    imageUrl.value = signed
  } catch (err) {
    if (!isMounted) return
    console.error('获取图片失败:', err)
    if (err.message?.includes('图片路径不能为空') || err.message?.includes('图片配置无效')) {
      error.value = '图片配置无效'
    } else if (err.message?.includes('获取图片签名失败')) {
      error.value = '图片访问授权失败，请稍后重试'
    } else {
      error.value = '获取图片失败，请稍后重试'
    }
  } finally {
    if (isMounted) loading.value = false
  }
}

const reloadImage = () => {
  imageUrl.value = ''
  error.value = ''
  loadImage({ forceRefresh: Boolean(lastUri) })
}

const onImageError = (e) => {
  console.error('图片加载失败:', e)
  error.value = '图片显示失败，请重试'
  loading.value = false
}

const previewImage = () => {
  if (!imageUrl.value) return

  Taro.previewImage({
    urls: [imageUrl.value],
    current: imageUrl.value,
  }).catch((err) => {
    console.error('预览图片失败:', err)
    Taro.showToast({
      title: '预览失败',
      icon: 'none',
      duration: 1500,
    })
  })
}

const goToLogin = () => {
  Taro.navigateTo({ url: '/pages/login/index' })
}

onMounted(() => {
  loadImage()
})

Taro.useDidShow(() => {
  if (authStore.isLoggedIn && !imageUrl.value && !loading.value && !error.value) {
    loadImage()
  }
})
</script>
