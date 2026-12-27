<!-- eslint-disable vue/multi-word-component-names -->
<template>
  <page-meta
    :page-style="themeStore.pageStyle"
    :background-color="themeStore.nativeTheme.pageBg"
    :background-text-style="themeStore.nativeTheme.backgroundTextStyle"
  />
  <view class="h-screen bg-page flex flex-col text-fg" :class="[themeStore.rootClass]">
    <!-- 未登录引导 -->
    <view v-if="!authStore.isLoggedIn" class="flex-1 flex items-center justify-center p-6">
      <view class="bg-surface rounded-2xl shadow-sm p-8 w-full text-center">
        <text class="i-lucide-folder-open w-12 h-12 text-brand block mx-auto mb-3"></text>
        <text class="text-fg font-medium text-base block">登录后查看资料库</text>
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
      <!-- 顶部固定栏：搜索框 + 面包屑 / 搜索结果状态 -->
      <view class="relative z-10 bg-surface px-4 pt-3 pb-2.5 border-b border-line shadow-xs shrink-0 flex flex-col gap-2.5">
        <!-- 搜索行 -->
        <view class="flex items-center gap-2">
          <view class="flex-1 min-w-0 flex items-center gap-2 bg-surface-muted rounded-lg px-3 h-10">
            <text class="i-lucide-search text-fg-subtle w-4 h-4 shrink-0"></text>
            <input
              v-model="searchKeywords"
              class="flex-1 min-w-0 bg-transparent text-sm outline-none h-full"
              placeholder="搜索课程、真题或资料名称"
              confirm-type="search"
              @focus="handleSearchFocus"
              @input="onSearchInput"
              @confirm="handleSearch"
            />
            <view
              v-if="searchKeywords"
              class="flex h-full items-center px-1 active:opacity-60"
              @tap="clearInputOnly"
            >
              <text class="i-lucide-x text-fg-subtle w-4 h-4"></text>
            </view>
            <view
              class="flex h-full items-center pl-2.5 border-l border-line active:opacity-60"
              @tap="handleSearch"
            >
              <text class="text-brand text-sm font-medium leading-none">搜索</text>
            </view>
          </view>

          <!-- 聚焦搜索面板时随时可退出 -->
          <view
            v-if="searchFocused"
            class="shrink-0 h-10 px-1.5 flex items-center text-sm text-fg-muted active:opacity-60"
            @tap="exitSearchMode"
          >
            <text class="leading-none">取消</text>
          </view>
        </view>

        <!-- 面包屑 + 排序（非搜索态） -->
        <view v-if="!isSearchMode && !searchFocused" class="flex items-center justify-between gap-2">
          <view v-if="breadcrumb.length > 0" class="flex-1 min-w-0 overflow-hidden">
            <scroll-view
              :scroll-x="true"
              :scroll-left="breadcrumbScrollLeft"
              :enhanced="true"
              :show-scrollbar="false"
              class="text-xs whitespace-nowrap"
            >
              <view class="inline-flex items-center gap-1.5 py-0.5">
                <text
                  class="text-brand shrink-0"
                  @tap="navigateToRoot"
                >
                  资料库
                </text>
                <template v-for="(item, index) in breadcrumb" :key="item.id">
                  <text class="text-fg-subtle shrink-0">/</text>
                  <text
                    :class="index === breadcrumb.length - 1 ? 'text-fg font-medium' : 'text-brand'"
                    class="shrink-0"
                    @tap="navigateToBreadcrumb(index)"
                  >
                    {{ item.name }}
                  </text>
                </template>
              </view>
            </scroll-view>
          </view>
          <view v-else class="flex-1"></view>

          <view
            class="h-7 px-2.5 rounded-lg bg-surface-muted flex items-center gap-1 text-xs text-fg-muted shrink-0 active:opacity-75"
            @tap="toggleSort"
          >
            <text class="i-lucide-arrow-up-down w-3.5 h-3.5 shrink-0"></text>
            <text class="leading-none">{{ sortBy === 'hotness' ? '按热度' : '按时间' }}</text>
          </view>
        </view>

        <!-- 搜索结果状态条 -->
        <view
          v-else-if="isSearchMode && !searchFocused"
          class="flex items-center justify-between gap-2 text-xs"
        >
          <view class="min-w-0 flex-1 text-fg-muted truncate">
            <text v-if="loading">搜索中...</text>
            <text v-else-if="loadError">搜索失败</text>
            <text v-else>
              共找到 <text class="text-brand font-medium tabular-nums">{{ searchTotal }}</text> 份资料
            </text>
          </view>
          <view
            class="shrink-0 h-6 px-2 rounded-md text-brand flex items-center active:bg-surface-muted"
            @tap="clearSearch"
          >
            <text class="leading-none">返回目录</text>
          </view>
        </view>
      </view>

      <!-- 搜索发现面板（历史搜索 + 大家都在搜 + 资料热榜） -->
      <scroll-view
        v-if="searchFocused"
        :scroll-y="true"
        :enhanced="true"
        :show-scrollbar="false"
        class="flex-1 h-[1px] bg-page"
      >
        <view
          class="p-4 flex flex-col gap-3"
          style="padding-bottom: calc(20px + env(safe-area-inset-bottom));"
        >
          <!-- 搜索记录 -->
          <view v-if="searchHistory.length" class="bg-surface rounded-2xl p-4 shadow-sm flex flex-col gap-3">
            <view class="flex items-center justify-between">
              <view class="flex items-center gap-1.5">
                <text class="i-lucide-clock w-4 h-4 text-fg-subtle"></text>
                <text class="text-fg font-semibold text-base">搜索记录</text>
              </view>
              <view
                class="px-2 py-0.5 rounded text-xs text-fg-subtle active:bg-surface-muted"
                @tap="clearSearchHistory"
              >
                清空
              </view>
            </view>

            <view class="flex flex-wrap gap-2">
              <view
                v-for="(keyword, index) in searchHistory"
                :key="index"
                class="flex items-center gap-1 text-xs px-3 py-1.5 bg-surface-muted text-fg rounded-full active:bg-line"
                @tap="quickSearch(keyword)"
              >
                <text>{{ keyword }}</text>
              </view>
            </view>
          </view>

          <!-- 大家都在搜（热门搜索词） -->
          <view v-if="hotWords.length" class="bg-surface rounded-2xl p-4 shadow-sm flex flex-col gap-3">
            <view class="flex items-center gap-1.5">
              <text class="i-lucide-flame w-4 h-4 text-danger"></text>
              <text class="text-fg font-semibold text-base">大家都在搜</text>
            </view>
            <view class="flex flex-wrap gap-2">
              <view
                v-for="word in hotWords"
                :key="word.keywords"
                class="text-xs px-3 py-1.5 bg-brand-soft text-brand rounded-full active:opacity-80"
                @tap="quickSearch(word.keywords)"
              >
                {{ word.keywords }}
              </view>
            </view>
          </view>

          <!-- 资料热榜 -->
          <view class="bg-surface rounded-2xl shadow-sm overflow-hidden">
            <view class="px-4 pt-3.5 pb-2.5 flex items-center justify-between gap-2 border-b border-line">
              <view class="flex items-center gap-1.5">
                <text class="i-lucide-trending-up w-4 h-4 text-brand"></text>
                <text class="text-fg font-semibold text-base">热门资料榜</text>
              </view>
              <view class="flex items-center bg-surface-muted rounded-lg p-0.5">
                <view
                  :class="[
                    'h-7 px-3 rounded-md text-xs flex items-center transition-colors',
                    hotRankType === 0 ? 'bg-surface text-brand font-medium shadow-xs' : 'text-fg-muted'
                  ]"
                  @tap="switchHotRankType(0)"
                >
                  <text class="leading-none">总榜</text>
                </view>
                <view
                  :class="[
                    'h-7 px-3 rounded-md text-xs flex items-center transition-colors',
                    hotRankType === 7 ? 'bg-surface text-brand font-medium shadow-xs' : 'text-fg-muted'
                  ]"
                  @tap="switchHotRankType(7)"
                >
                  <text class="leading-none">近七天</text>
                </view>
              </view>
            </view>

            <!-- 热榜加载中 -->
            <view v-if="hotRankLoading" class="py-12 text-center">
              <view class="w-5 h-5 border-2 border-brand border-t-transparent rounded-full animate-spin mx-auto mb-2"></view>
              <text class="text-fg-subtle text-xs">正在加载热榜...</text>
            </view>

            <!-- 热榜加载失败 -->
            <view v-else-if="hotRankError" class="py-10 px-6 text-center">
              <text class="text-fg-muted text-xs block">{{ hotRankError }}</text>
              <view
                class="mt-3 inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-brand-soft text-brand text-xs font-medium active:opacity-80"
                @tap="loadHotRankMaterials(hotRankType)"
              >
                <text class="i-lucide-refresh-cw w-3 h-3"></text>
                <text>重试</text>
              </view>
            </view>

            <!-- 热榜列表 -->
            <view v-else-if="hotRankMaterials.length">
              <view
                v-for="(item, index) in hotRankMaterials"
                :key="item.md5"
                class="px-4 py-3 border-b border-line last:border-b-0 active:bg-page"
                @tap="enterMaterial(item)"
              >
                <view class="flex items-start gap-3">
                  <view
                    :class="[
                      'w-6 h-6 mt-0.5 flex items-center justify-center text-xs font-bold shrink-0 rounded-md tabular-nums',
                      index === 0
                        ? 'bg-danger text-white'
                        : index === 1
                          ? 'bg-warning text-white'
                          : index === 2
                            ? 'bg-brand text-white'
                            : 'bg-surface-muted text-fg-subtle',
                    ]"
                  >
                    {{ index + 1 }}
                  </view>
                  <view class="flex-1 min-w-0 flex flex-col gap-1">
                    <text class="text-fg font-medium text-base leading-snug break-all">
                      {{ item.file_name }}
                    </text>
                    <view class="flex items-center flex-wrap gap-x-2.5 gap-y-1 text-xs text-fg-subtle tabular-nums">
                      <view
                        :class="['py-0.5 px-1.5 rounded text-xs flex items-center', item.visual.badgeClass]"
                      >
                        <text class="leading-none">{{ item.visual.label }}</text>
                      </view>
                      <text>热度 {{ hotRankType === 0 ? item.total_hotness : item.period_hotness || 0 }}</text>
                      <text>{{ item.download_count || 0 }} 下载</text>
                    </view>
                    <view v-if="item.tagList.length" class="flex flex-wrap gap-1 pt-0.5">
                      <text
                        v-for="tag in item.tagList.slice(0, 3)"
                        :key="tag"
                        class="text-xs px-2 py-0.5 bg-surface-muted text-fg-muted rounded"
                      >
                        {{ tag }}
                      </text>
                    </view>
                  </view>
                </view>
              </view>
            </view>

            <view v-else class="text-center py-10">
              <text class="text-fg-subtle text-xs">暂无热榜数据</text>
            </view>
          </view>
        </view>
      </scroll-view>

      <!-- 主目录与文件列表 -->
      <scroll-view
        v-else
        :scroll-y="true"
        :scroll-top="scrollTop"
        :enhanced="true"
        :show-scrollbar="false"
        :refresher-enabled="true"
        :refresher-triggered="isRefreshing"
        :refresher-background="themeStore.nativeTheme.pageBg"
        :refresher-default-style="themeStore.isDark ? 'white' : 'black'"
        :lower-threshold="100"
        class="flex-1 h-[1px]"
        @refresherrefresh="onPullRefresh"
        @scrolltolower="loadMore"
      >
        <view
          class="p-4 flex flex-col gap-3"
          style="padding-bottom: calc(20px + env(safe-area-inset-bottom));"
        >
          <!-- 首次加载中 -->
          <view v-if="loading" class="bg-surface rounded-2xl py-16 text-center shadow-sm">
            <view class="w-6 h-6 border-2 border-brand border-t-transparent rounded-full animate-spin mx-auto mb-2.5"></view>
            <text class="text-fg-muted text-sm block">正在加载资料...</text>
          </view>

          <!-- 加载失败（带重试） -->
          <view
            v-else-if="loadError && !categories.length && !materials.length"
            class="bg-surface rounded-2xl p-8 text-center shadow-sm"
          >
            <text class="i-lucide-alert-circle w-10 h-10 text-danger block mx-auto mb-2.5"></text>
            <text class="text-fg font-medium text-sm block">{{ loadError }}</text>
            <view
              class="mt-4 inline-flex items-center gap-1.5 bg-brand text-white px-4 py-2 rounded-xl text-xs font-medium active:opacity-90"
              @tap="loadData(1)"
            >
              <text class="i-lucide-refresh-cw w-3.5 h-3.5"></text>
              <text>重新加载</text>
            </view>
          </view>

          <!-- 空状态 -->
          <view
            v-else-if="!categories.length && !materials.length"
            class="bg-surface rounded-2xl p-10 text-center shadow-sm"
          >
            <text
              :class="[
                isSearchMode ? 'i-lucide-search-x' : 'i-lucide-inbox',
                'w-10 h-10 text-fg-subtle block mx-auto mb-2.5'
              ]"
            ></text>
            <text class="text-fg-muted text-sm block">
              {{ isSearchMode ? `未找到「${currentSearchKeywords}」相关资料` : '当前目录暂无资料' }}
            </text>
            <view
              v-if="isSearchMode"
              class="mt-4 inline-block px-4 py-1.5 rounded-full bg-brand-soft text-brand text-xs font-medium active:opacity-80"
              @tap="clearSearch"
            >
              返回目录浏览
            </view>
          </view>

          <template v-else>
            <!-- 目录与文件统一列表 -->
            <view class="bg-surface rounded-2xl shadow-sm overflow-hidden">
              <!-- 文件夹 -->
              <view
                v-for="category in categories"
                :key="`cat-${category.id}`"
                class="px-4 py-3.5 border-b border-line last:border-b-0 flex items-center justify-between gap-3 active:bg-page"
                @tap="enterCategory(category)"
              >
                <view class="flex items-center gap-3 flex-1 min-w-0">
                  <view class="w-9 h-9 rounded-xl bg-warning-soft text-warning flex items-center justify-center shrink-0">
                    <text class="i-lucide-folder w-4 h-4"></text>
                  </view>
                  <text class="text-fg font-medium text-base leading-snug line-clamp-2 break-all flex-1 min-w-0">
                    {{ category.name }}
                  </text>
                </view>
                <view class="flex items-center gap-1.5 shrink-0">
                  <text
                    v-if="category.material_count > 0"
                    class="text-xs text-fg-subtle tabular-nums"
                  >
                    {{ category.material_count }}份
                  </text>
                  <text class="i-lucide-chevron-right text-fg-subtle w-4 h-4"></text>
                </view>
              </view>

              <!-- 资料文件 -->
              <view
                v-for="material in materials"
                :key="`mat-${material.md5}`"
                class="px-4 py-3.5 border-b border-line last:border-b-0 active:bg-page"
                @tap="enterMaterial(material)"
              >
                <view class="flex items-start gap-3">
                  <view
                    :class="[
                      'w-9 h-9 mt-0.5 rounded-xl flex items-center justify-center shrink-0',
                      material.visual.boxClass
                    ]"
                  >
                    <text :class="[material.visual.icon, 'w-4 h-4']"></text>
                  </view>

                  <view class="flex-1 min-w-0 flex flex-col gap-1.5">
                    <text class="text-fg font-medium text-base leading-snug break-all">
                      {{ material.file_name }}
                    </text>

                    <view v-if="material.tagList.length" class="flex flex-wrap gap-1.5">
                      <text
                        v-for="tag in material.tagList.slice(0, 4)"
                        :key="tag"
                        class="text-xs px-2 py-0.5 bg-warning-soft text-warning rounded-md"
                      >
                        {{ tag }}
                      </text>
                    </view>

                    <view class="flex items-center flex-wrap gap-x-2.5 gap-y-1 text-xs text-fg-subtle tabular-nums">
                      <view
                        :class="['py-0.5 px-1.5 rounded text-xs flex items-center', material.visual.badgeClass]"
                      >
                        <text class="leading-none">{{ material.visual.label }}</text>
                      </view>
                      <text>{{ formatFileSize(material.file_size) }}</text>
                      <view v-if="material.download_count > 0" class="flex items-center gap-0.5">
                        <text class="i-lucide-download w-3 h-3"></text>
                        <text>{{ material.download_count }}</text>
                      </view>
                      <view v-if="material.total_hotness > 0" class="flex items-center gap-0.5">
                        <text class="i-lucide-flame w-3 h-3 text-warning"></text>
                        <text>{{ material.total_hotness }}</text>
                      </view>
                    </view>
                  </view>
                </view>
              </view>
            </view>

            <!-- 底部加载更多 / 重试 / 完成提示 -->
            <view v-if="materials.length > 0" class="text-center py-2">
              <view
                v-if="loadingMore"
                class="inline-flex items-center gap-2 text-fg-muted text-xs"
              >
                <view class="w-3.5 h-3.5 border-2 border-brand border-t-transparent rounded-full animate-spin"></view>
                <text>正在加载更多...</text>
              </view>
              <view
                v-else-if="loadMoreError"
                class="inline-flex items-center gap-1 text-brand text-xs py-1 px-3 rounded-full active:bg-surface-muted"
                @tap="loadMore"
              >
                <text class="i-lucide-refresh-cw w-3 h-3"></text>
                <text>加载失败，点此重试</text>
              </view>
              <text v-else-if="!hasMore" class="text-fg-subtle text-xs">
                已加载全部 {{ materials.length }} 份资料
              </text>
            </view>
          </template>
        </view>
      </scroll-view>
    </template>
  </view>
</template>

<script setup>
import { useThemePage } from '../../composables/useThemePage'
import { ref, onMounted, nextTick } from 'vue'
import Taro, { useDidShow } from '@tarojs/taro'
import { showNativeModal } from '../../utils/modal'
import { materialAPI } from '../../api'
import { useAuthStore } from '../../stores/auth'
import { formatFileSize, getFileVisual, splitMaterialTags } from '../../utils/materialFile'
import { createSearchTracker } from '../../utils/telemetry'

const themeStore = useThemePage()
const authStore = useAuthStore()

// 路由参数处理
const instance = Taro.getCurrentInstance()
const routerParams = instance.router?.params || {}

const categoryIdParam = routerParams.categoryId ? Number(routerParams.categoryId) : 1
const categoryNameParam = routerParams.name ? decodeURIComponent(routerParams.name) : ''
const initialKeywordParam = routerParams.keyword ? decodeURIComponent(routerParams.keyword).trim() : ''

let parsedBreadcrumb = []
if (routerParams.breadcrumb) {
  try {
    parsedBreadcrumb = JSON.parse(decodeURIComponent(routerParams.breadcrumb))
  } catch (e) {
    console.error('解析面包屑参数失败:', e)
  }
}

const SEARCH_HISTORY_KEY = 'material_search_history'
const PAGE_SIZE = 20

const searchKeywords = ref('')
const currentSearchKeywords = ref('')
const isSearchMode = ref(false)
const searchFocused = ref(false)
const searchHistory = ref([])

// 热词 & 热榜
const hotWords = ref([])
let hotWordsLoaded = false
const hotRankMaterials = ref([])
const hotRankType = ref(0) // 0=总榜, 7=近七天
const hotRankLoading = ref(false)
const hotRankError = ref('')

const normalizeMaterialItem = (item) => ({
  ...item,
  tagList: splitMaterialTags(item?.tags),
  visual: getFileVisual(item?.file_name),
})

// 排序
const sortBy = ref('hotness')

// 面包屑导航与当前分类
const currentCategoryId = ref(categoryIdParam || 1)
const breadcrumb = ref(
  parsedBreadcrumb.length > 0
    ? parsedBreadcrumb
    : (categoryIdParam && categoryIdParam !== 1
        ? [{ id: categoryIdParam, name: categoryNameParam || '分类' }]
        : [])
)
const initialBreadcrumbLength = ref(breadcrumb.value.length)
const breadcrumbScrollLeft = ref(0)
const scrollTop = ref(0)

// 数据状态
const categories = ref([])
const materials = ref([])
const loading = ref(false)
const loadingMore = ref(false)
const isRefreshing = ref(false)
const loadError = ref('')
const loadMoreError = ref(false)
const hasLoadedOnce = ref(false)

// 分页
const currentPage = ref(1)
const searchTotal = ref(0)
const hasMore = ref(false)

const scrollToTop = () => {
  scrollTop.value = scrollTop.value === 0 ? 1 : 0
  nextTick(() => {
    scrollTop.value = 0
  })
}

const initAfterLogin = () => {
  if (categoryNameParam) {
    Taro.setNavigationBarTitle({ title: categoryNameParam })
  } else {
    Taro.setNavigationBarTitle({ title: '资料库' })
  }

  if (breadcrumb.value.length > 0) {
    scrollBreadcrumbToRight()
  }

  loadSearchHistory()
  if (initialKeywordParam && !hasLoadedOnce.value) {
    searchKeywords.value = initialKeywordParam
    currentSearchKeywords.value = initialKeywordParam
    isSearchMode.value = true
    saveSearchHistory(initialKeywordParam)
  }
  hasLoadedOnce.value = true
  loadData(1)
}

onMounted(() => {
  if (authStore.isLoggedIn) {
    initAfterLogin()
  }
})

useDidShow(() => {
  if (authStore.isLoggedIn && !hasLoadedOnce.value) {
    initAfterLogin()
  }
})

// 加载热榜资料
let rankRequestId = 0
const loadHotRankMaterials = async (type = 0) => {
  const requestId = ++rankRequestId
  hotRankLoading.value = true
  hotRankError.value = ''
  try {
    const res = await materialAPI.getTopMaterials({ limit: 50, type }, { silent: true })
    if (requestId !== rankRequestId) return
    hotRankMaterials.value = (res || []).map(normalizeMaterialItem)
  } catch (error) {
    if (requestId !== rankRequestId) return
    console.error('加载热榜资料失败:', error)
    hotRankError.value = '热榜加载失败，请稍后重试'
  } finally {
    if (requestId === rankRequestId) {
      hotRankLoading.value = false
    }
  }
}

const loadHotWords = async () => {
  if (hotWordsLoaded) return
  try {
    const res = await materialAPI.getHotWords({ limit: 12 }, { silent: true })
    hotWords.value = Array.isArray(res) ? res.filter((w) => w?.keywords) : []
    hotWordsLoaded = true
  } catch (error) {
    console.warn('加载热门搜索词失败:', error)
  }
}

const switchHotRankType = (type) => {
  if (type === hotRankType.value && (hotRankMaterials.value.length || hotRankLoading.value)) return
  hotRankType.value = type
  hotRankMaterials.value = []
  loadHotRankMaterials(type)
}

const loadSearchHistory = () => {
  try {
    const history = Taro.getStorageSync(SEARCH_HISTORY_KEY)
    if (history && Array.isArray(history)) {
      searchHistory.value = history
    }
  } catch (e) {
    console.error('加载搜索历史失败:', e)
  }
}

const saveSearchHistory = (keyword) => {
  try {
    const newHistory = [
      keyword,
      ...searchHistory.value.filter((item) => item !== keyword),
    ].slice(0, 10)
    searchHistory.value = newHistory
    Taro.setStorageSync(SEARCH_HISTORY_KEY, newHistory)
  } catch (e) {
    console.error('保存搜索历史失败:', e)
  }
}

const clearSearchHistory = () => {
  showNativeModal({
    title: '提示',
    destructive: true,
    content: '确定要清空搜索历史吗？',
    success: (res) => {
      if (res.confirm) {
        searchHistory.value = []
        try {
          Taro.removeStorageSync(SEARCH_HISTORY_KEY)
        } catch (e) {
          console.error('清空搜索历史失败:', e)
        }
      }
    },
  })
}

const handleSearchFocus = () => {
  searchFocused.value = true
  if (!hotRankMaterials.value.length && !hotRankLoading.value) {
    loadHotRankMaterials(hotRankType.value)
  }
  loadHotWords()
}

const onSearchInput = (e) => {
  if (e?.detail?.value !== undefined) {
    searchKeywords.value = String(e.detail.value)
  }
}

const clearInputOnly = () => {
  searchKeywords.value = ''
  if (!searchFocused.value && isSearchMode.value) {
    clearSearch()
  }
}

const exitSearchMode = () => {
  searchFocused.value = false
  if (isSearchMode.value) {
    searchKeywords.value = currentSearchKeywords.value
  } else {
    searchKeywords.value = ''
  }
}

const toggleSort = () => {
  sortBy.value = sortBy.value === 'hotness' ? 'time' : 'hotness'
  scrollToTop()
  loadData(1)
}

let listRequestId = 0
const searchTracker = createSearchTracker('material')
const loadData = async (page = 1, { silentRefresh = false } = {}) => {
  const requestId = ++listRequestId
  const categoryId = currentCategoryId.value
  const keywords = currentSearchKeywords.value
  const append = page > 1

  if (!silentRefresh) {
    loading.value = !append
  }
  loadingMore.value = append
  if (!append) {
    loadError.value = ''
    loadMoreError.value = false
    if (!silentRefresh) {
      categories.value = []
      materials.value = []
      searchTotal.value = 0
      hasMore.value = false
      currentPage.value = 1
    }
  } else {
    loadMoreError.value = false
  }

  try {
    const itemsRequest = keywords
      ? materialAPI.searchMaterials({ keywords, page, page_size: PAGE_SIZE }, { silent: true })
      : materialAPI.getMaterials(
          { category_id: categoryId, page, page_size: PAGE_SIZE, sort_by: sortBy.value },
          { silent: true }
        )
    const categoriesRequest = !append && !keywords
      ? materialAPI.getCategories({ parent_id: categoryId }, { silent: true })
      : null
    const [itemsResult, categoriesResult] = await Promise.allSettled([
      itemsRequest,
      categoriesRequest,
    ])
    if (requestId !== listRequestId) return

    if (categoriesResult.status === 'rejected') {
      console.error('加载资料分类失败:', categoriesResult.reason)
    } else if (categoriesRequest) {
      categories.value = categoriesResult.value || []
    }

    if (itemsResult.status === 'rejected') throw itemsResult.reason

    const result = itemsResult.value
    const items = keywords ? result.materials : result.data
    const nextItems = (items || []).map(normalizeMaterialItem)
    if (append) {
      materials.value.push(...nextItems)
    } else {
      materials.value = nextItems
    }
    currentPage.value = page
    if (keywords) {
      searchTotal.value = result.total || 0
      if (!append && !silentRefresh) {
        searchTracker.query(result.total || 0)
      }
    }
    hasMore.value = (result.total || 0) > page * PAGE_SIZE
  } catch (error) {
    if (requestId !== listRequestId) return
    console.error('加载资料失败:', error)
    if (append) {
      loadMoreError.value = true
    } else {
      loadError.value = '资料加载失败'
    }
  } finally {
    if (requestId === listRequestId) {
      loading.value = false
      loadingMore.value = false
    }
  }
}

const onPullRefresh = async () => {
  if (isRefreshing.value) return
  isRefreshing.value = true
  try {
    await loadData(1, { silentRefresh: true })
  } finally {
    isRefreshing.value = false
  }
}

const handleSearch = (e) => {
  if (e?.detail?.value !== undefined) {
    searchKeywords.value = String(e.detail.value)
  }
  const keywords = searchKeywords.value.trim()
  if (!keywords) {
    Taro.showToast({ title: '请输入搜索关键词', icon: 'none' })
    return
  }
  searchFocused.value = false
  if (keywords === currentSearchKeywords.value && (loading.value || loadingMore.value)) return
  if (keywords !== currentSearchKeywords.value) saveSearchHistory(keywords)
  isSearchMode.value = true
  currentSearchKeywords.value = keywords
  scrollToTop()
  return loadData(1)
}

const quickSearch = (keywords) => {
  searchKeywords.value = keywords
  searchFocused.value = false
  handleSearch()
}

const clearSearch = () => {
  isSearchMode.value = false
  searchFocused.value = false
  searchKeywords.value = ''
  currentSearchKeywords.value = ''
  scrollToTop()
  loadData(1)
}

const scrollBreadcrumbToRight = async () => {
  await nextTick()
  breadcrumbScrollLeft.value = 99999
}

const enterCategory = (category) => {
  const nextBreadcrumb = [
    ...breadcrumb.value,
    { id: category.id, name: category.name },
  ]
  const pages = Taro.getCurrentPages() || []
  const MAX_STACK_PAGES = 8

  if (pages.length < MAX_STACK_PAGES) {
    const url = `/pages/materials/index?categoryId=${category.id}&name=${encodeURIComponent(
      category.name
    )}&breadcrumb=${encodeURIComponent(JSON.stringify(nextBreadcrumb))}`
    Taro.navigateTo({ url })
  } else {
    breadcrumb.value = nextBreadcrumb
    currentCategoryId.value = category.id
    scrollToTop()
    loadData(1)
    scrollBreadcrumbToRight()
    Taro.setNavigationBarTitle({ title: category.name })
  }
}

const navigateToRoot = () => {
  if (breadcrumb.value.length === 0 && currentCategoryId.value === 1) return

  const pages = Taro.getCurrentPages() || []
  const currentIdx = pages.length - 1
  let rootMaterialsIdx = -1

  for (let i = 0; i < pages.length; i++) {
    const p = pages[i]
    const route = p.route || p.__route__ || ''
    if (route.includes('pages/materials/index')) {
      rootMaterialsIdx = i
      break
    }
  }

  if (rootMaterialsIdx !== -1 && rootMaterialsIdx < currentIdx) {
    const delta = currentIdx - rootMaterialsIdx
    Taro.navigateBack({ delta })
  } else {
    breadcrumb.value = []
    currentCategoryId.value = 1
    breadcrumbScrollLeft.value = 0
    scrollToTop()
    loadData(1)
    Taro.setNavigationBarTitle({ title: '资料库' })
  }
}

const navigateToBreadcrumb = (index) => {
  if (index === breadcrumb.value.length - 1) return

  if (initialBreadcrumbLength.value > 0 && index < initialBreadcrumbLength.value - 1) {
    const delta = initialBreadcrumbLength.value - 1 - index
    const pages = Taro.getCurrentPages() || []
    if (delta > 0 && delta < pages.length) {
      Taro.navigateBack({ delta })
      return
    }
  }

  const targetCategory = breadcrumb.value[index]
  breadcrumb.value = breadcrumb.value.slice(0, index + 1)
  currentCategoryId.value = targetCategory.id
  scrollToTop()
  loadData(1)
  scrollBreadcrumbToRight()
  Taro.setNavigationBarTitle({ title: targetCategory.name })
}

const enterMaterial = (material) => {
  if (isSearchMode.value) searchTracker.click()
  Taro.navigateTo({
    url: `/pages/materials/detail/index?md5=${material.md5}`,
  })
}

const loadMore = () => {
  if (!hasMore.value || loading.value || loadingMore.value) return
  return loadData(currentPage.value + 1)
}

const goToLogin = () => {
  Taro.navigateTo({ url: '/pages/login/index' })
}

Taro.useShareAppMessage(() => {
  const currentCategoryName =
    breadcrumb.value.length > 0
      ? breadcrumb.value[breadcrumb.value.length - 1].name
      : ''
  const title = currentCategoryName
    ? `${currentCategoryName} - 资料库`
    : '江理一起来学资料库'
  const path =
    currentCategoryId.value && currentCategoryId.value !== 1
      ? `/pages/materials/index?categoryId=${currentCategoryId.value}&name=${encodeURIComponent(
          currentCategoryName
        )}&breadcrumb=${encodeURIComponent(JSON.stringify(breadcrumb.value))}`
      : '/pages/materials/index'
  return { title, path }
})

Taro.useShareTimeline(() => {
  const currentCategoryName =
    breadcrumb.value.length > 0
      ? breadcrumb.value[breadcrumb.value.length - 1].name
      : ''
  const title = currentCategoryName
    ? `${currentCategoryName} - 资料库`
    : '江理一起来学资料库'
  const query =
    currentCategoryId.value && currentCategoryId.value !== 1
      ? `categoryId=${currentCategoryId.value}&name=${encodeURIComponent(
          currentCategoryName
        )}&breadcrumb=${encodeURIComponent(JSON.stringify(breadcrumb.value))}`
      : ''
  return { title, query }
})
</script>
