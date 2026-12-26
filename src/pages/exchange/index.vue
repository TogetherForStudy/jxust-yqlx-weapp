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
        <text class="i-lucide-plane w-12 h-12 text-brand block mx-auto mb-3"></text>
        <text class="text-fg font-medium text-base block">登录后查看交换生通知</text>
        <text class="text-fg-subtle text-xs mt-1.5 block">支持查看历年遴选条件与合作高校名额</text>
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
      <!-- 顶部固定年份切换栏 -->
      <view class="relative z-10 bg-surface px-4 py-2.5 border-b border-line shadow-xs shrink-0">
        <view class="grid grid-cols-2 gap-1 bg-surface-muted p-1 rounded-xl">
          <view
            v-for="tab in topTabs"
            :key="tab.key"
            @tap="switchTab(tab.key)"
            :class="[
              'h-8 rounded-lg flex items-center justify-center text-xs transition-colors',
              activeTab === tab.key
                ? 'bg-surface text-brand font-semibold shadow-xs'
                : 'text-fg-muted font-medium'
            ]"
          >
            <text class="leading-none">{{ tab.label }}</text>
          </view>
        </view>
      </view>

      <!-- 主滚动内容区 -->
      <scroll-view :scroll-y="true" :scroll-top="scrollTop" class="flex-1 h-[1px]">
        <view
          class="p-4 flex flex-col gap-3.5"
          style="padding-bottom: calc(20px + env(safe-area-inset-bottom));"
        >
          <!-- 加载中 -->
          <view v-if="pageLoading" class="bg-surface rounded-2xl py-16 text-center shadow-sm">
            <view class="w-6 h-6 border-2 border-brand border-t-transparent rounded-full animate-spin mx-auto mb-2.5"></view>
            <text class="text-fg-muted text-sm block">正在加载交换生数据...</text>
          </view>

          <!-- 加载失败（带重试） -->
          <view v-else-if="loadError" class="bg-surface rounded-2xl p-8 text-center shadow-sm">
            <text class="i-lucide-alert-circle w-10 h-10 text-danger block mx-auto mb-2.5"></text>
            <text class="text-fg font-medium text-sm block">{{ loadError }}</text>
            <text class="text-fg-subtle text-xs mt-1 block">请检查网络后重试</text>
            <view
              @tap="loadExchangeNotice"
              class="mt-4 inline-flex items-center gap-1.5 bg-brand text-white px-4 py-2 rounded-xl text-xs font-medium active:opacity-90"
            >
              <text class="i-lucide-refresh-cw w-3.5 h-3.5"></text>
              <text>重新加载</text>
            </view>
          </view>

          <template v-else>
            <!-- 通知概要卡片 -->
            <view class="bg-surface rounded-2xl px-4 py-3.5 shadow-sm flex flex-col gap-2">
              <text class="text-base font-semibold text-fg leading-snug" :user-select="true">
                遴选本科生赴国内高校交流培养的通知
              </text>
              <view class="flex flex-wrap items-center gap-2">
                <view class="px-2.5 py-0.5 rounded-full bg-brand-soft text-brand text-xs font-medium">
                  面向：大二下
                </view>
                <view class="flex items-center gap-1 text-xs text-fg-subtle tabular-nums">
                  <text class="i-lucide-calendar w-3.5 h-3.5"></text>
                  <text :user-select="true">发布日期：{{ currentPublishDate || '待发布' }}</text>
                </view>
              </view>
            </view>

            <!-- 空状态 -->
            <view v-if="currentSections.length === 0" class="bg-surface rounded-2xl p-8 text-center shadow-sm">
              <text class="i-lucide-file-search w-10 h-10 text-fg-subtle block mx-auto mb-2.5"></text>
              <text class="text-fg-muted text-sm block">暂无{{ activeTabLabel }}交换生数据</text>
              <view
                v-if="otherTabHasData"
                @tap="switchTab(otherTabKey)"
                class="mt-4 inline-flex items-center px-4 py-1.5 rounded-full bg-brand-soft text-brand text-xs font-medium active:opacity-80"
              >
                查看{{ otherTabLabel }}数据
              </view>
            </view>

            <!-- 分节独立卡片 -->
            <template v-else>
              <view
                v-for="(section, index) in currentSections"
                :key="`${activeTab}-${section.title}-${index}`"
                class="bg-surface rounded-2xl px-4 py-3.5 shadow-sm flex flex-col gap-3"
              >
                <view class="flex items-center justify-between gap-2">
                  <view class="flex items-center gap-2 min-w-0">
                    <view class="w-1 h-4 rounded-full bg-brand shrink-0"></view>
                    <text class="text-base font-semibold text-fg leading-snug" :user-select="true">
                      {{ section.title || `说明 ${index + 1}` }}
                    </text>
                  </view>
                  <text
                    v-if="section.schools.length > 0"
                    class="text-xs text-fg-subtle shrink-0 tabular-nums"
                  >
                    {{ section.schools.length }} 所高校
                  </text>
                </view>

                <text
                  v-if="section.description"
                  class="text-sm leading-relaxed text-fg-muted block"
                  :user-select="true"
                >
                  {{ section.description }}
                </text>

                <!-- 条目列表（若原文本已带序号则不再叠加多余圆点） -->
                <view v-if="section.items.length > 0" class="flex flex-col gap-2">
                  <view
                    v-for="(item, itemIndex) in section.items"
                    :key="`${section.title}-item-${itemIndex}`"
                    class="flex items-start gap-2"
                    :class="itemIndex > 0 ? 'pt-2 border-t border-line' : ''"
                  >
                    <view
                      v-if="!hasLeadingOrder(item)"
                      class="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-brand"
                    ></view>
                    <text class="min-w-0 flex-1 text-sm leading-relaxed text-fg" :user-select="true">
                      {{ item }}
                    </text>
                  </view>
                </view>

                <!-- 合作高校名额卡片 -->
                <view v-if="section.schools.length > 0" class="flex flex-col gap-2">
                  <view
                    v-for="(school, schoolIndex) in section.schools"
                    :key="`${section.title}-school-${school.name}-${schoolIndex}`"
                    class="rounded-xl bg-page px-3.5 py-3 flex flex-col gap-1.5"
                  >
                    <view class="flex items-center justify-between gap-2">
                      <text class="min-w-0 flex-1 text-base font-semibold text-fg leading-snug" :user-select="true">
                        {{ school.name || `学校 ${schoolIndex + 1}` }}
                      </text>
                      <view
                        v-if="school.quotaLabel"
                        class="px-2.5 py-0.5 rounded-full bg-brand-soft text-brand text-xs font-medium shrink-0 tabular-nums"
                      >
                        {{ school.quotaLabel }}
                      </view>
                    </view>
                    <text
                      v-if="school.remarks"
                      class="text-xs leading-relaxed text-fg-muted block"
                      :user-select="true"
                    >
                      {{ school.remarks }}
                    </text>
                  </view>
                </view>
              </view>
            </template>
          </template>
        </view>
      </scroll-view>
    </template>
  </view>
</template>

<script setup>
import { useThemePage } from '../../composables/useThemePage'
import { useAuthStore } from '../../stores/auth'
import { computed, nextTick, onMounted, ref } from 'vue'
import Taro from '@tarojs/taro'
import { configAPI } from '../../api'

const themeStore = useThemePage()
const authStore = useAuthStore()

const LAST_YEAR_TAB = 'lastYear'
const THIS_YEAR_TAB = 'thisYear'

const topTabs = [
  { key: THIS_YEAR_TAB, label: '今年' },
  { key: LAST_YEAR_TAB, label: '去年' },
]

const activeTab = ref(THIS_YEAR_TAB)
const pageLoading = ref(true)
const loadError = ref('')
const exchangeNotice = ref(createEmptyExchangeNotice())
const scrollTop = ref(0)
let initialLoaded = false

function createEmptyExchangeNotice() {
  return {
    lastYear: { publishDate: '', data: [] },
    thisYear: { publishDate: '', data: [] },
  }
}

function parseConfigValue(payload, fallback) {
  if (payload === null || payload === undefined || payload === '') return fallback
  if (typeof payload === 'string') {
    try {
      return JSON.parse(payload)
    } catch (error) {
      console.warn('parse exchangeNotice error', error)
      return fallback
    }
  }
  return payload
}

function normalizeText(value) {
  return typeof value === 'string' ? value.trim() : ''
}

function hasLeadingOrder(text = '') {
  return /^(\d+[.、)）]|[（(]\d+[）)]|[一二三四五六七八九十]+[、.．])/.test(text.trim())
}

function normalizeItems(items) {
  if (!Array.isArray(items)) return []
  return items.map((item) => normalizeText(item)).filter(Boolean)
}

function normalizeSchools(schools) {
  if (!Array.isArray(schools)) return []
  return schools
    .map((school) => {
      const normalizedQuota = school?.quota
      const hasQuota = normalizedQuota !== null && normalizedQuota !== undefined && normalizedQuota !== ''
      return {
        name: normalizeText(school?.name),
        remarks: normalizeText(school?.remarks),
        quotaLabel: hasQuota ? `${normalizedQuota} 人` : '',
      }
    })
    .filter((school) => school.name)
}

function normalizeSection(section, index) {
  return {
    title: normalizeText(section?.title) || `说明 ${index + 1}`,
    description: normalizeText(section?.description),
    items: normalizeItems(section?.items),
    schools: normalizeSchools(section?.schools),
  }
}

function normalizeYearBlock(block) {
  return {
    publishDate: normalizeText(block?.publishDate),
    data: Array.isArray(block?.data) ? block.data.map(normalizeSection) : [],
  }
}

function normalizeExchangeNotice(payload) {
  const source = payload || {}
  return {
    lastYear: normalizeYearBlock(source.lastYear),
    thisYear: normalizeYearBlock(source.thisYear),
  }
}

function resolveDefaultTab(data) {
  if (data.thisYear.data.length > 0) return THIS_YEAR_TAB
  if (data.lastYear.data.length > 0) return LAST_YEAR_TAB
  return THIS_YEAR_TAB
}

const currentBlock = computed(() => (
  activeTab.value === LAST_YEAR_TAB ? exchangeNotice.value.lastYear : exchangeNotice.value.thisYear
))

const currentSections = computed(() => currentBlock.value.data)
const currentPublishDate = computed(() => currentBlock.value.publishDate)
const activeTabLabel = computed(() => (activeTab.value === LAST_YEAR_TAB ? '去年' : '今年'))
const otherTabKey = computed(() => (activeTab.value === LAST_YEAR_TAB ? THIS_YEAR_TAB : LAST_YEAR_TAB))
const otherTabLabel = computed(() => (otherTabKey.value === LAST_YEAR_TAB ? '去年' : '今年'))
const otherTabHasData = computed(() => {
  const other = otherTabKey.value === LAST_YEAR_TAB ? exchangeNotice.value.lastYear : exchangeNotice.value.thisYear
  return other.data.length > 0
})

const switchTab = async (key) => {
  if (activeTab.value === key) return
  activeTab.value = key
  scrollTop.value = 1
  await nextTick()
  scrollTop.value = 0
}

async function loadExchangeNotice() {
  if (!authStore.isLoggedIn) {
    pageLoading.value = false
    return
  }
  initialLoaded = true
  pageLoading.value = true
  loadError.value = ''

  try {
    const response = await configAPI.getConfig('exchangeNotice')
    const parsed = parseConfigValue(response?.value ?? response, createEmptyExchangeNotice())
    const normalized = normalizeExchangeNotice(parsed)

    exchangeNotice.value = normalized
    activeTab.value = resolveDefaultTab(normalized)
  } catch (error) {
    console.error('load exchangeNotice error', error)
    exchangeNotice.value = createEmptyExchangeNotice()
    loadError.value = '交换生数据加载失败，请稍后重试'
  } finally {
    pageLoading.value = false
  }
}

const goToLogin = () => {
  Taro.navigateTo({ url: '/pages/login/index' })
}

onMounted(async () => {
  await loadExchangeNotice()
})

Taro.useDidShow(() => {
  if (authStore.isLoggedIn && !initialLoaded) {
    loadExchangeNotice()
  }
})

Taro.useShareAppMessage(() => ({
  title: '交换生遴选通知 - 江理一起来学',
  path: '/pages/exchange/index',
}))

Taro.useShareTimeline(() => ({
  title: '交换生遴选通知 - 江理一起来学',
}))
</script>
