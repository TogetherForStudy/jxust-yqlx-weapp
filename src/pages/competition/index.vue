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
        <text class="i-lucide-trophy w-12 h-12 text-brand block mx-auto mb-3"></text>
        <text class="text-fg font-medium text-base block">登录后查看竞赛目录</text>
        <text class="text-fg-subtle text-xs mt-1.5 block">支持分类浏览、关键词检索与官网链接复制</text>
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
      <!-- 顶部固定搜索栏 + 分类 Tab -->
      <view class="relative z-10 bg-surface px-4 pt-3 pb-2.5 border-b border-line shadow-xs shrink-0 flex flex-col gap-2.5">
        <view class="flex items-center gap-2 bg-surface-muted rounded-lg px-3 h-10">
          <text class="i-lucide-search text-fg-subtle w-4 h-4 shrink-0"></text>
          <input
            v-model="searchKeyword"
            placeholder="搜索竞赛名称（如挑战杯、数模、ACM）"
            class="flex-1 bg-transparent text-sm outline-none h-full"
            confirm-type="search"
          />
          <view
            v-if="searchKeyword"
            @tap="searchKeyword = ''"
            class="flex h-full items-center px-1 active:opacity-60"
          >
            <text class="i-lucide-x text-fg-subtle w-4 h-4"></text>
          </view>
        </view>

        <scroll-view
          :scroll-x="true"
          class="w-full whitespace-nowrap"
          :enhanced="true"
          :show-scrollbar="false"
        >
          <view class="inline-flex items-center gap-2 py-0.5">
            <view
              v-for="tab in tabs"
              :key="tab.key"
              @tap="switchTab(tab.key)"
              :class="[
                'inline-flex items-center gap-1 px-3 h-7 rounded-full text-xs transition-colors shrink-0',
                activeTab === tab.key
                  ? 'bg-brand text-white font-medium'
                  : 'bg-surface-muted text-fg-muted active:bg-line'
              ]"
            >
              <text class="leading-none">{{ tab.label }}</text>
              <text
                class="leading-none tabular-nums"
                :class="activeTab === tab.key ? 'text-white opacity-85' : 'text-fg-subtle'"
              >
                {{ tab.count }}
              </text>
            </view>
          </view>
        </scroll-view>
      </view>

      <!-- 主滚动列表 -->
      <scroll-view :scroll-y="true" :scroll-top="scrollTop" class="flex-1 h-[1px]">
        <view
          class="p-4 flex flex-col gap-3"
          style="padding-bottom: calc(20px + env(safe-area-inset-bottom));"
        >
          <!-- 加载中 -->
          <view v-if="pageLoading" class="bg-surface rounded-2xl py-16 text-center shadow-sm">
            <view class="w-6 h-6 border-2 border-brand border-t-transparent rounded-full animate-spin mx-auto mb-2.5"></view>
            <text class="text-fg-muted text-sm block">正在加载竞赛数据...</text>
          </view>

          <!-- 加载失败（带重试） -->
          <view v-else-if="pageError" class="bg-surface rounded-2xl p-8 text-center shadow-sm">
            <text class="i-lucide-alert-circle w-10 h-10 text-danger block mx-auto mb-2.5"></text>
            <text class="text-fg font-medium text-sm block">{{ pageError }}</text>
            <text class="text-fg-subtle text-xs mt-1 block">请检查网络后重试</text>
            <view
              @tap="loadCompetitionData"
              class="mt-4 inline-flex items-center gap-1.5 bg-brand text-white px-4 py-2 rounded-xl text-xs font-medium active:opacity-90"
            >
              <text class="i-lucide-refresh-cw w-3.5 h-3.5"></text>
              <text>重新加载</text>
            </view>
          </view>

          <!-- 空状态 -->
          <view v-else-if="filteredItems.length === 0" class="bg-surface rounded-2xl p-8 text-center shadow-sm">
            <text class="i-lucide-search-x w-10 h-10 text-fg-subtle block mx-auto mb-2.5"></text>
            <text class="text-fg-muted text-sm block">
              {{ searchKeyword.trim() ? `未找到包含「${searchKeyword.trim()}」的竞赛` : '暂无竞赛数据' }}
            </text>
            <view
              v-if="searchKeyword.trim()"
              @tap="searchKeyword = ''"
              class="mt-4 inline-block px-4 py-1.5 rounded-full bg-brand-soft text-brand text-xs font-medium"
            >
              清空搜索
            </view>
          </view>

          <!-- 竞赛列表卡片 -->
          <template v-else>
            <view class="flex items-center justify-between px-1 text-xs text-fg-subtle">
              <text>
                共 <text class="text-brand font-medium tabular-nums">{{ filteredItems.length }}</text> 项竞赛
              </text>
              <text>点右侧复制官网链接</text>
            </view>

            <view class="bg-surface rounded-2xl px-4 shadow-sm">
              <view
                v-for="(item, itemIndex) in filteredItems"
                :key="`${item.category}-${item.id}-${itemIndex}`"
                class="flex items-center gap-3 py-3"
                :class="itemIndex > 0 ? 'border-t border-line' : ''"
              >
                <view class="min-w-0 flex-1 flex flex-col gap-1">
                  <text class="text-base font-medium leading-snug text-fg block" :user-select="true">
                    {{ item.name }}
                  </text>
                  <view v-if="activeTab === ALL_TAB_KEY" class="flex items-center">
                    <text class="text-xs text-fg-subtle">{{ item.category }}</text>
                  </view>
                </view>
                <view
                  v-if="item.url"
                  @tap.stop="copyCompetitionLink(item)"
                  class="shrink-0 h-7 px-2.5 rounded-full bg-brand-soft text-brand flex items-center gap-1 active:opacity-75"
                >
                  <text class="i-lucide-link w-3 h-3"></text>
                  <text class="text-xs font-medium leading-none">官网</text>
                </view>
                <text v-else class="shrink-0 text-xs text-fg-subtle">暂无链接</text>
              </view>
            </view>

            <view v-if="competitionSource" class="px-2 pt-1 pb-1 text-center">
              <text class="text-xs text-fg-subtle leading-relaxed">
                数据来源：{{ competitionSource }}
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
import { useAuthStore } from '../../stores/auth'
import { computed, nextTick, onMounted, ref } from 'vue'
import Taro from '@tarojs/taro'
import { configAPI } from '../../api/index'

const themeStore = useThemePage()
const authStore = useAuthStore()

const ALL_TAB_KEY = 'all'

const pageLoading = ref(true)
const pageError = ref('')
const activeTab = ref(ALL_TAB_KEY)
const searchKeyword = ref('')
const competitionSource = ref('')
const competitionGroups = ref([])
const scrollTop = ref(0)
let initialLoaded = false

const showToast = (title) => {
  Taro.showToast({
    title,
    icon: 'none',
    duration: 2000,
  })
}

const parseConfigValue = (payload, fallback) => {
  if (payload === null || payload === undefined || payload === '') return fallback
  if (typeof payload === 'string') {
    try {
      return JSON.parse(payload)
    } catch (error) {
      console.warn('parse competition config error', error)
      return fallback
    }
  }
  return payload
}

const normalizeCompetitionGroups = (groups) => {
  if (!Array.isArray(groups)) return []
  return groups
    .map((group, groupIndex) => {
      const category = group?.category || `分类 ${groupIndex + 1}`
      return {
        category,
        items: Array.isArray(group?.items)
          ? group.items
              .filter((item) => item?.name)
              .map((item, itemIndex) => ({
                id: item?.id ?? `${groupIndex + 1}-${itemIndex + 1}`,
                name: item.name,
                category,
                url: typeof item?.url === 'string' ? item.url.trim() : '',
              }))
          : [],
      }
    })
    .filter((group) => group.category)
}

const allCompetitionItems = computed(() => competitionGroups.value
  .flatMap((group) => group.items)
  .slice()
  .sort((left, right) => {
    const leftId = Number(left?.id)
    const rightId = Number(right?.id)
    if (Number.isFinite(leftId) && Number.isFinite(rightId) && leftId !== rightId) {
      return leftId - rightId
    }
    if (Number.isFinite(leftId) && !Number.isFinite(rightId)) return -1
    if (!Number.isFinite(leftId) && Number.isFinite(rightId)) return 1
    return String(left?.name || '').localeCompare(String(right?.name || ''), 'zh-CN')
  }))

const tabs = computed(() => [
  { key: ALL_TAB_KEY, label: '全部', count: allCompetitionItems.value.length },
  ...competitionGroups.value.map((group) => ({
    key: group.category,
    label: group.category,
    count: group.items.length,
  })),
])

const baseItems = computed(() => {
  if (activeTab.value === ALL_TAB_KEY) return allCompetitionItems.value
  const currentGroup = competitionGroups.value.find((group) => group.category === activeTab.value)
  return currentGroup ? currentGroup.items : []
})

const filteredItems = computed(() => {
  const kw = searchKeyword.value.trim().toLowerCase()
  if (!kw) return baseItems.value
  return baseItems.value.filter((item) => (
    String(item.name || '').toLowerCase().includes(kw)
    || String(item.category || '').toLowerCase().includes(kw)
  ))
})

const switchTab = async (key) => {
  if (activeTab.value === key) return
  activeTab.value = key
  scrollTop.value = 1
  await nextTick()
  scrollTop.value = 0
}

const copyCompetitionLink = async (item) => {
  if (!item?.url) {
    showToast('暂无链接')
    return
  }

  try {
    await Taro.setClipboardData({ data: item.url })
    Taro.showToast({
      title: '链接已复制，请到浏览器打开',
      icon: 'none',
      duration: 2200,
    })
  } catch (error) {
    console.error('copy competition url error', error)
    showToast('复制失败')
  }
}

const loadCompetitionData = async () => {
  if (!authStore.isLoggedIn) {
    pageLoading.value = false
    return
  }
  initialLoaded = true
  pageLoading.value = true
  pageError.value = ''

  try {
    const response = await configAPI.getConfig('competitionList')
    const parsed = parseConfigValue(response?.value ?? response, null)

    if (!parsed || !Array.isArray(parsed?.data)) {
      throw new Error('competitionList config is invalid')
    }

    competitionSource.value = parsed?.from || ''
    competitionGroups.value = normalizeCompetitionGroups(parsed.data)

    if (!tabs.value.some((tab) => tab.key === activeTab.value)) {
      activeTab.value = ALL_TAB_KEY
    }
  } catch (error) {
    console.error('loadCompetitionData error', error)
    competitionSource.value = ''
    competitionGroups.value = []
    pageError.value = '竞赛配置加载失败，请稍后重试'
  } finally {
    pageLoading.value = false
  }
}

const goToLogin = () => {
  Taro.navigateTo({ url: '/pages/login/index' })
}

onMounted(async () => {
  await loadCompetitionData()
})

Taro.useDidShow(() => {
  if (authStore.isLoggedIn && !initialLoaded) {
    loadCompetitionData()
  }
})

Taro.useShareAppMessage(() => ({
  title: '大学生竞赛目录 - 江理一起来学',
  path: '/pages/competition/index',
}))

Taro.useShareTimeline(() => ({
  title: '大学生竞赛目录 - 江理一起来学',
}))
</script>
