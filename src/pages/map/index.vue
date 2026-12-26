<template>
  <page-meta
    :page-style="themeStore.pageStyle"
    :background-color="themeStore.nativeTheme.pageBg"
    :background-text-style="themeStore.nativeTheme.backgroundTextStyle"
  />
  <view class="h-screen bg-page flex flex-col text-fg" :class="[themeStore.rootClass]">
    <!-- 未登录引导（从分享链接直达时避免直接报错） -->
    <view v-if="!authStore.isLoggedIn" class="flex-1 flex items-center justify-center p-6">
      <view class="bg-surface rounded-2xl shadow-sm p-8 w-full text-center">
        <text class="i-lucide-map w-12 h-12 text-brand block mx-auto mb-3"></text>
        <text class="text-fg font-medium text-base block">登录后查看校园地图</text>
        <text class="text-fg-subtle text-xs mt-1.5 block">支持各校区平面导览高清缩放查看</text>
        <view
          @tap="goToLogin"
          class="mt-5 bg-brand text-white rounded-xl py-2.5 px-6 inline-flex items-center justify-center active:opacity-90"
        >
          <text class="i-lucide-log-in w-4 h-4 mr-1.5"></text>
          <text class="text-sm font-medium">立即登录</text>
        </view>
      </view>
    </view>

    <template v-else>
      <!-- 顶部校区切换栏 -->
      <view class="relative z-10 bg-surface px-4 py-2.5 border-b border-line shadow-xs shrink-0">
        <view class="grid grid-cols-4 gap-1 bg-surface-muted p-1 rounded-xl">
          <view
            v-for="campus in campusList"
            :key="campus.key"
            @tap="selectCampus(campus)"
            :class="[
              'h-8 rounded-lg flex items-center justify-center text-xs transition-colors',
              activeKey === campus.key
                ? 'bg-surface text-brand font-semibold shadow-xs'
                : 'text-fg-muted font-medium'
            ]"
          >
            <text class="leading-none">{{ campus.name }}</text>
          </view>
        </view>
      </view>

      <!-- 主内容滚动区 -->
      <scroll-view :scroll-y="true" class="flex-1 h-[1px]">
        <view
          class="p-4 flex flex-col gap-3.5"
          style="padding-bottom: calc(20px + env(safe-area-inset-bottom));"
        >
          <!-- 地图展示卡片 -->
          <view class="bg-surface rounded-2xl shadow-sm overflow-hidden">
            <!-- 卡片头部 -->
            <view class="px-4 pt-3.5 pb-2.5 flex items-center gap-1.5">
              <text class="i-lucide-map w-4 h-4 text-brand shrink-0"></text>
              <text class="text-base font-semibold text-fg truncate">
                {{ currentCampus.name }}平面导览
              </text>
            </view>

            <!-- 地图画布区 -->
            <view class="px-3 pb-3">
              <!-- 加载中 -->
              <view
                v-if="currentCampus.loading"
                class="h-56 rounded-xl bg-page flex flex-col items-center justify-center gap-2.5"
              >
                <view class="w-6 h-6 border-2 border-brand border-t-transparent rounded-full animate-spin"></view>
                <text class="text-xs text-fg-muted">正在加载{{ currentCampus.name }}地图...</text>
              </view>

              <!-- 错误态 -->
              <view
                v-else-if="currentCampus.error"
                class="py-12 px-6 rounded-xl bg-page text-center"
              >
                <text class="i-lucide-image-off w-10 h-10 text-danger block mx-auto mb-2.5"></text>
                <text class="text-danger text-sm block">{{ currentCampus.error }}</text>
                <view
                  @tap="reloadCampusMap(currentCampus)"
                  class="mt-4 inline-flex items-center gap-1.5 bg-brand text-white px-4 py-2 rounded-lg text-xs font-medium active:opacity-90"
                >
                  <text class="i-lucide-refresh-cw w-3.5 h-3.5"></text>
                  <text>重新加载</text>
                </view>
              </view>

              <!-- 地图图片 -->
              <view
                v-else-if="currentCampus.imageUrl"
                @tap="previewCurrentMap"
                class="rounded-xl overflow-hidden bg-page active:opacity-95"
              >
                <image
                  :src="currentCampus.imageUrl"
                  mode="widthFix"
                  class="w-full block"
                  @error="(e) => onImageError(currentCampus, e)"
                />
              </view>

              <!-- 无数据态 -->
              <view
                v-else
                class="py-12 px-6 rounded-xl bg-page text-center"
              >
                <text class="text-fg-muted text-sm">暂无地图数据</text>
              </view>
            </view>

            <!-- 地图快捷操作栏 -->
            <view
              v-if="currentCampus.imageUrl && !currentCampus.loading && !currentCampus.error"
              class="px-3 pb-3.5"
            >
              <view
                @tap="previewCurrentMap"
                class="w-full h-10 rounded-xl bg-brand text-white flex items-center justify-center gap-1.5 active:opacity-90"
              >
                <text class="i-lucide-maximize-2 w-4 h-4"></text>
                <text class="text-sm font-medium leading-none">全屏高清查看</text>
              </view>
            </view>
          </view>

          <!-- 当前校区地址信息卡 -->
          <view class="bg-surface rounded-2xl px-4 py-3.5 shadow-sm">
            <view class="flex items-center justify-between gap-2">
              <view class="flex items-center gap-1.5">
                <text class="i-lucide-map-pin w-4 h-4 text-brand shrink-0"></text>
                <text class="text-base font-semibold text-fg">校区地址</text>
              </view>
              <view
                @tap="copyAddress(currentCampus.address)"
                class="flex items-center gap-1 px-2.5 h-7 rounded-full bg-brand-soft text-brand active:opacity-75 shrink-0"
              >
                <text class="i-lucide-copy w-3.5 h-3.5"></text>
                <text class="text-xs font-medium leading-none">复制地址</text>
              </view>
            </view>

            <text class="text-sm text-fg-muted leading-relaxed block mt-2">
              {{ currentCampus.address }}
            </text>

            <view class="mt-2.5 flex items-center justify-between gap-2">
              <text class="text-xs text-fg-subtle tabular-nums">
                邮编 {{ currentCampus.zipCode }}
              </text>
              <view
                @tap="goToAddressPage"
                class="flex items-center text-brand active:opacity-70"
              >
                <text class="text-xs font-medium">查看全部校区地址</text>
                <text class="i-lucide-chevron-right w-3.5 h-3.5 ml-0.5"></text>
              </view>
            </view>
          </view>

          <view class="text-xs text-fg-subtle text-center pt-1 pb-1">
            地图来源：江西理工大学
          </view>
        </view>
      </scroll-view>
    </template>
  </view>
</template>

<script setup>
import { useThemePage } from '../../composables/useThemePage'
import { useAuthStore } from '../../stores/auth'
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import Taro from '@tarojs/taro'
import { getSignedImageUrl, clearImageCache } from '../../utils/index.js'
import { loadPageImages, PAGE_IMAGE_FIELD, pickImageUri } from '../../utils/pageImages.js'

defineOptions({
  name: 'CampusMapPage'
})

const themeStore = useThemePage()
const authStore = useAuthStore()

const LAST_CAMPUS_KEY = 'map_last_campus'

const campusList = ref([
  {
    key: PAGE_IMAGE_FIELD.mapSjdy,
    name: '三江东园',
    address: '江西省赣州市客家大道1958号江西理工大学三江校区(东园)',
    zipCode: '341000',
    loading: false,
    error: '',
    uri: '',
    imageUrl: ''
  },
  {
    key: PAGE_IMAGE_FIELD.mapSjxy,
    name: '三江西园',
    address: '江西省赣州市南康区唐江镇唐凤大道南侧江西理工大学三江校区(西园)',
    zipCode: '341000',
    loading: false,
    error: '',
    uri: '',
    imageUrl: ''
  },
  {
    key: PAGE_IMAGE_FIELD.mapHqxq,
    name: '红旗校区',
    address: '江西省赣州市红旗大道86号江西理工大学红旗校区',
    zipCode: '341000',
    loading: false,
    error: '',
    uri: '',
    imageUrl: ''
  },
  {
    key: PAGE_IMAGE_FIELD.mapNcxq,
    name: '南昌校区',
    address: '江西省南昌市昌北开发区双港东大街1180号江西理工大学南昌校区',
    zipCode: '330013',
    loading: false,
    error: '',
    uri: '',
    imageUrl: ''
  }
])

const activeKey = ref(PAGE_IMAGE_FIELD.mapSjdy)

const currentCampus = computed(() => (
  campusList.value.find((item) => item.key === activeKey.value) || campusList.value[0]
))

let isMounted = true
onBeforeUnmount(() => { isMounted = false })

const resolveInitialCampusKey = () => {
  const instance = Taro.getCurrentInstance()
  const paramKey = instance.router?.params?.campus
    ? decodeURIComponent(instance.router.params.campus).trim()
    : ''
  if (paramKey && campusList.value.some((item) => item.key === paramKey)) {
    return paramKey
  }
  try {
    const saved = Taro.getStorageSync(LAST_CAMPUS_KEY)
    if (saved && campusList.value.some((item) => item.key === saved)) {
      return saved
    }
  } catch (err) {
    console.warn('读取上次查看校区失败:', err)
  }
  return PAGE_IMAGE_FIELD.mapSjdy
}

const loadCampusMap = async (campus, { forceRefresh = false } = {}) => {
  if (!authStore.isLoggedIn || !campus) return
  try {
    campus.loading = true
    campus.error = ''

    const images = await loadPageImages()
    if (!isMounted) return

    const uri = pickImageUri(images, campus.key)
    if (!uri) {
      campus.error = `未获取到${campus.name}地图数据`
      return
    }
    campus.uri = uri

    if (forceRefresh) {
      await clearImageCache(uri, true)
      if (!isMounted) return
    }

    const signedUrl = await getSignedImageUrl(uri)
    if (!isMounted) return
    campus.imageUrl = signedUrl
  } catch (err) {
    if (!isMounted) return
    console.error(`获取${campus.name}地图失败:`, err)
    if (err.message?.includes('图片路径不能为空') || err.message?.includes('图片配置无效')) {
      campus.error = '地图配置无效'
    } else if (err.message?.includes('获取图片签名失败')) {
      campus.error = '地图访问授权失败，请稍后重试'
    } else {
      campus.error = '获取地图失败，请稍后重试'
    }
  } finally {
    if (isMounted) campus.loading = false
  }
}

const selectCampus = (campus) => {
  if (activeKey.value === campus.key) return
  activeKey.value = campus.key
  try {
    Taro.setStorageSync(LAST_CAMPUS_KEY, campus.key)
  } catch (err) {
    console.warn('保存校区选择失败:', err)
  }
  if (!campus.imageUrl && !campus.loading) {
    loadCampusMap(campus)
  }
}

const reloadCampusMap = (campus) => {
  campus.imageUrl = ''
  campus.error = ''
  loadCampusMap(campus, { forceRefresh: true })
}

const onImageError = (campus, e) => {
  console.error(`${campus.name}地图显示失败:`, e)
  campus.error = '地图显示失败，请重试'
  campus.loading = false
}

const previewCurrentMap = () => {
  const currentUrl = currentCampus.value?.imageUrl
  if (!currentUrl) return

  const urls = campusList.value
    .map((item) => item.imageUrl)
    .filter(Boolean)

  Taro.previewImage({
    urls: urls.length > 0 ? urls : [currentUrl],
    current: currentUrl
  }).catch((err) => {
    console.error('预览地图失败:', err)
    Taro.showToast({
      title: '预览失败',
      icon: 'none',
      duration: 1500
    })
  })
}

const copyAddress = (address) => {
  if (!address) return
  Taro.setClipboardData({
    data: address,
    success: () => {
      Taro.showToast({
        title: '地址已复制',
        icon: 'success',
        duration: 1500
      })
    }
  })
}

const goToAddressPage = () => {
  Taro.navigateTo({ url: '/pages/address/index' })
}

const goToLogin = () => {
  Taro.navigateTo({ url: '/pages/login/index' })
}

onMounted(() => {
  activeKey.value = resolveInitialCampusKey()
  if (authStore.isLoggedIn) {
    loadCampusMap(currentCampus.value)
  }
})

Taro.useDidShow(() => {
  if (authStore.isLoggedIn && !currentCampus.value.imageUrl && !currentCampus.value.loading && !currentCampus.value.error) {
    loadCampusMap(currentCampus.value)
  }
})

Taro.useShareAppMessage(() => ({
  title: `${currentCampus.value.name}校园地图 - 江理一起来学`,
  path: `/pages/map/index?campus=${encodeURIComponent(currentCampus.value.key)}`
}))

Taro.useShareTimeline(() => ({
  title: `${currentCampus.value.name}校园地图 - 江理一起来学`,
  query: `campus=${encodeURIComponent(currentCampus.value.key)}`
}))
</script>

