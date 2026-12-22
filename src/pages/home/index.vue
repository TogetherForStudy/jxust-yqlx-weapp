<!-- eslint-disable vue/multi-word-component-names -->
<template>
  <page-meta
    :page-style="mergedPageStyle"
    :background-color="themeStore.nativeTheme.pageBg"
    :background-text-style="themeStore.nativeTheme.backgroundTextStyle"
  />
  <view
    class="min-h-screen bg-page flex flex-col text-fg"
    :class="themeStore.rootClass"
  >
    <!-- 顶部栏 -->
    <view v-if="authStore.isLoggedIn" class="flex items-center justify-between px-4 py-1 bg-surface border-b border-line">
      <view class="flex items-center gap-1.5 flex-1 min-w-0 mr-2" @tap="handleWordTap">
        <text class="i-lucide-book w-4 h-4 text-brand shrink-0"></text>
        <template v-if="dailyCard">
          <text class="text-sm text-fg font-medium truncate">{{ dailyCard.cue }}</text>
          <text v-if="prompting" class="text-sm text-brand shrink-0">还记得吗？</text>
          <text v-else class="text-sm text-fg-muted truncate">{{ dailyCard.meaning }}</text>
        </template>
        <text v-else class="text-sm text-fg-subtle">{{ loadingWord ? '加载中...' : '每日一词 · 点击重试' }}</text>
      </view>
      <view @tap="showSettingsModal" class="i-lucide-settings w-4.5 h-4.5 text-fg-muted"></view>
    </view>

    <!-- 卡片区域 -->
    <view class="flex flex-col space-y-4 py-4">
      <component
        v-for="card in orderedCards"
        :key="card.name"
        :is="card.component"
        @modal-visibility-change="onChildModalVisibilityChange"
      />
    </view>

    <!-- 每日一词详情弹窗 -->
    <view
      v-if="isWordDetailVisible && dailyWord"
      class="fixed inset-0 z-50 flex items-center justify-center px-4"
      :catch-move="true"
      @tap.self="hideWordDetail"
    >
      <view class="absolute inset-0 bg-overlay" @tap="hideWordDetail"></view>
      <view
        class="relative bg-surface rounded-xl w-full max-w-md shadow-xl overflow-hidden"
      >
        <view class="px-5 pt-4 pb-3 shrink-0 border-b border-line">
          <view class="flex items-center justify-between mb-2">
            <view class="flex items-center gap-2">
              <text class="i-lucide-book w-5 h-5 text-brand"></text>
              <text class="text-lg font-semibold text-fg">{{ dailyWord.word }}</text>
            </view>
            <text @tap="hideWordDetail" class="i-lucide-x w-5 h-5 text-fg-subtle"></text>
          </view>

          <view class="flex items-center justify-between text-xs text-fg-subtle">
            <text>左右滑动切换单词</text>
            <text>{{ isRefreshingWord ? '加载新词中...' : '' }}</text>
          </view>
        </view>

        <!-- 用原生 scroll-view 承载滚动：滚到边界后剩余手势由外层 catch-move 截断，不会传给页面 -->
        <scroll-view
          :scroll-y="true"
          style="max-height: 64vh;"
          @touchstart="handleWordTouchStart"
          @touchend="handleWordTouchEnd"
        >
          <view class="px-5 py-4">
            <view v-if="dailyWord" class="space-y-4">
              <view v-if="dailyCard && dailyWord === dailyCard.entry && dailyCard.cue !== dailyWord.word" class="text-sm">
                <text class="text-brand font-medium">{{ dailyCard.cue }}</text>
                <text class="text-fg ml-2">{{ dailyCard.meaning }}</text>
              </view>
              <!-- 单词 -->
              <view class="border-b border-line pb-3">
                <view v-if="dailyWord.phonetic_uk" class="mt-1 flex items-center gap-2">
                  <text class="text-sm text-fg-muted">英 /{{ dailyWord.phonetic_uk }}/</text>
                  <text v-if="dailyWord.phonetic_us" class="text-sm text-fg-muted">美 /{{ dailyWord.phonetic_us }}/</text>
                </view>
              </view>

              <!-- 翻译 -->
              <view v-if="dailyWord.trans && dailyWord.trans.length > 0" class="space-y-2">
                <text class="text-sm font-semibold text-fg">释义</text>
                <view v-for="(item, index) in dailyWord.trans" :key="index" class="text-sm">
                  <text v-if="item.pos" class="text-brand font-medium">{{ item.pos }} </text>
                  <text class="text-fg">{{ item.cn }}</text>
                </view>
              </view>

              <!-- 例句 -->
              <view v-if="dailyWord.sentences && dailyWord.sentences.length > 0" class="space-y-2">
                <text class="text-sm font-semibold text-fg">例句</text>
                <view v-for="(item, index) in dailyWord.sentences" :key="index" class="space-y-1">
                  <text class="text-sm text-fg block">{{ item.c }}</text>
                  <text class="text-sm text-fg-muted block">{{ item.cn }}</text>
                </view>
              </view>

              <!-- 短语 -->
              <view v-if="dailyWord.phrases && dailyWord.phrases.length > 0" class="space-y-2">
                <text class="text-sm font-semibold text-fg">常用短语</text>
                <view v-for="(item, index) in dailyWord.phrases" :key="index" class="space-y-1">
                  <text class="text-sm text-fg block">{{ item.c }}</text>
                  <text class="text-sm text-fg-muted block">{{ item.cn }}</text>
                </view>
              </view>

              <!-- 同义词 -->
              <view v-if="dailyWord.synos && dailyWord.synos.length > 0" class="space-y-2">
                <text class="text-sm font-semibold text-fg">同义词</text>
                <view v-for="(item, index) in dailyWord.synos" :key="index" class="space-y-1">
                  <text v-if="item.pos" class="text-sm text-brand font-medium block">{{ item.pos }}</text>
                  <text class="text-sm text-fg block">{{ item.cn }}</text>
                  <text v-if="item.ws" class="text-sm text-fg-muted block">{{ item.ws.join(', ') }}</text>
                </view>
              </view>

              <!-- 相关词 -->
              <view v-if="dailyWord.rel_words && dailyWord.rel_words.rels && dailyWord.rel_words.rels.length > 0" class="space-y-2">
                <text class="text-sm font-semibold text-fg">相关词</text>
                <view class="text-sm text-fg-muted mb-1">词根: {{ dailyWord.rel_words.root }}</view>
                <view v-for="(rel, index) in dailyWord.rel_words.rels" :key="index" class="space-y-1">
                  <text v-if="rel.pos" class="text-sm text-brand font-medium block">{{ rel.pos }}</text>
                  <view v-if="rel.words" class="space-y-1">
                    <view v-for="(word, wIndex) in rel.words" :key="wIndex" class="pl-2">
                      <text class="text-sm text-fg">{{ word.c }}</text>
                      <text class="text-sm text-fg-muted"> - {{ word.cn }}</text>
                    </view>
                  </view>
                </view>
              </view>
            </view>

            <view v-else class="text-center py-8 text-fg-subtle">
              加载中...
            </view>
          </view>
        </scroll-view>
      </view>
    </view>

    <!-- 设置弹窗 -->
    <view
      v-if="isSettingsVisible"
      class="fixed inset-0 z-50 flex items-center justify-center px-4"
      :catch-move="true"
      @tap.self="hideSettingsModal"
    >
      <view class="absolute inset-0 bg-overlay"></view>
      <view class="relative bg-surface rounded-xl w-full max-w-md shadow-xl overflow-hidden">
        <view class="px-5 pt-4 pb-2 shrink-0">
          <view class="flex items-center justify-between mb-3">
            <view class="flex items-center gap-2">
              <text class="i-lucide-grip-vertical w-4 h-4 text-fg-subtle"></text>
              <text class="text-base font-medium text-fg">卡片顺序</text>
            </view>
            <text @tap="hideSettingsModal" class="i-lucide-x w-5 h-5 text-fg-subtle"></text>
          </view>

          <view class="text-xs text-fg-subtle">点击箭头调整顺序</view>
        </view>

        <!-- 卡片列表 -->
        <scroll-view :scroll-y="true" class="shrink" style="max-height: 60vh;">
          <view class="px-5 pb-1 space-y-2">
            <view
              v-for="(card, index) in sortableCards"
              :key="card.name"
              class="bg-page rounded-lg px-3 py-1 flex items-center justify-between border border-line"
            >
              <view class="flex items-center gap-2.5">
                <text :class="card.iconClass + ' w-4 h-4'"></text>
                <text class="text-fg">{{ card.label }}</text>
              </view>

              <view class="flex items-center gap-1">
                <view
                  @tap="moveUp(index)"
                  class="p-1.5 rounded hover:bg-line transition-colors"
                  :class="{ 'opacity-30': index === 0 }"
                >
                  <text class="i-lucide-chevron-up w-4 h-4 text-fg-muted"></text>
                </view>
                <view
                  @tap="moveDown(index)"
                  class="p-1.5 rounded hover:bg-line transition-colors"
                  :class="{ 'opacity-30': index === sortableCards.length - 1 }"
                >
                  <text class="i-lucide-chevron-down w-4 h-4 text-fg-muted"></text>
                </view>
              </view>
            </view>
          </view>
        </scroll-view>

        <view class="px-5 pt-4 pb-5 shrink-0 flex gap-2.5">
          <view
            @tap="resetOrder"
            class="flex-1 py-2.5 bg-surface-muted rounded-lg text-center text-sm text-fg-muted font-medium"
          >
            恢复默认
          </view>
          <view
            @tap="saveOrder"
            class="flex-1 py-2.5 bg-brand rounded-lg text-center text-sm text-white font-medium"
          >
            保存
          </view>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup>
import { useThemePage } from '../../composables/useThemePage'
import { useDailyWord } from '../../composables/useDailyWord'
import { ref, shallowRef, computed, onMounted, watch } from 'vue'
import Taro from '@tarojs/taro'
import TodayCourse from './components/TodayCourse.vue'
import CountdownCard from './components/CountdownCard.vue'
import MealCard from './components/MealCard.vue'
import StudyTaskCard from './components/StudyTaskCard.vue'
import NotificationCard from './components/NotificationCard.vue'
import PomodoroCard from './components/PomodoroCard.vue'
import { useAuthStore } from '../../stores/auth'
import { useShareAppMessage, useShareTimeline } from '@tarojs/taro'
import { dictionaryAPI } from '../../api'

const themeStore = useThemePage()

const authStore = useAuthStore()

const updateManager = Taro.getUpdateManager()

// 详情弹窗的滑动历史与首页今日词分开。
const WORD_BUFFER_SIZE = 5
const wordBuffer = shallowRef([])
const currentWordIndex = ref(-1)
const dailyWord = computed(() => {
  return wordBuffer.value[currentWordIndex.value] || null
})
const isWordDetailVisible = ref(false)
const isRefreshingWord = ref(false)
const isSettingsVisible = ref(false)
// 子组件（如番茄钟排行榜）弹窗显隐，用于锁定页面滚动，避免滚动穿透
const isChildModalVisible = ref(false)
// 有弹层打开时锁定页面滚动。通过 page-meta 的 page-style 给原生 page 元素加
// overflow:hidden，而不是改内容容器的高度/overflow——后者会重置滚动位置，
// 导致关闭弹层后页面跳回顶部。
const isAnyModalVisible = computed(() => isWordDetailVisible.value || isSettingsVisible.value || isChildModalVisible.value)
const { card: dailyCard, prompting, loading: loadingWord, load: loadWord, markViewed } = useDailyWord(isAnyModalVisible)
const mergedPageStyle = computed(() => {
  const base = themeStore.pageStyle
  return isAnyModalVisible.value ? `${base} overflow: hidden;` : base
})
const onChildModalVisibilityChange = (visible) => {
  isChildModalVisible.value = visible
}
const wordTouchState = ref({
  startX: 0,
  startY: 0,
  startTime: 0
})

// 默认卡片配置
const defaultCards = [
  { name: 'TodayCourse', label: '今日课程', iconClass: 'i-lucide-book-open text-brand', component: TodayCourse },
  { name: 'NotificationCard', label: '通知公告', iconClass: 'i-lucide-bell text-warning', component: NotificationCard },
  { name: 'MealCard', label: '今天吃什么', iconClass: 'i-lucide-utensils text-warning', component: MealCard },
  { name: 'StudyTaskCard', label: '学习任务', iconClass: 'i-lucide-clipboard-check text-success', component: StudyTaskCard },
  { name: 'PomodoroCard', label: '番茄钟', iconClass: 'i-lucide-timer-reset text-danger', component: PomodoroCard },
  { name: 'CountdownCard', label: '倒数日', iconClass: 'i-lucide-timer text-purple-500', component: CountdownCard }
]

// 当前卡片顺序
const cardOrder = ref([])
const sortableCards = ref([])

// 按顺序排列的卡片
const orderedCards = computed(() => {
  return cardOrder.value.map(name =>
    defaultCards.find(card => card.name === name)
  ).filter(Boolean)
})

const normalizeCardOrder = (savedOrder) => {
  const defaultOrder = defaultCards.map(card => card.name)
  if (!Array.isArray(savedOrder) || savedOrder.length === 0) {
    return defaultOrder
  }

  const validCardNames = new Set(defaultCards.map(card => card.name))
  const normalizedOrder = savedOrder.filter(name => validCardNames.has(name))
  const missingCards = defaultOrder.filter(name => !normalizedOrder.includes(name))
  const previousDefaultOrder = defaultOrder.filter(name => normalizedOrder.includes(name))
  const followsPreviousDefault = missingCards.length > 0
    && normalizedOrder.length === previousDefaultOrder.length
    && normalizedOrder.every((name, index) => name === previousDefaultOrder[index])

  // 旧版本会保存当时完整的默认顺序。新增卡片后按新的默认位置插入。
  if (followsPreviousDefault) {
    return defaultOrder
  }

  return [...normalizedOrder, ...missingCards]
}

// 初始化卡片顺序
const initCardOrder = () => {
  try {
    const savedOrder = Taro.getStorageSync('homeCardOrder')
    const normalizedOrder = normalizeCardOrder(savedOrder)
    cardOrder.value = normalizedOrder
    Taro.setStorageSync('homeCardOrder', normalizedOrder)
  } catch (error) {
    console.error('加载卡片顺序失败:', error)
    cardOrder.value = defaultCards.map(card => card.name)
  }
}

// 初始化可排序卡片
const initSortableCards = () => {
  sortableCards.value = cardOrder.value.map((name) => {
    return defaultCards.find(c => c.name === name)
  })
}

// 显示设置弹窗
const showSettingsModal = () => {
  initSortableCards()
  isSettingsVisible.value = true
}

// 隐藏设置弹窗
const hideSettingsModal = () => {
  isSettingsVisible.value = false
}

// 向上移动
const moveUp = (index) => {
  if (index === 0) return

  const temp = [...sortableCards.value]
  // 交换位置
  ;[temp[index - 1], temp[index]] = [temp[index], temp[index - 1]]
  sortableCards.value = temp
}

// 向下移动
const moveDown = (index) => {
  if (index === sortableCards.value.length - 1) return

  const temp = [...sortableCards.value]
  // 交换位置
  ;[temp[index], temp[index + 1]] = [temp[index + 1], temp[index]]
  sortableCards.value = temp
}

// 保存顺序
const saveOrder = () => {
  try {
    const newOrder = sortableCards.value.map(card => card.name)
    cardOrder.value = newOrder
    Taro.setStorageSync('homeCardOrder', newOrder)
    Taro.showToast({
      title: '保存成功',
      icon: 'success'
    })
    hideSettingsModal()
  } catch (error) {
    console.error('保存卡片顺序失败:', error)
    Taro.showToast({
      title: '保存失败',
      icon: 'error'
    })
  }
}

// 恢复默认顺序
const resetOrder = () => {
  sortableCards.value = [...defaultCards]
  Taro.showToast({
    title: '已恢复默认',
    icon: 'success'
  })
}

const handleWordTap = () => {
  if (!dailyCard.value) return loadWord()
  wordBuffer.value = [dailyCard.value.entry]
  currentWordIndex.value = 0
  isWordDetailVisible.value = true
  markViewed()
}

// 隐藏单词详情
const hideWordDetail = () => {
  isWordDetailVisible.value = false
  wordBuffer.value = []
  currentWordIndex.value = -1
  isRefreshingWord.value = false
  resetWordTouchState()
}

const resetWordTouchState = () => {
  wordTouchState.value = {
    startX: 0,
    startY: 0,
    startTime: 0
  }
}

const showPreviousWord = () => {
  if (currentWordIndex.value <= 0) {
    return false
  }

  currentWordIndex.value -= 1
  return true
}

const showNextWord = async () => {
  if (currentWordIndex.value < wordBuffer.value.length - 1) {
    currentWordIndex.value += 1
    return
  }

  const buffer = wordBuffer.value
  let word
  isRefreshingWord.value = true
  try {
    word = await dictionaryAPI.getRandomWord({ silent: true })
  } catch {
    if (wordBuffer.value === buffer) {
      Taro.showToast({ title: '刷新失败', icon: 'none' })
    }
    return
  } finally {
    if (wordBuffer.value === buffer) isRefreshingWord.value = false
  }
  // 关闭再打开弹窗时，丢弃上次滑动的迟到响应。
  if (wordBuffer.value !== buffer) return
  if (!word?.word || word.source === 'system') {
    Taro.showToast({ title: '暂无更多词条', icon: 'none' })
    return
  }
  wordBuffer.value = [...buffer, word].slice(-WORD_BUFFER_SIZE)
  currentWordIndex.value = wordBuffer.value.length - 1
}

const handleWordTouchStart = (e) => {
  const touch = e.touches?.[0]
  if (!touch) return

  wordTouchState.value = {
    startX: touch.clientX,
    startY: touch.clientY,
    startTime: Date.now()
  }
}

const handleWordTouchEnd = async (e) => {
  if (!isWordDetailVisible.value || isRefreshingWord.value) {
    resetWordTouchState()
    return
  }

  const touch = e.changedTouches?.[0]
  if (!touch) {
    resetWordTouchState()
    return
  }

  const deltaX = touch.clientX - wordTouchState.value.startX
  const deltaY = touch.clientY - wordTouchState.value.startY
  const deltaTime = Date.now() - wordTouchState.value.startTime
  const isHorizontalSwipe = Math.abs(deltaX) > 50 &&
    Math.abs(deltaX) > Math.abs(deltaY) &&
    deltaTime < 500
  const isValidLeftSwipe = deltaX < -50 &&
    isHorizontalSwipe
  const isValidRightSwipe = deltaX > 50 &&
    isHorizontalSwipe

  if (isValidLeftSwipe) {
    await showNextWord()
  } else if (isValidRightSwipe) {
    showPreviousWord()
  }

  resetWordTouchState()
}

onMounted(() => {
  initCardOrder()
})

watch(dailyCard, hideWordDetail)

updateManager.onUpdateReady(function () {
  wx.showModal({
    title: '更新提示',
    content: '重新启动小程序以使用新版本',
    success: function (res) {
      if (res.confirm) {
        // 新的版本已经下载好，调用 applyUpdate 应用新版本并重启
        updateManager.applyUpdate()
      }
    }
  })
})

useShareAppMessage((res) => {
  if (res.from === 'button') {
  }
  return {
    title: '江理一起来学小程序',
    path: '/pages/home/index',
  }
})

useShareTimeline((res) => {
  if (res.from === 'button') {
  }
  return {
    title: '江理一起来学小程序',
    path: '/pages/home/index',
  }
})
</script>

