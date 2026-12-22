<template>
  <view class="min-h-screen bg-page p-4 text-fg" :class="[themeStore.rootClass]">
    <view v-if="loading" class="flex items-center justify-center mt-20">
      <view class="text-center">
        <text class="text-fg-muted">正在加载图片...</text>
      </view>
    </view>

    <view v-else-if="error" class="flex items-center justify-center mt-20">
      <view class="text-center">
        <text class="text-danger mb-2 block">{{ error }}</text>
        <button
          @tap="loadImage"
          class="bg-brand text-white px-4 py-2 rounded-lg text-sm"
        >
          重新加载
        </button>
      </view>
    </view>

    <view v-else-if="imageUrl" class="flex items-center justify-center">
      <view class="w-full max-w-lg">
        <image
          :src="imageUrl"
          mode="widthFix"
          class="w-full rounded-lg shadow-lg active:scale-95 transition-transform duration-200"
          @error="onImageError"
          @tap="previewImage"
        />
        <text class="text-xs text-fg-muted text-center mt-2 block">点击图片预览</text>
      </view>
    </view>

    <view v-else class="flex items-center justify-center mt-20">
      <view class="text-center">
        <text class="text-fg-muted">暂无图片数据</text>
      </view>
    </view>
  </view>
</template>

<script setup>
import { useThemePage } from '../composables/useThemePage'
import { onMounted, ref } from 'vue'
import Taro from '@tarojs/taro'
import { getSignedImageUrl } from '../utils/index.js'
import { getPageImageUri } from '../utils/pageImages.js'

const props = defineProps({
  field: {
    type: String,
    required: true,
  },
})

const themeStore = useThemePage()

const loading = ref(true)
const error = ref('')
const imageUrl = ref('')

const loadImage = async () => {
  try {
    loading.value = true
    error.value = ''

    const uri = await getPageImageUri(props.field)
    if (!uri) {
      error.value = '未获取到图片地址'
      return
    }

    imageUrl.value = await getSignedImageUrl(uri)
  } catch (err) {
    console.error('获取图片失败:', err)
    if (err.message?.includes('图片路径不能为空') || err.message?.includes('图片配置无效')) {
      error.value = '图片配置无效'
    } else if (err.message?.includes('获取图片签名失败')) {
      error.value = '图片访问授权失败，请稍后重试'
    } else {
      error.value = '获取图片失败，请稍后重试'
    }
  } finally {
    loading.value = false
  }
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
      icon: 'error',
      duration: 2000,
    })
  })
}

onMounted(() => {
  loadImage()
})
</script>
