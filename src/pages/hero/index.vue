<!-- eslint-disable vue/multi-word-component-names -->
<template>
  <page-meta
    page-style="background-color: #bc0300;"
    background-color="#bc0300"
    background-text-style="light"
  />
  <view class="h-screen flex flex-col overflow-hidden bg-[#bc0300] text-[#fff5d3]">
    <!-- 头部标题 -->
    <view class="relative shrink-0 pt-4 pb-3 overflow-hidden">
      <view class="pointer-events-none absolute left-3 top-0 z-0 flex flex-col leading-none">
        <text class="font-serif text-white/15 text-3xl font-bold tracking-wide">TOGETHER FOR</text>
        <text class="font-serif text-white/15 text-3xl font-bold tracking-wide">STUDY</text>
        <text class="font-serif text-white/15 text-3xl font-bold tracking-wide">HERO</text>
      </view>
      <view class="relative z-10 text-center">
        <text class="block text-base font-normal tracking-widest opacity-90 mb-1">江理一起来学</text>
        <text class="block text-3xl font-bold tracking-wider">英雄榜</text>
      </view>
    </view>

    <!-- 致敬寄语 -->
    <view class="relative z-10 shrink-0 text-center px-7 pb-4">
      <text class="text-sm leading-relaxed opacity-90">
        Ta们为一起来学的资源共享和信息差弥补事业作出了不可磨灭的贡献，致敬平凡的伟大
      </text>
    </view>

    <!-- 搜索 + 排序控制栏 -->
    <view
      v-if="!loading && heroes.length > 0"
      class="relative z-10 shrink-0 px-4 pb-3 flex flex-col gap-2.5"
    >
      <!-- 搜索框 -->
      <view
        class="h-9 rounded-full px-3.5 flex items-center gap-2 border border-[#fff5d3]/35"
        style="background: rgba(0, 0, 0, 0.14);"
      >
        <text class="i-lucide-search w-4 h-4 text-[#fff5d3]/75 shrink-0"></text>
        <input
          v-model="searchKeyword"
          placeholder="搜索姓名、专业或年级"
          placeholder-style="color: rgba(255, 245, 211, 0.55);"
          confirm-type="search"
          class="flex-1 bg-transparent text-sm text-[#fff5d3] h-full outline-none"
          @input="onSearchInput"
        />
        <view
          v-if="searchKeyword"
          @tap="clearSearch"
          class="flex h-full items-center px-1 active:opacity-60"
        >
          <text class="i-lucide-x w-4 h-4 text-[#fff5d3]/80"></text>
        </view>
      </view>

      <!-- 排序切换 + 人数统计 -->
      <view class="flex items-center justify-between gap-2">
        <view class="flex items-center gap-2">
          <view
            v-for="tab in sortTabs"
            :key="tab.value"
            :class="[
              'h-7 px-3 border text-xs rounded-full flex items-center gap-1 transition-colors active:opacity-80',
              viewMode === tab.value
                ? 'bg-[#fff5d3] text-[#bc0300] border-[#fff5d3] font-medium'
                : 'border-[#fff5d3]/40 text-[#fff5d3]/85'
            ]"
            @tap="switchView(tab.value)"
          >
            <text
              v-if="tab.value === 'random' && viewMode === 'random'"
              class="i-lucide-shuffle w-3 h-3 shrink-0"
            ></text>
            <text class="leading-none">{{ tab.label }}</text>
          </view>
        </view>

        <text class="text-xs text-[#fff5d3]/80 tabular-nums shrink-0">
          {{
            trimmedKeyword
              ? `匹配 ${displayHeroes.length} / ${heroes.length} 人`
              : `共 ${heroes.length} 位英雄`
          }}
        </text>
      </view>
    </view>

    <!-- 加载状态 -->
    <view v-if="loading" class="flex-1 flex flex-col items-center justify-center gap-3 px-6">
      <view class="w-8 h-8 rounded-full border-2 border-[#fff5d3]/30 border-t-[#fff5d3] animate-spin"></view>
      <text class="text-[#fff5d3]/85 text-sm">正在加载英雄名单...</text>
    </view>

    <!-- 加载失败（带重试） -->
    <view
      v-else-if="loadError && heroes.length === 0"
      class="flex-1 flex flex-col items-center justify-center gap-3 px-6 text-center"
    >
      <text class="i-lucide-alert-circle w-10 h-10 text-[#fff5d3]/80"></text>
      <text class="text-[#fff5d3] text-sm">{{ loadError }}</text>
      <view
        @tap="fetchHeroes"
        class="mt-1 h-9 px-5 rounded-full bg-[#fff5d3] text-[#bc0300] text-xs font-medium inline-flex items-center gap-1.5 active:opacity-85"
      >
        <text class="i-lucide-refresh-cw w-3.5 h-3.5"></text>
        <text class="leading-none">重新加载</text>
      </view>
    </view>

    <!-- 名单滚动区（含上下渐隐遮罩） -->
    <view v-else-if="heroes.length > 0" class="relative flex-1 min-h-0 flex flex-col">
      <!-- 顶部渐隐 -->
      <view
        class="pointer-events-none absolute top-0 left-0 right-0 h-4 z-10"
        style="background: linear-gradient(to bottom, #bc0300, rgba(188, 3, 0, 0));"
      ></view>

      <scroll-view
        :scroll-y="true"
        :scroll-top="scrollTop"
        :enhanced="true"
        :show-scrollbar="false"
        class="flex-1 h-[1px]"
      >
        <!-- 搜索无匹配 -->
        <view
          v-if="displayHeroes.length === 0"
          class="py-14 px-6 text-center flex flex-col items-center gap-3"
        >
          <text class="i-lucide-search-x w-9 h-9 text-[#fff5d3]/60"></text>
          <text class="text-sm text-[#fff5d3]/85">
            未找到包含「{{ trimmedKeyword }}」的名单
          </text>
          <view
            @tap="clearSearch"
            class="h-8 px-4 rounded-full border border-[#fff5d3]/50 text-[#fff5d3] text-xs inline-flex items-center active:opacity-75"
          >
            <text class="leading-none">查看全部名单</text>
          </view>
        </view>

        <!-- 双列荣誉铭牌 -->
        <view v-else class="grid grid-cols-2 gap-2.5 px-4 pt-2 pb-6">
          <view
            v-for="(hero, index) in displayHeroes"
            :key="`${hero}-${index}`"
            :class="[
              'rounded-lg border py-2 px-2 text-center flex items-center justify-center',
              trimmedKeyword ? 'border-[#fff5d3]/65' : 'border-[#fff5d3]/30'
            ]"
            :style="{
              background: trimmedKeyword
                ? 'rgba(255, 245, 211, 0.12)'
                : 'rgba(255, 245, 211, 0.05)'
            }"
          >
            <text class="text-sm text-[#fff5d3] leading-snug">{{ hero }}</text>
          </view>
        </view>
      </scroll-view>

      <!-- 底部渐隐 -->
      <view
        class="pointer-events-none absolute bottom-0 left-0 right-0 h-5 z-10"
        style="background: linear-gradient(to top, #bc0300, rgba(188, 3, 0, 0));"
      ></view>
    </view>

    <!-- 空状态 -->
    <view v-else class="flex-1 flex items-center justify-center px-6">
      <text class="text-[#fff5d3]/60 text-sm">暂无英雄名单</text>
    </view>

    <!-- 底部致谢与分享 -->
    <view
      v-if="heroes.length > 0"
      class="relative z-10 shrink-0 pt-2 px-4 text-center flex flex-col items-center gap-1.5"
      style="padding-bottom: calc(16px + env(safe-area-inset-bottom));"
    >
      <text class="text-[#fff5d3]/85 text-xs">答疑、投稿资料、分享信息、友善帮助</text>
      <text class="text-[#fff5d3]/85 text-xs">欢迎一起拥抱开源，江理一起来学</text>
      <button
        open-type="share"
        class="hero-share-btn mt-1 h-8 px-4 rounded-full border border-[#fff5d3]/45 text-[#fff5d3] text-xs font-medium inline-flex items-center justify-center gap-1.5 active:opacity-80"
        style="background: rgba(255, 245, 211, 0.08);"
      >
        <text class="i-lucide-share-2 w-3.5 h-3.5"></text>
        <text class="leading-none">分享英雄榜</text>
      </button>
    </view>
  </view>
</template>

<script setup>
import { ref, computed, nextTick, onMounted } from 'vue'
import { heroAPI } from '../../api'
import Taro from '@tarojs/taro'

const sortTabs = [
  { label: '随机排序', value: 'random' },
  { label: '提名顺序', value: 'original' },
]

const heroes = ref([])
const shuffledHeroes = ref([])
const loading = ref(false)
const loadError = ref('')
const viewMode = ref('random')
const searchKeyword = ref('')
const scrollTop = ref(0)

const trimmedKeyword = computed(() => searchKeyword.value.trim())

const shuffleList = (list) => {
  const result = [...list]
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}

const baseHeroes = computed(() => (
  viewMode.value === 'random' ? shuffledHeroes.value : heroes.value
))

const displayHeroes = computed(() => {
  const kw = trimmedKeyword.value.toLowerCase()
  if (!kw) return baseHeroes.value
  return baseHeroes.value.filter((name) => String(name).toLowerCase().includes(kw))
})

const scrollToTop = () => {
  scrollTop.value = scrollTop.value === 0 ? 1 : 0
  nextTick(() => {
    scrollTop.value = 0
  })
}

const onSearchInput = (e) => {
  if (e?.detail?.value !== undefined) {
    searchKeyword.value = String(e.detail.value)
  }
  scrollToTop()
}

const clearSearch = () => {
  searchKeyword.value = ''
  scrollToTop()
}

const switchView = (mode) => {
  if (mode === 'random') {
    viewMode.value = 'random'
    shuffledHeroes.value = shuffleList(heroes.value)
    scrollToTop()
    return
  }
  if (viewMode.value === mode) return
  viewMode.value = mode
  scrollToTop()
}

const fetchHeroes = async () => {
  try {
    loading.value = true
    loadError.value = ''
    const response = await heroAPI.getHeroes({ silent: true })

    if (Array.isArray(response)) {
      heroes.value = response
      shuffledHeroes.value = shuffleList(response)
    } else {
      heroes.value = []
      shuffledHeroes.value = []
    }
  } catch (error) {
    console.error('获取英雄名单失败:', error)
    heroes.value = []
    shuffledHeroes.value = []
    loadError.value = '英雄名单加载失败，请检查网络后重试'
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  fetchHeroes()
})

Taro.useShareAppMessage(() => ({
  title: heroes.value.length > 0
    ? `江理一起来学 · 英雄榜（致敬 ${heroes.value.length} 位贡献者）`
    : '江理一起来学 · 英雄榜',
  path: '/pages/hero/index',
}))

Taro.useShareTimeline(() => ({
  title: heroes.value.length > 0
    ? `江理一起来学 · 英雄榜（致敬 ${heroes.value.length} 位贡献者）`
    : '江理一起来学 · 英雄榜',
}))
</script>

<style>
page {
  background-color: #bc0300;
}

.hero-share-btn {
  margin: 0;
  line-height: normal;
}

.hero-share-btn::after {
  border: none;
}
</style>
