<template>
  <AppModal
    title="考试成绩记录"
    :subtitle="projectName || '本地保存最近 30 次成绩'"
    icon="i-lucide-trophy"
    sheet
    @close="$emit('close')"
  >
    <template #actions>
      <view
        v-if="scores.length > 0"
        class="px-2.5 py-1 mr-1 rounded-full text-xs text-danger active:bg-danger-soft whitespace-nowrap"
        @tap="handleClearAll"
      >
        清空
      </view>
    </template>

    <view class="flex flex-col">
      <!-- 顶部成绩总览 -->
      <view v-if="scores.length > 0" class="px-4 pt-3 pb-2.5 border-b border-line space-y-2.5 shrink-0">
        <view class="grid grid-cols-3 gap-2 py-2.5 px-2 rounded-xl bg-page text-center">
          <view>
            <view class="text-base font-bold text-fg">{{ summary.count }}</view>
            <view class="text-xs text-fg-muted mt-0.5">完成次数</view>
          </view>
          <view>
            <view class="text-base font-bold text-success">{{ summary.bestAccuracy }}%</view>
            <view class="text-xs text-fg-muted mt-0.5">最高正确率</view>
          </view>
          <view>
            <view class="text-base font-bold text-brand">{{ summary.avgAccuracy }}%</view>
            <view class="text-xs text-fg-muted mt-0.5">平均正确率</view>
          </view>
        </view>

        <!-- 类型筛选 -->
        <view v-if="filterTabs.length > 1" class="flex items-center gap-1.5 flex-wrap">
          <view
            v-for="tab in filterTabs"
            :key="tab.key"
            class="px-2.5 py-1 rounded-full text-xs whitespace-nowrap transition-colors"
            :class="activeFilter === tab.key ? 'bg-brand text-white font-medium' : 'bg-surface-muted text-fg-muted'"
            @tap="activeFilter = tab.key"
          >
            {{ tab.label }} {{ tab.count }}
          </view>
        </view>
      </view>

      <!-- 成绩列表（明确 :scroll-y="true" + 明确高度） -->
      <scroll-view
        :scroll-y="true"
        class="w-full"
        :style="listScrollStyle"
      >
        <view class="px-4 py-2">
          <view v-if="filteredScores.length === 0" class="py-12 text-center text-xs text-fg-subtle">
            暂无考试或模拟抽测成绩记录
          </view>
          <view v-else class="divide-y divide-line">
            <view
              v-for="record in filteredScores"
              :key="record.id"
              class="py-3 flex items-center justify-between gap-3"
            >
              <!-- 左侧分数徽标 -->
              <view
                class="w-16 h-12 rounded-xl flex flex-col items-center justify-center shrink-0"
                :class="getScoreBadgeClass(record.accuracy)"
              >
                <text class="text-base font-bold leading-none">{{ record.accuracy }}%</text>
                <text class="text-xs leading-none mt-1 opacity-85">{{ getScoreGradeText(record.accuracy) }}</text>
              </view>

              <!-- 中间明细 -->
              <view class="flex-1 min-w-0">
                <view class="flex items-center gap-1.5 min-w-0">
                  <text class="text-sm font-medium text-fg truncate">
                    {{ record.scopeLabel || '考试模式' }}
                  </text>
                </view>
                <view class="text-xs text-fg-muted mt-1">
                  对 {{ record.correct }} · 错 {{ record.wrong }}
                  <text v-if="record.judged < record.total"> · 共 {{ record.total }} 题</text>
                  <text v-if="record.durationSec > 0"> · {{ formatDuration(record.durationSec) }}</text>
                </view>
                <view class="text-xs text-fg-subtle mt-0.5">
                  {{ formatScoreTime(record.timestamp) }}
                </view>
              </view>

              <!-- 删除单条 -->
              <view
                class="w-8 h-8 flex items-center justify-center rounded-full text-fg-subtle active:bg-danger-soft active:text-danger shrink-0"
                @tap="handleDeleteOne(record.id)"
              >
                <text class="i-lucide-trash-2 w-4 h-4"></text>
              </view>
            </view>
          </view>
        </view>
      </scroll-view>
    </view>
  </AppModal>
</template>

<script setup>
import { ref, computed } from 'vue'
import Taro from '@tarojs/taro'
import AppModal from '../../../components/AppModal.vue'
import {
  formatDuration,
  formatScoreTime,
  deleteProjectScore,
  clearProjectScores,
} from '../storage'

const props = defineProps({
  projectId: {
    type: Number,
    required: true,
  },
  projectName: {
    type: String,
    default: '',
  },
  scores: {
    type: Array,
    default: () => [],
  },
})

const emit = defineEmits(['close', 'updated'])

const activeFilter = ref('all')

const summary = computed(() => {
  const list = props.scores || []
  if (!list.length) return { count: 0, bestAccuracy: 0, avgAccuracy: 0 }
  let best = 0
  let sum = 0
  for (const item of list) {
    const acc = Number(item.accuracy || 0)
    if (acc > best) best = acc
    sum += acc
  }
  return {
    count: list.length,
    bestAccuracy: best,
    avgAccuracy: Math.round(sum / list.length),
  }
})

const filterTabs = computed(() => {
  const list = props.scores || []
  const defs = [
    { key: 'all', label: '全部', count: list.length },
    { key: 'allScope', label: '全量考试', count: list.filter((i) => i.scopeType === 'all').length },
    { key: 'mock', label: '随机抽测', count: list.filter((i) => i.scopeType === 'mock').length },
    { key: 'group', label: '分组', count: list.filter((i) => i.scopeType === 'group').length },
    { key: 'wrongbook', label: '错题本', count: list.filter((i) => i.scopeType === 'wrongbook').length },
    { key: 'sessionWrong', label: '错题复盘', count: list.filter((i) => i.scopeType === 'sessionWrong').length },
  ]
  return defs.filter((d) => d.key === 'all' || d.count > 0)
})

const filteredScores = computed(() => {
  const list = props.scores || []
  if (activeFilter.value === 'all') return list
  if (activeFilter.value === 'allScope') {
    return list.filter((item) => item.scopeType === 'all')
  }
  return list.filter((item) => item.scopeType === activeFilter.value)
})

const listScrollStyle = computed(() => {
  const len = filteredScores.value.length
  if (len <= 3) {
    return { height: `${Math.max(130, len * 84 + 24)}px` }
  }
  return { height: '44vh' }
})

const getScoreBadgeClass = (accuracy) => {
  const acc = Number(accuracy || 0)
  if (acc >= 80) return 'bg-success-soft text-success'
  if (acc >= 60) return 'bg-brand-soft text-brand'
  return 'bg-danger-soft text-danger'
}

const getScoreGradeText = (accuracy) => {
  const acc = Number(accuracy || 0)
  if (acc >= 90) return '优秀'
  if (acc >= 80) return '良好'
  if (acc >= 60) return '及格'
  return '待巩固'
}

const handleDeleteOne = (recordId) => {
  Taro.showModal({
    title: '删除成绩记录',
    content: '确定要删除这条本地成绩记录吗？',
    confirmColor: '#ef4444',
    success(res) {
      if (res.confirm) {
        const next = deleteProjectScore(props.projectId, recordId)
        emit('updated', next)
        Taro.showToast({ title: '已删除', icon: 'none', duration: 900 })
      }
    },
  })
}

const handleClearAll = () => {
  Taro.showModal({
    title: '清空成绩记录',
    content: `确定要清空本项目的全部 ${props.scores.length} 条本地成绩记录吗？`,
    confirmText: '清空',
    confirmColor: '#ef4444',
    success(res) {
      if (res.confirm) {
        clearProjectScores(props.projectId)
        emit('updated', [])
        Taro.showToast({ title: '已清空', icon: 'success', duration: 1000 })
      }
    },
  })
}
</script>
