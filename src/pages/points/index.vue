<!-- eslint-disable vue/multi-word-component-names -->
<template>
  <page-meta
    :page-style="themeStore.pageStyle"
    :background-color="themeStore.nativeTheme.pageBg"
    :background-text-style="themeStore.nativeTheme.backgroundTextStyle"
  />
  <view class="h-screen bg-page flex flex-col text-fg" :class="[themeStore.rootClass]">
    <!-- 积分概览卡片 -->
    <view class="px-4 pt-4 pb-3 shrink-0">
      <view class="bg-surface rounded-2xl shadow-sm p-5">
        <view class="flex items-center justify-between gap-3">
          <!-- 左侧：积分和排名 -->
          <view class="flex-1 min-w-0">
            <view class="flex items-center gap-1.5 mb-2">
              <text class="i-lucide-coins w-4 h-4 text-brand"></text>
              <text class="text-fg-muted text-sm">当前积分</text>
            </view>
            <view class="flex items-baseline gap-3">
              <text class="text-fg text-4xl font-bold tabular-nums leading-none">{{ pointsStats.points ?? 0 }}</text>
              <view v-if="pointsStats.rank" class="flex items-center gap-1 px-2 py-0.5 rounded-full bg-brand-soft">
                <text class="text-brand text-xs">排名</text>
                <text class="text-brand text-sm font-semibold tabular-nums">#{{ pointsStats.rank }}</text>
              </view>
            </view>
          </view>
          <!-- 右侧：操作按钮 -->
          <view class="flex flex-col gap-2 shrink-0">
            <view
              class="px-4 py-1.5 border border-line rounded-full active:bg-surface-muted transition-colors flex items-center gap-1.5"
              @tap="showSourceStatsModal"
            >
              <text class="i-lucide-chart-pie w-3.5 h-3.5 text-fg-muted"></text>
              <text class="text-fg text-sm">统计</text>
            </view>
          </view>
        </view>
      </view>
    </view>

    <!-- 积分流水 -->
    <view
      class="px-4 flex-1 h-[1px] flex flex-col"
      :style="{ paddingBottom: 'calc(16px + env(safe-area-inset-bottom))' }"
    >
      <view class="bg-surface rounded-2xl shadow-sm flex-1 flex flex-col overflow-hidden">
        <!-- 标题栏 -->
        <view class="px-4 py-3 border-b border-line flex items-center justify-between shrink-0 relative z-10">
          <text class="text-fg font-medium">积分流水</text>
          <view class="flex items-center gap-2">
            <view
              class="px-3 py-1 rounded-full text-xs font-medium active:opacity-80"
              :class="typeFilter === null ? 'bg-brand text-white' : 'bg-surface-muted text-fg-muted'"
              @tap="setTypeFilter(null)"
            >
              全部
            </view>
            <view
              class="px-3 py-1 rounded-full text-xs font-medium active:opacity-80"
              :class="typeFilter === 1 ? 'bg-success text-white' : 'bg-surface-muted text-fg-muted'"
              @tap="setTypeFilter(1)"
            >
              获得
            </view>
            <view
              class="px-3 py-1 rounded-full text-xs font-medium active:opacity-80"
              :class="typeFilter === 2 ? 'bg-danger text-white' : 'bg-surface-muted text-fg-muted'"
              @tap="setTypeFilter(2)"
            >
              消费
            </view>
          </view>
        </view>

        <!-- 流水列表 -->
        <scroll-view
          :scroll-y="true"
          :enhanced="true"
          :show-scrollbar="false"
          :refresher-enabled="true"
          :refresher-triggered="isRefreshing"
          :refresher-background="themeStore.nativeTheme.pageBg"
          :refresher-default-style="themeStore.isDark ? 'white' : 'black'"
          class="flex-1 h-[0px]"
          @refresherrefresh="handleRefresh"
          @scrolltolower="loadMore"
          :lower-threshold="100"
        >
          <!-- 加载状态 -->
          <view v-if="isLoading && transactions.length === 0" class="py-12 flex flex-col items-center justify-center gap-2">
            <text class="i-lucide-loader-circle w-5 h-5 text-brand animate-spin"></text>
            <text class="text-fg-muted text-sm">加载中...</text>
          </view>

          <!-- 错误状态 -->
          <view v-else-if="loadError && transactions.length === 0" class="py-12 px-6 flex flex-col items-center justify-center">
            <text class="i-lucide-wifi-off text-fg-subtle text-3xl mb-2"></text>
            <text class="text-fg-muted text-sm mb-3">积分记录加载失败</text>
            <view
              class="px-4 py-1.5 rounded-full bg-brand-soft text-brand text-xs font-medium active:opacity-75"
              @tap="retryLoad"
            >
              重试
            </view>
          </view>

          <!-- 空状态 -->
          <view v-else-if="transactions.length === 0" class="py-12 flex flex-col items-center justify-center">
            <text class="i-lucide-coins text-fg-subtle text-4xl mb-2"></text>
            <text class="text-fg-muted text-sm">暂无积分记录</text>
          </view>

          <!-- 流水列表 -->
          <view v-else>
            <view class="divide-y divide-line">
              <view
                v-for="transaction in transactions"
                :key="transaction.id"
                class="px-4 py-3 flex items-center justify-between gap-4"
              >
                <view class="flex-1 min-w-0">
                  <text class="text-fg text-base leading-snug block truncate">{{ transaction.description }}</text>
                  <text class="text-fg-subtle text-xs tabular-nums mt-0.5 block">{{ formatDate(transaction.created_at) }}</text>
                </view>
                <view class="shrink-0">
                  <text
                    class="font-semibold tabular-nums text-base"
                    :class="transaction.type === 1 ? 'text-success' : 'text-danger'"
                  >
                    {{ String(transaction.points).startsWith('-') ? '' : transaction.type === 1 ? '+' : '-' }}{{ transaction.points }}
                  </text>
                </view>
              </view>
            </view>

            <!-- 加载更多指示器 -->
            <view class="text-center py-4">
              <text v-if="isLoading" class="text-fg-muted text-xs">加载中...</text>
              <text v-else-if="loadMoreFailed" class="text-brand text-xs active:opacity-70" @tap="loadMore">加载失败，点击重试</text>
              <text v-else-if="!hasMore" class="text-fg-subtle text-xs">已加载全部</text>
            </view>
          </view>
        </scroll-view>
      </view>
    </view>

    <!-- 积分来源统计弹窗 -->
    <AppModal v-if="showSourceStats" sheet title="积分统计" @close="showSourceStats = false">
      <scroll-view :scroll-y="true" :enhanced="true" :show-scrollbar="false" class="shrink" style="max-height: 68vh;">
        <view class="p-4 flex flex-col gap-5">
          <view v-if="!hasSourceStats" class="py-10 flex flex-col items-center justify-center gap-2">
            <text class="i-lucide-chart-pie text-3xl text-fg-subtle"></text>
            <text class="text-fg-subtle text-sm">暂无统计数据</text>
          </view>
          <template v-else>
            <!-- 收支总览 -->
            <view class="grid grid-cols-2 gap-3">
              <view class="bg-success-soft rounded-xl p-3.5 flex flex-col gap-1">
                <text class="text-xs text-fg-muted">累计获得</text>
                <text class="text-2xl font-bold text-success tabular-nums leading-tight">+{{ totalEarned }}</text>
              </view>
              <view class="bg-surface-muted rounded-xl p-3.5 flex flex-col gap-1">
                <text class="text-xs text-fg-muted">累计消耗</text>
                <text
                  class="text-2xl font-bold tabular-nums leading-tight"
                  :class="totalSpent > 0 ? 'text-danger' : 'text-fg-muted'"
                >
                  {{ totalSpent > 0 ? `-${totalSpent}` : '0' }}
                </text>
              </view>
            </view>

            <!-- 获得来源分布 -->
            <view class="flex flex-col gap-3">
              <view class="flex items-center justify-between">
                <text class="text-sm font-semibold text-fg">获得来源</text>
                <text v-if="earnedList.length" class="text-xs text-fg-subtle">{{ earnedList.length }} 项</text>
              </view>
              <view v-if="earnedList.length > 0" class="flex flex-col gap-3.5">
                <view
                  v-for="item in earnedList"
                  :key="item.source"
                  class="flex items-center gap-3"
                >
                  <view class="w-9 h-9 rounded-xl bg-success-soft text-success flex items-center justify-center shrink-0">
                    <text class="w-4 h-4" :class="item.icon"></text>
                  </view>
                  <view class="flex-1 min-w-0 flex flex-col gap-1.5">
                    <view class="flex items-center justify-between gap-2">
                      <view class="flex items-center gap-1.5 min-w-0">
                        <text class="text-sm font-medium text-fg truncate">{{ item.name }}</text>
                        <text class="text-xs text-fg-subtle tabular-nums shrink-0">{{ item.percent }}%</text>
                      </view>
                      <text class="text-sm font-semibold text-success tabular-nums shrink-0">+{{ item.amount }}</text>
                    </view>
                    <view class="h-1.5 rounded-full bg-surface-muted overflow-hidden">
                      <view
                        class="h-full rounded-full bg-success"
                        :style="{ width: `${item.barWidth}%` }"
                      ></view>
                    </view>
                  </view>
                </view>
              </view>
              <view v-else class="py-3 px-3.5 rounded-xl bg-surface-muted text-center">
                <text class="text-fg-subtle text-xs">暂无获得记录</text>
              </view>
            </view>

            <!-- 消耗来源分布 -->
            <view class="flex flex-col gap-3">
              <view class="flex items-center justify-between">
                <text class="text-sm font-semibold text-fg">消耗去向</text>
                <text v-if="spentList.length" class="text-xs text-fg-subtle">{{ spentList.length }} 项</text>
              </view>
              <view v-if="spentList.length > 0" class="flex flex-col gap-3.5">
                <view
                  v-for="item in spentList"
                  :key="item.source"
                  class="flex items-center gap-3"
                >
                  <view class="w-9 h-9 rounded-xl bg-danger-soft text-danger flex items-center justify-center shrink-0">
                    <text class="w-4 h-4" :class="item.icon"></text>
                  </view>
                  <view class="flex-1 min-w-0 flex flex-col gap-1.5">
                    <view class="flex items-center justify-between gap-2">
                      <view class="flex items-center gap-1.5 min-w-0">
                        <text class="text-sm font-medium text-fg truncate">{{ item.name }}</text>
                        <text class="text-xs text-fg-subtle tabular-nums shrink-0">{{ item.percent }}%</text>
                      </view>
                      <text class="text-sm font-semibold text-danger tabular-nums shrink-0">-{{ item.amount }}</text>
                    </view>
                    <view class="h-1.5 rounded-full bg-surface-muted overflow-hidden">
                      <view
                        class="h-full rounded-full bg-danger"
                        :style="{ width: `${item.barWidth}%` }"
                      ></view>
                    </view>
                  </view>
                </view>
              </view>
              <view v-else class="py-3 px-3.5 rounded-xl bg-surface-muted text-center">
                <text class="text-fg-subtle text-xs">暂无消耗记录</text>
              </view>
            </view>
          </template>
        </view>
      </scroll-view>
    </AppModal>
  </view>
</template>

<script setup>
import AppModal from '../../components/AppModal.vue'
import { useThemePage } from '../../composables/useThemePage'
import { ref, computed } from 'vue'
import Taro from '@tarojs/taro'
import { pointsAPI } from '../../api/index'
import { useAuthStore } from '../../stores/auth'
import { safeNavigateBack } from '../../utils/index'
import { formatDateTime } from '../../utils/time'

const themeStore = useThemePage()
const authStore = useAuthStore()

// 响应式数据
const pointsStats = ref({
  points: 0,
  rank: null,
  source_stats: {}
})
const transactions = ref([])
const isLoading = ref(false)
const isRefreshing = ref(false)
const loadError = ref(false)
const loadMoreFailed = ref(false)
const hasMore = ref(true)
const currentPage = ref(1)
const typeFilter = ref(null)
const showSourceStats = ref(false)

let listRequestVersion = 0

const SOURCE_META = {
  daily_login: { name: '每日登录', icon: 'i-lucide-calendar-check' },
  review: { name: '发布评价', icon: 'i-lucide-message-square-text' },
  contribution: { name: '投稿信息', icon: 'i-lucide-send' },
  redeem: { name: '兑换奖品', icon: 'i-lucide-shopping-bag' },
  admin_grant: { name: '系统发放', icon: 'i-lucide-gift' }
}

const getSourceMeta = (source) => SOURCE_META[source] || { name: source, icon: 'i-lucide-coins' }

const hasSourceStats = computed(() => {
  const stats = pointsStats.value.source_stats
  return Boolean(stats && Object.keys(stats).length > 0)
})

const buildSourceList = (extractor) => {
  const stats = pointsStats.value.source_stats || {}
  const rawItems = Object.keys(stats)
    .map((source) => {
      const amount = extractor(stats[source])
      if (!amount || amount <= 0) return null
      const meta = getSourceMeta(source)
      return { source, name: meta.name, icon: meta.icon, amount }
    })
    .filter(Boolean)
    .sort((a, b) => b.amount - a.amount)

  const total = rawItems.reduce((sum, item) => sum + item.amount, 0)
  return rawItems.map((item) => {
    const exactPercent = total > 0 ? (item.amount / total) * 100 : 0
    const percent = exactPercent > 0 && exactPercent < 1 ? '<1' : String(Math.round(exactPercent))
    return {
      ...item,
      percent,
      barWidth: total > 0 ? Math.max(4, Math.min(100, Number(exactPercent.toFixed(1)))) : 0
    }
  })
}

const earnedList = computed(() => buildSourceList((s) => Number(s?.earned) || 0))
const spentList = computed(() => buildSourceList((s) => Math.abs(Math.min(0, Number(s?.spent) || 0))))
const totalEarned = computed(() => earnedList.value.reduce((sum, item) => sum + item.amount, 0))
const totalSpent = computed(() => spentList.value.reduce((sum, item) => sum + item.amount, 0))

// 页面生命周期
let awaitingLogin = false
let loadedSession = null
Taro.useDidShow(() => {
  if (!authStore.isLoggedIn) {
    if (awaitingLogin) {
      safeNavigateBack('/pages/profile/index', true)
      return
    }
    awaitingLogin = true
    authStore.requireAuth()
    return
  }
  awaitingLogin = false
  if (loadedSession === authStore.sessionVersion && !loadError.value) return
  loadedSession = authStore.sessionVersion
  initPage()
})

// 初始化页面数据
const initPage = async () => {
  const version = ++listRequestVersion
  isLoading.value = true
  loadError.value = false
  loadMoreFailed.value = false
  try {
    const [statsRes] = await Promise.all([
      pointsAPI.getStats(),
      fetchTransactions(1, version)
    ])
    if (version !== listRequestVersion) return
    pointsStats.value = statsRes || { points: 0, rank: null, source_stats: {} }
  } catch (error) {
    if (version !== listRequestVersion) return
    console.error('初始化页面失败:', error)
    loadError.value = true
  } finally {
    if (version === listRequestVersion) {
      isLoading.value = false
    }
  }
}

// 下拉刷新
const handleRefresh = async () => {
  if (isRefreshing.value) return
  const version = ++listRequestVersion
  isRefreshing.value = true
  loadError.value = false
  loadMoreFailed.value = false
  try {
    const [statsRes] = await Promise.all([
      pointsAPI.getStats(),
      fetchTransactions(1, version)
    ])
    if (version !== listRequestVersion) return
    pointsStats.value = statsRes || { points: 0, rank: null, source_stats: {} }
  } catch (error) {
    if (version !== listRequestVersion) return
    console.error('刷新积分失败:', error)
    if (transactions.value.length === 0) {
      loadError.value = true
    }
  } finally {
    isRefreshing.value = false
  }
}

const retryLoad = () => {
  if (isLoading.value) return
  initPage()
}

// 获取交易记录
const fetchTransactions = async (page, version) => {
  const params = { page, size: 20 }
  if (typeFilter.value !== null) {
    params.type = typeFilter.value
  }

  const res = await pointsAPI.getTransactions(params)
  if (version !== listRequestVersion) return

  const list = Array.isArray(res?.data) ? res.data : []
  if (page === 1) {
    transactions.value = list
  } else {
    transactions.value = [...transactions.value, ...list]
  }

  currentPage.value = page
  hasMore.value = transactions.value.length < (res?.total || 0)
}

// 筛选类型（带请求版本防并发串台）
const setTypeFilter = async (type) => {
  if (typeFilter.value === type) return

  typeFilter.value = type
  transactions.value = []
  hasMore.value = true
  loadError.value = false
  loadMoreFailed.value = false

  const version = ++listRequestVersion
  isLoading.value = true
  try {
    await fetchTransactions(1, version)
  } catch (error) {
    if (version !== listRequestVersion) return
    console.error('筛选失败:', error)
    loadError.value = true
  } finally {
    if (version === listRequestVersion) {
      isLoading.value = false
    }
  }
}

// 加载更多
const loadMore = async () => {
  if (isLoading.value || isRefreshing.value || !hasMore.value) return

  const version = listRequestVersion
  isLoading.value = true
  loadMoreFailed.value = false
  try {
    await fetchTransactions(currentPage.value + 1, version)
  } catch (error) {
    if (version !== listRequestVersion) return
    console.error('加载更多失败:', error)
    loadMoreFailed.value = true
  } finally {
    if (version === listRequestVersion) {
      isLoading.value = false
    }
  }
}

// iOS 兼容日期解析（兼容 YYYY-MM-DD HH:mm:ss 与 ISO 字符串）
const parseDateSafe = (dateString) => {
  if (!dateString) return null
  const direct = new Date(dateString)
  if (!Number.isNaN(direct.getTime())) return direct
  const fallback = new Date(String(dateString).trim().replace(/-/g, '/'))
  return Number.isNaN(fallback.getTime()) ? null : fallback
}

// 格式化日期
const formatDate = (dateString) => {
  const date = parseDateSafe(dateString)
  if (!date) return ''
  return formatDateTime(date, 'yyyy-MM-dd HH:mm')
}

// 显示来源统计弹窗
const showSourceStatsModal = () => {
  showSourceStats.value = true
}
</script>

<style scoped>
</style>
