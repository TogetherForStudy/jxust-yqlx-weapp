<!-- eslint-disable vue/multi-word-component-names -->
<template>
  <page-meta
    :page-style="themeStore.pageStyle"
    :background-color="themeStore.nativeTheme.pageBg"
    :background-text-style="themeStore.nativeTheme.backgroundTextStyle"
  />
  <view class="min-h-screen bg-page text-fg" :class="[themeStore.rootClass]">
    <!-- 未登录引导 -->
    <view v-if="!authStore.isLoggedIn" class="min-h-screen flex items-center justify-center p-6">
      <view class="bg-surface rounded-2xl shadow-sm p-8 w-full text-center">
        <text class="i-lucide-file-text w-12 h-12 text-brand block mx-auto mb-3"></text>
        <text class="text-fg font-medium text-base block">登录后查看资料详情</text>
        <view
          @tap="goToLogin"
          class="mt-5 bg-brand text-white rounded-xl py-2.5 px-6 inline-flex items-center justify-center active:opacity-90"
        >
          <text class="i-lucide-log-in w-4 h-4 mr-1.5"></text>
          <text class="text-sm font-medium">立即登录</text>
        </view>
      </view>
    </view>

    <!-- 加载中 -->
    <view v-else-if="loading" class="min-h-screen flex flex-col items-center justify-center gap-2.5">
      <view class="w-6 h-6 border-2 border-brand border-t-transparent rounded-full animate-spin"></view>
      <text class="text-fg-muted text-sm">正在加载资料详情...</text>
    </view>

    <!-- 加载失败 / 不存在 -->
    <view v-else-if="!material" class="min-h-screen flex items-center justify-center p-6">
      <view class="bg-surface rounded-2xl shadow-sm p-8 w-full text-center">
        <text class="i-lucide-alert-circle w-11 h-11 text-danger block mx-auto mb-2.5"></text>
        <text class="text-fg font-medium text-sm block">{{ loadError || '资料不存在或已被移除' }}</text>
        <view class="mt-5 flex items-center justify-center gap-3">
          <view
            v-if="!isNotFound && md5"
            class="px-4 py-2 bg-brand text-white rounded-xl text-xs font-medium active:opacity-90"
            @tap="loadMaterialDetail"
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

    <!-- 资料详情主体 -->
    <view
      v-else
      class="p-4 flex flex-col gap-3"
      style="padding-bottom: calc(96px + env(safe-area-inset-bottom));"
    >
      <!-- 文件信息卡片 -->
      <view class="bg-surface rounded-2xl p-4 shadow-sm flex flex-col gap-3">
        <view class="flex items-start gap-3">
          <view
            :class="[
              'w-12 h-12 rounded-xl flex items-center justify-center shrink-0',
              fileVisual.boxClass
            ]"
          >
            <text :class="[fileVisual.icon, 'w-6 h-6']"></text>
          </view>
          <view class="flex-1 min-w-0 flex flex-col gap-1.5">
            <text class="text-fg font-bold text-base leading-snug break-all" :user-select="true">
              {{ material.file_name }}
            </text>
            <view class="flex items-center flex-wrap gap-2 text-xs text-fg-subtle tabular-nums">
              <view :class="['h-5 px-2 rounded-md text-xs font-medium flex items-center', fileVisual.badgeClass]">
                <text class="leading-none">{{ fileVisual.label }}</text>
              </view>
              <text>{{ formatFileSize(material.file_size) }}</text>
              <view
                v-if="material.is_recommended"
                class="h-5 px-2 bg-warning-soft text-warning rounded-md text-xs font-medium flex items-center gap-1"
              >
                <text class="i-lucide-star w-3 h-3"></text>
                <text class="leading-none">官方推荐</text>
              </view>
            </view>
          </view>
        </view>

        <!-- 分类路径 -->
        <view
          v-if="material.category_path"
          class="bg-surface-muted rounded-xl px-3 py-2.5 flex items-start gap-1.5"
        >
          <text class="i-lucide-folder-tree w-3.5 h-3.5 text-fg-subtle shrink-0 mt-0.5"></text>
          <text class="text-xs text-fg-muted leading-relaxed break-all flex-1 min-w-0" :user-select="true">
            {{ material.category_path }}
          </text>
        </view>

        <!-- 标签 -->
        <view v-if="tagList.length" class="flex flex-wrap gap-1.5">
          <text
            v-for="tag in tagList"
            :key="tag"
            class="text-xs px-2.5 py-1 bg-brand-soft text-brand rounded-full"
          >
            {{ tag }}
          </text>
        </view>
      </view>

      <!-- 描述信息 -->
      <view v-if="material.description" class="bg-surface rounded-2xl p-4 shadow-sm flex flex-col gap-2">
        <text class="text-fg font-semibold text-sm">资料说明</text>
        <text class="text-fg-muted text-sm leading-relaxed whitespace-pre-wrap break-all" :user-select="true">
          {{ material.description }}
        </text>
      </view>

      <!-- 外部链接 -->
      <view
        v-if="material.external_link"
        class="bg-surface rounded-2xl px-4 py-3.5 shadow-sm flex items-center justify-between gap-2 active:opacity-80"
        @tap="openExternalLink"
      >
        <view class="flex items-center gap-2 min-w-0">
          <text class="i-lucide-link text-brand w-4 h-4 shrink-0"></text>
          <text class="text-brand text-sm font-medium truncate">复制关联外部链接</text>
        </view>
        <text class="i-lucide-copy text-brand w-4 h-4 shrink-0"></text>
      </view>

      <!-- 统计信息 -->
      <view class="bg-surface rounded-2xl p-4 shadow-sm">
        <view class="grid grid-cols-3 gap-3">
          <view class="bg-surface-muted rounded-xl py-2.5 text-center flex flex-col gap-0.5">
            <text class="text-lg font-bold text-brand tabular-nums">{{ material.view_count || 0 }}</text>
            <text class="text-xs text-fg-subtle">查看</text>
          </view>
          <view class="bg-surface-muted rounded-xl py-2.5 text-center flex flex-col gap-0.5">
            <text class="text-lg font-bold text-success tabular-nums">{{ material.download_count || 0 }}</text>
            <text class="text-xs text-fg-subtle">下载</text>
          </view>
          <view class="bg-surface-muted rounded-xl py-2.5 text-center flex flex-col gap-0.5">
            <text class="text-lg font-bold text-warning tabular-nums">{{ material.total_hotness || 0 }}</text>
            <text class="text-xs text-fg-subtle">热度</text>
          </view>
        </view>
      </view>

      <!-- 评分区域 -->
      <view class="bg-surface rounded-2xl p-4 shadow-sm flex flex-col gap-3.5">
        <view class="flex items-center justify-between">
          <text class="text-fg font-semibold text-sm">资料评分</text>
          <text class="text-xs text-fg-subtle tabular-nums">{{ material.rating_count || 0 }} 人参与</text>
        </view>

        <!-- 平均评分 -->
        <view class="flex flex-col items-center gap-1.5 py-1">
          <text class="text-3xl font-bold text-warning tabular-nums">
            {{ material.rating ? material.rating.toFixed(1) : '暂无' }}
          </text>
          <view class="flex items-center gap-1">
            <text
              v-for="i in 5"
              :key="i"
              :class="i <= Math.round(material.rating || 0) ? 'text-warning' : 'text-fg-subtle opacity-40'"
              class="i-lucide-star w-4 h-4"
            ></text>
          </view>
        </view>

        <!-- 用户评分 -->
        <view class="pt-3 border-t border-line flex flex-col items-center">
          <view class="flex items-center justify-center gap-2">
            <view
              v-for="i in 5"
              :key="i"
              @tap="rateMaterial(i)"
              :class="[
                'w-10 h-10 rounded-xl flex items-center justify-center transition-colors active:opacity-75',
                i <= currentRating ? 'bg-warning-soft' : 'bg-surface-muted'
              ]"
            >
              <text
                :class="i <= currentRating ? 'text-warning' : 'text-fg-subtle'"
                class="i-lucide-star w-5 h-5"
              ></text>
            </view>
          </view>
        </view>
      </view>
    </view>

    <!-- 底部固定操作栏（分享 + 获取资料） -->
    <view
      v-if="authStore.isLoggedIn && material"
      class="fixed bottom-0 left-0 right-0 z-10 bg-surface border-t border-line px-4 pt-3"
      style="padding-bottom: calc(12px + env(safe-area-inset-bottom));"
    >
      <view class="flex items-center gap-2.5">
        <button
          open-type="share"
          class="detail-share-btn h-11 px-4 rounded-xl bg-surface-muted text-fg text-sm font-medium flex items-center justify-center gap-1.5 shrink-0 active:opacity-80"
        >
          <text class="i-lucide-share-2 w-4 h-4"></text>
          <text class="leading-none">分享</text>
        </button>

        <view
          class="flex-1 h-11 rounded-xl bg-brand text-white text-sm font-medium flex items-center justify-center gap-1.5 active:opacity-90"
          @tap="handleDownload"
        >
          <text class="i-lucide-download w-4 h-4"></text>
          <text class="leading-none">获取资料</text>
        </view>
      </view>
    </view>

    <AppModal v-if="showGuide && material" title="获取资料指引" @close="showGuide = false">
      <scroll-view :scroll-y="true" style="max-height: 55vh;">
        <view class="p-4 flex flex-col gap-3 text-sm leading-relaxed">
          <view>1. 在微信搜索并关注公众号<text class="text-brand font-semibold">「江理一起来学」</text><text class="text-fg-muted">（不是小程序客服）</text></view>
          <view>2. 在公众号对话框发送<text class="text-brand font-semibold">「资料」</text></view>
          <view>3. 打开回复中的网盘链接，按以下路径查找</view>
          <text class="bg-surface-muted rounded-xl p-3 break-all" :user-select="true">{{ getFullPathText() }}</text>
        </view>
      </scroll-view>
      <template #footer>
        <view class="flex-1 rounded-xl py-3 text-center text-sm bg-surface-muted" @tap="showGuide = false">我知道了</view>
        <view class="flex-1 rounded-xl py-3 text-center text-sm bg-brand text-white" @tap="copyMaterialPath">复制路径</view>
      </template>
    </AppModal>
  </view>
</template>

<script setup>
import { useThemePage } from '../../../composables/useThemePage'
import { ref, computed, onMounted } from 'vue'
import Taro, { useDidShow } from '@tarojs/taro'
import AppModal from '../../../components/AppModal.vue'
import { materialAPI } from '../../../api'
import { useAuthStore } from '../../../stores/auth'
import { safeNavigateBack } from '../../../utils/index'
import { formatFileSize, getFileVisual, splitMaterialTags } from '../../../utils/materialFile'

const themeStore = useThemePage()
const authStore = useAuthStore()

const md5 = ref('')
const material = ref(null)
const showGuide = ref(false)
const loading = ref(true)
const loadError = ref('')
const isNotFound = ref(false)
const userRating = ref(0)
const ratingSubmitting = ref(false)

const fileVisual = computed(() => getFileVisual(material.value?.file_name))
const tagList = computed(() => splitMaterialTags(material.value?.tags))
const currentRating = computed(() => userRating.value || material.value?.user_rating || 0)

onMounted(() => {
  const instance = Taro.getCurrentInstance()
  md5.value = instance.router?.params?.md5 || ''

  if (!md5.value) {
    loading.value = false
    isNotFound.value = true
    loadError.value = '资料参数无效'
    return
  }

  if (authStore.isLoggedIn) {
    loadMaterialDetail()
  } else {
    loading.value = false
  }
})

useDidShow(() => {
  if (authStore.isLoggedIn && md5.value && !loading.value && !material.value && !isNotFound.value) {
    loadMaterialDetail()
  }
})

const loadMaterialDetail = async () => {
  loading.value = true
  loadError.value = ''
  isNotFound.value = false
  try {
    const res = await materialAPI.getMaterialDetail(md5.value, { silent: true })
    material.value = res
    userRating.value = res?.user_rating || 0
  } catch (error) {
    console.error('加载资料详情失败:', error)
    const msg = error?.message || ''
    if (error?.statusCode === 404 || msg.includes('不存在')) {
      isNotFound.value = true
      loadError.value = '资料不存在或已被移除'
    } else {
      loadError.value = '资料详情加载失败，请检查网络后重试'
    }
  } finally {
    loading.value = false
  }
}

const refreshMaterialData = async (fieldsToUpdate = []) => {
  try {
    const res = await materialAPI.getMaterialDetail(md5.value, { silent: true })
    if (!res || !material.value) return

    if (fieldsToUpdate.length === 0) {
      material.value = res
      userRating.value = res.user_rating || 0
      return
    }

    fieldsToUpdate.forEach((field) => {
      if (res[field] !== undefined) {
        material.value[field] = res[field]
      }
    })

    if (fieldsToUpdate.includes('user_rating')) {
      userRating.value = res.user_rating || 0
    }
  } catch (error) {
    console.error('刷新数据失败:', error)
  }
}

const rateMaterial = async (rating) => {
  if (ratingSubmitting.value) return
  if (rating === currentRating.value) return

  const oldRating = userRating.value
  userRating.value = rating
  ratingSubmitting.value = true

  try {
    await materialAPI.rateMaterial(md5.value, { rating })
    Taro.showToast({
      title: `已评 ${rating} 星`,
      icon: 'success',
      duration: 1200,
    })
    setTimeout(() => {
      refreshMaterialData(['rating', 'rating_count', 'user_rating'])
    }, 300)
  } catch (error) {
    userRating.value = oldRating
    console.error('评分失败:', error)
  } finally {
    ratingSubmitting.value = false
  }
}

const getFullPathText = () => {
  if (!material.value) return ''
  return `${material.value.category_path || '根目录'} > ${material.value.file_name}`
}

const copyMaterialPath = () => {
  const fullPath = getFullPathText()
  if (!fullPath) return
  showGuide.value = false
  Taro.setClipboardData({
    data: fullPath,
    success: () => {
      Taro.showToast({ title: '已复制资料路径', icon: 'none' })
    },
  })
}

const handleDownload = async () => {
  if (!material.value) return

  // 静默记录下载统计，不阻塞用户查看获取指引
  materialAPI.downloadMaterial(md5.value, { silent: true })
    .then(() => {
      refreshMaterialData(['download_count', 'view_count', 'total_hotness'])
    })
    .catch((error) => {
      console.warn('下载记录失败:', error)
    })

  showGuide.value = true
}

const openExternalLink = () => {
  if (!material.value?.external_link) return
  Taro.setClipboardData({
    data: material.value.external_link,
    success: () => {
      Taro.showToast({ title: '已复制链接', icon: 'success' })
    },
  })
}

const goBack = () => {
  safeNavigateBack('/pages/materials/index')
}

const goToLogin = () => {
  Taro.navigateTo({ url: '/pages/login/index' })
}

Taro.useShareAppMessage(() => ({
  title: material.value?.file_name ? `${material.value.file_name} - 资料库` : '资料详情 - 江理一起来学',
  path: `/pages/materials/detail/index?md5=${md5.value}`,
}))

Taro.useShareTimeline(() => ({
  title: material.value?.file_name ? `${material.value.file_name} - 资料库` : '资料详情 - 江理一起来学',
  query: md5.value ? `md5=${md5.value}` : '',
}))
</script>

<style>
.detail-share-btn {
  margin: 0;
  border: none;
  line-height: normal;
}

.detail-share-btn::after {
  border: none;
}
</style>
