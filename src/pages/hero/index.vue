<template>
  <view class="h-screen flex flex-col overflow-hidden bg-[#bc0300] text-[#fff5d3]">
    <!-- 头部标题 -->
    <view class="relative shrink-0 pt-8 pb-6">
      <view class="absolute left-0 top-0 z-10 flex flex-col">
          <text class="font-serif text-white/20 text-4xl font-bold">TOGETHER FOR</text>
          <text class="font-serif text-white/20 text-4xl font-bold">STUDY</text>
          <text class="font-serif text-white/20 text-4xl font-bold">HERO</text>
      </view>
      <text class="block text-2xl font-normal mb-2 text-center">江理一起来学</text>
      <text class="block text-3xl font-bold text-center">英雄榜</text>
    </view>

    <!-- 描述文字 -->
    <view class="shrink-0 text-center px-8 pb-6">
      <text class="text-base leading-relaxed">
        Ta们为一起来学的资源共享和信息差弥补事业作出了不可磨灭的贡献，致敬平凡的伟大
      </text>
    </view>

    <!-- 排序切换 -->
    <view v-if="!loading && heroes.length > 0" class="shrink-0 flex justify-center gap-3 px-4 pb-6">
      <view
        v-for="tab in sortTabs"
        :key="tab.value"
        :class="[
          'px-4 py-1 border text-sm rounded-full',
          viewMode === tab.value
            ? 'bg-[#fff5d3] text-[#bc0300] border-[#fff5d3]'
            : 'border-[#fff5d3]/40 text-[#fff5d3]/80'
        ]"
        @tap="switchView(tab.value)"
      >
        <text class="text-sm">{{ tab.label }}</text>
      </view>
    </view>

    <!-- 加载状态 -->
    <view v-if="loading" class="flex-1 flex flex-col items-center justify-center py-20">
      <view class="w-15 h-15 mb-5 rounded-full border-2 border-[#fff5d3]/30 border-t-[#fff5d3] animate-spin"></view>
      <text class="text-[#fff5d3] text-sm opacity-80">正在加载英雄名单...</text>
    </view>

    <!-- 名单：连续滚动，随机排序每次进入打乱 -->
    <view v-else-if="heroes.length > 0" id="hero-list-wrap" class="relative flex-1 min-h-0">
      <scroll-view
        :key="`hero-list-${viewMode}`"
        :scroll-y="true"
        class="h-full"
        :style="listHeight ? { height: listHeight + 'px' } : {}"
        :enhanced="true"
        :show-scrollbar="false"
      >
        <view class="grid grid-cols-2 gap-2 px-4 pb-6">
          <view
            v-for="(hero, index) in displayHeroes"
            :key="`${hero}-${index}`"
            class="border border-[#fff5d3]/30 p-1 text-center flex items-center justify-center"
          >
            <text class="text-sm text-[#fff5d3] leading-snug">{{ hero }}</text>
          </view>
        </view>
      </scroll-view>
    </view>

    <!-- 空状态 -->
    <view v-else class="flex-1 flex items-center justify-center py-20">
      <text class="text-[#fff5d3] text-sm opacity-60">暂无英雄名单</text>
    </view>

    <!-- 底部信息 -->
    <view v-if="heroes.length > 0" class="shrink-0 pt-3 pb-6 text-center flex flex-col items-center gap-2 px-4">
      <text class="text-[#fff5d3] text-sm">总计 {{ heroes.length }} 人</text>
      <text class="text-[#fff5d3] text-sm">答疑、投稿资料、分享信息、友善帮助</text>
      <text class="text-[#fff5d3] text-sm">欢迎一起拥抱开源，江理一起来学</text>
    </view>
  </view>
</template>

<script setup>
import { ref, computed, nextTick, onMounted } from 'vue'
import { heroAPI } from '../../api'
import Taro from '@tarojs/taro'

const sortTabs = [
  { label: '随机排序', value: 'random' },
  { label: '提名顺序', value: 'original' }
]

const heroes = ref([])
const loading = ref(false)
const viewMode = ref('random')
const listHeight = ref(0)

const displayHeroes = computed(() => (
  viewMode.value === 'random' ? shuffleList(heroes.value) : heroes.value
))

function shuffleList(list) {
  const result = [...list]
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}

// scroll-view 需要确定高度，按容器实测高度设置，测量失败时用窗口高度估算
const layoutList = async () => {
  if (heroes.value.length === 0) {
    return
  }

  await nextTick()
  const height = await new Promise((resolve) => {
    const query = Taro.createSelectorQuery()
    query.select('#hero-list-wrap').boundingClientRect()
    query.exec((result) => {
      resolve(result?.[0]?.height || 0)
    })
  })

  const windowHeight = Taro.getWindowInfo().windowHeight || 667
  listHeight.value = Math.floor(height || Math.max(240, windowHeight - 420))
}

const switchView = (mode) => {
  if (viewMode.value === mode) {
    return
  }
  viewMode.value = mode
  layoutList()
}

// 获取英雄名单
const fetchHeroes = async () => {
  try {
    loading.value = true
    const response = await heroAPI.getHeroes()

    if (Array.isArray(response)) {
      heroes.value = response
    } else {
      heroes.value = []
    }
  } catch (error) {
    console.error('获取英雄名单失败:', error)

    heroes.value = []
  } finally {
    loading.value = false
  }

  await layoutList()
}

onMounted(() => {
  fetchHeroes()
})

Taro.useShareAppMessage((res) => {
    if (res.from === 'button') {
    }
    return {
      title: '江理一起来学小程序',
      path: '/pages/discover/index',
    }
  })

Taro.useShareTimeline((res) => {
    if (res.from === 'button') {
    }
    return {
      title: '江理一起来学小程序',
      path: '/pages/discover/index',
    }
  })
</script>
