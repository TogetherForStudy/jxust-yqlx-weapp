<template>
  <AppModal
    title="答题卡"
    :subtitle="summaryText"
    icon="i-lucide-layout-grid"
    sheet
    @close="$emit('close')"
  >
    <view class="flex flex-col">
      <!-- 固定顶部工具区：筛选 + 分段 -->
      <view class="px-4 pt-3 pb-3 border-b border-line shrink-0">
        <!-- 筛选胶囊 -->
        <view class="flex items-center gap-1.5 flex-wrap">
          <view
            v-for="tab in filterTabs"
            :key="tab.key"
            class="px-2.5 py-1 rounded-full text-xs whitespace-nowrap transition-colors"
            :class="activeFilter === tab.key ? 'bg-brand text-white font-medium' : 'bg-surface-muted text-fg-muted'"
            @tap="selectFilter(tab.key)"
          >
            {{ tab.label }} {{ tab.count }}
          </view>
        </view>

        <!-- 超 100 题时百题分段 -->
        <scroll-view
          v-if="pageChunks.length > 1"
          :scroll-x="true"
          class="whitespace-nowrap w-full mt-2.5"
        >
          <view class="inline-flex items-center gap-1.5">
            <view
              v-for="chunk in pageChunks"
              :key="chunk.index"
              class="px-2.5 py-1 rounded-lg text-xs whitespace-nowrap transition-colors"
              :class="activeChunk === chunk.index ? 'bg-brand-soft text-brand font-medium' : 'bg-page text-fg-muted'"
              @tap="activeChunk = chunk.index"
            >
              {{ chunk.label }}
            </view>
          </view>
        </scroll-view>
      </view>

      <!-- 可滚动题号网格区（明确开启 :scroll-y="true" 并设固定高度，确保微信原生流畅滚动） -->
      <scroll-view
        :scroll-y="true"
        class="w-full"
        :style="gridScrollStyle"
      >
        <view class="px-4 py-3">
          <view v-if="visibleItems.length === 0" class="py-12 text-center text-xs text-fg-subtle">
            该筛选下暂无题目
          </view>
          <view v-else class="grid grid-cols-6 gap-2">
            <view
              v-for="item in visibleItems"
              :key="`${item.index}-${item.id}`"
              class="h-10 rounded-xl flex items-center justify-center text-sm transition-transform active:scale-95"
              :class="getCellClass(item)"
              @tap="handleSelect(item.index)"
            >
              <text>{{ item.index + 1 }}</text>
            </view>
          </view>
        </view>
      </scroll-view>

      <!-- 底部清晰图例 + 考试模式交卷入口 -->
      <view class="px-4 py-2.5 border-t border-line flex items-center justify-between gap-2 text-xs text-fg-muted shrink-0">
        <view class="flex items-center gap-3 flex-wrap min-w-0 flex-1">
          <view class="flex items-center gap-1.5">
            <view class="w-2.5 h-2.5 rounded-full bg-brand"></view>
            <text>当前</text>
          </view>
          <template v-if="mode === 'practice'">
            <view class="flex items-center gap-1.5">
              <view class="w-2.5 h-2.5 rounded-full bg-success"></view>
              <text>答对</text>
            </view>
            <view class="flex items-center gap-1.5">
              <view class="w-2.5 h-2.5 rounded-full bg-danger"></view>
              <text>答错</text>
            </view>
          </template>
          <template v-else>
            <view class="flex items-center gap-1.5">
              <view class="w-2.5 h-2.5 rounded-full bg-brand-soft border border-brand"></view>
              <text>已看</text>
            </view>
          </template>
          <view class="flex items-center gap-1.5">
            <view class="w-2.5 h-2.5 rounded-full bg-line"></view>
            <text>未做</text>
          </view>
          <view class="flex items-center gap-1.5">
            <view class="w-2.5 h-2.5 rounded-full bg-warning"></view>
            <text>错题本</text>
          </view>
        </view>
        <view
          v-if="showFinishAction && mode === 'practice' && answeredCount > 0"
          class="px-3 py-1.5 rounded-full bg-brand text-white text-xs font-medium whitespace-nowrap shrink-0 active:opacity-90"
          @tap="$emit('finish')"
        >
          交卷结算
        </view>
      </view>
    </view>
  </AppModal>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import AppModal from '../../../components/AppModal.vue'

const CHUNK_SIZE = 100

const props = defineProps({
  questionIds: {
    type: Array,
    default: () => [],
  },
  currentIndex: {
    type: Number,
    default: 0,
  },
  mode: {
    type: String,
    default: 'practice',
  },
  answerMap: {
    type: Object,
    default: () => ({}),
  },
  wrongBookIds: {
    type: Array,
    default: () => [],
  },
  showFinishAction: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits(['close', 'select', 'finish'])

const activeFilter = ref('all')
const activeChunk = ref(0)

const wrongSet = computed(() => new Set(props.wrongBookIds || []))

const getItemStatus = (qid) => {
  const entry = props.answerMap?.[qid]
  if (!entry) return 'unanswered'

  if (props.mode === 'study') {
    return entry.viewed ? 'viewed' : 'unanswered'
  }

  if (!entry.hasSubmitted) return 'unanswered'
  if (entry.resultStatus === 'correct' || entry.essayMastered === true) return 'correct'
  if (
    entry.resultStatus === 'incorrect' ||
    entry.resultStatus === 'partial' ||
    entry.essayMastered === false
  ) {
    return 'wrong'
  }
  return 'viewed'
}

const allItems = computed(() =>
  (props.questionIds || []).map((id, index) => ({
    id,
    index,
    status: getItemStatus(id),
    inWrongBook: wrongSet.value.has(id),
  }))
)

const counts = computed(() => {
  let unanswered = 0
  let correct = 0
  let wrong = 0
  let viewed = 0
  let wrongBook = 0
  for (const item of allItems.value) {
    if (item.status === 'unanswered') unanswered += 1
    else if (item.status === 'correct') correct += 1
    else if (item.status === 'wrong') wrong += 1
    else if (item.status === 'viewed') viewed += 1
    if (item.inWrongBook) wrongBook += 1
  }
  return {
    all: allItems.value.length,
    unanswered,
    correct,
    wrong,
    viewed,
    wrongBook,
  }
})

const answeredCount = computed(() => Math.max(0, counts.value.all - counts.value.unanswered))

const summaryText = computed(() => {
  const total = counts.value.all
  if (props.mode === 'study') {
    return `已看 ${counts.value.viewed} / ${total} 题`
  }
  const done = total - counts.value.unanswered
  return `已答 ${done}/${total} · 对 ${counts.value.correct} · 错 ${counts.value.wrong}`
})

const filterTabs = computed(() => {
  if (props.mode === 'study') {
    return [
      { key: 'all', label: '全部', count: counts.value.all },
      { key: 'unanswered', label: '未看', count: counts.value.unanswered },
      { key: 'wrongBook', label: '错题本', count: counts.value.wrongBook },
    ]
  }
  return [
    { key: 'all', label: '全部', count: counts.value.all },
    { key: 'unanswered', label: '未做', count: counts.value.unanswered },
    { key: 'wrong', label: '答错', count: counts.value.wrong },
    { key: 'wrongBook', label: '错题本', count: counts.value.wrongBook },
  ]
})

const filteredItems = computed(() => {
  if (activeFilter.value === 'all') return allItems.value
  if (activeFilter.value === 'unanswered') {
    return allItems.value.filter((item) => item.status === 'unanswered')
  }
  if (activeFilter.value === 'wrong') {
    return allItems.value.filter((item) => item.status === 'wrong')
  }
  if (activeFilter.value === 'wrongBook') {
    return allItems.value.filter((item) => item.inWrongBook)
  }
  return allItems.value
})

const pageChunks = computed(() => {
  const list = filteredItems.value
  if (list.length <= CHUNK_SIZE) return []
  const chunks = []
  let idx = 0
  for (let start = 0; start < list.length; start += CHUNK_SIZE) {
    const end = Math.min(start + CHUNK_SIZE, list.length)
    const firstNo = list[start].index + 1
    const lastNo = list[end - 1].index + 1
    chunks.push({
      index: idx,
      start,
      end,
      label: `${firstNo}-${lastNo}`,
    })
    idx += 1
  }
  return chunks
})

const visibleItems = computed(() => {
  if (!pageChunks.value.length) return filteredItems.value
  const chunk = pageChunks.value[activeChunk.value] || pageChunks.value[0]
  return filteredItems.value.slice(chunk.start, chunk.end)
})

// 题量少时贴合内容，题量多时给明确固定高度保证微信小程序 scroll-view 顺畅滚动
const gridScrollStyle = computed(() => {
  const rows = Math.ceil(visibleItems.value.length / 6)
  if (rows <= 4) {
    return { height: `${Math.max(120, rows * 48 + 24)}px` }
  }
  return { height: '44vh' }
})

const selectFilter = (key) => {
  activeFilter.value = key
  activeChunk.value = 0
}

const getCellClass = (item) => {
  if (item.index === props.currentIndex) {
    return 'bg-brand text-white font-semibold'
  }
  if (item.status === 'correct') {
    return 'bg-success-soft text-success font-medium'
  }
  if (item.status === 'wrong') {
    return 'bg-danger-soft text-danger font-medium'
  }
  if (item.inWrongBook) {
    return 'bg-warning-soft text-warning font-medium'
  }
  if (item.status === 'viewed') {
    return 'bg-brand-soft text-brand'
  }
  return 'bg-page text-fg-muted'
}

const handleSelect = (index) => {
  emit('select', index)
}

onMounted(() => {
  if (props.currentIndex >= 0 && props.questionIds.length > CHUNK_SIZE) {
    activeChunk.value = Math.floor(props.currentIndex / CHUNK_SIZE)
  }
})
</script>
