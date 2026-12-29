<template>
  <!-- 倒数日卡片 -->
  <view class="px-4">
    <view class="flex justify-between items-center mb-2">
      <text class="text-fg font-medium">倒数日</text>
      <!-- 非空状态时显示在右上角 -->
      <view
        v-if="authStore.isLoggedIn && countdowns.length > 0"
        class="flex shrink-0 items-center gap-0.5 pl-1 py-1 text-sm text-brand active:opacity-60"
        role="button"
        @tap="showAddModal = true"
      >
        <text class="i-lucide-plus w-4 h-4"></text>
        <text>添加</text>
      </view>
    </view>

    <!-- 倒数日内容 -->
    <view class="bg-surface rounded-xl shadow-sm">
      <!-- 加载状态 -->
      <view v-if="isLoading" class="flex items-center justify-center py-8">
        <text class="text-fg-muted text-sm">加载中...</text>
      </view>

      <!-- 未登录状态 -->
      <view v-else-if="!authStore.isLoggedIn" class="flex flex-col items-center justify-center py-8">
        <view class="i-lucide-clock text-2xl text-fg-subtle mb-2"></view>
        <text class="text-fg-muted text-sm">纪念 · 期待</text>
      </view>

      <view v-else-if="loadFailed && countdowns.length === 0" class="flex flex-col items-center py-8">
        <text class="text-fg-muted text-sm mb-3">倒数日加载失败</text>
        <view class="px-4 py-1.5 rounded-full bg-brand-soft text-brand text-xs font-medium" @tap="reload">
          重新加载
        </view>
      </view>

      <!-- 空状态 -->
      <view v-else-if="countdowns.length === 0" class="flex flex-col items-center justify-center py-8">
        <view class="i-lucide-calendar text-2xl text-fg-subtle mb-2"></view>
        <text class="text-fg-muted text-sm mb-4">纪念 · 期待</text>
        <!-- 空状态时显示在提示下方 -->
        <view
          v-if="authStore.isLoggedIn"
          @tap="showAddModal = true"
          class="bg-brand text-white px-2 py-1 rounded-lg text-sm font-medium flex items-center"
        >
          <text class="i-lucide-plus w-4 h-4 mr-1"></text>
          添加倒数日
        </view>
      </view>

      <view v-else class="p-2.5">
        <view class="grid grid-cols-2 gap-2">
          <view
            v-for="(countdown, index) in displayCountdowns"
            :key="countdown.id"
            class="flex min-w-0 gap-2 rounded-xl px-3 py-2.5 active:opacity-75"
            :class="[
              countdownColor(countdown.daysLeft),
              index % 2 === 0 && index === displayCountdowns.length - 1
                ? 'col-span-2 items-center justify-between'
                : 'flex-col'
            ]"
            role="button"
            @tap="showEditCountdownModal(countdown)"
          >
            <view class="flex-1 min-w-0">
              <text class="line-clamp-2 text-sm font-semibold text-fg break-all">{{ countdown.title }}</text>
              <text class="block text-xs text-fg-muted tabular-nums mt-0.5">{{ formatTargetDate(countdown.target_date) }}</text>
            </view>
            <view class="flex items-baseline gap-1 h-7 shrink-0 font-semibold tabular-nums whitespace-nowrap">
              <text v-if="relativeDays[countdown.daysLeft]" class="text-xl leading-7">{{ relativeDays[countdown.daysLeft] }}</text>
              <template v-else>
                <text class="text-2xl leading-7">{{ Math.abs(countdown.daysLeft) }}</text>
                <text class="text-sm font-medium">{{ countdown.daysLeft > 0 ? '天后' : '天前' }}</text>
              </template>
            </view>
          </view>
        </view>

        <!-- 查看更多按钮 -->
        <view v-if="countdowns.length > 4" class="text-center pt-2.5">
          <view
            @tap="showAllCountdowns = !showAllCountdowns"
            class="inline-flex items-center px-4 py-2 rounded-full bg-surface-muted text-fg-muted text-sm font-medium active:bg-line transition-colors"
          >
            <text class="mr-1">{{ showAllCountdowns ? '收起' : `查看全部 ${countdowns.length} 个` }}</text>
            <text :class="showAllCountdowns ? 'i-lucide-chevron-up' : 'i-lucide-chevron-down'" class="w-4 h-4"></text>
          </view>
        </view>
      </view>
    </view>

    <!-- 添加倒数日弹窗 -->
    <AppModal v-if="showAddModal" title="添加倒数日" @close="hideAddModal">
      <template #default>
        <scroll-view :scroll-y="true" class="shrink" style="max-height: 52vh;">
          <view class="p-4 space-y-4">
            <!-- 标题 -->
            <view class="flex flex-col gap-2">
              <text class="text-sm font-medium text-fg">标题</text>
              <input
                v-model="newCountdown.title"
                placeholder="请输入倒数日标题"
                class="border-solid border-[1px] border-line rounded-lg px-3 h-10 text-sm box-border"
              />
            </view>

            <!-- 目标日期 -->
            <view class="flex flex-col gap-2">
              <text class="text-sm font-medium text-fg">目标日期</text>
              <picker
                mode="date"
                :value="newCountdown.target_date"
                @change="onDateChange"
              >
                <view class="flex items-center justify-between border border-line rounded-lg p-3 text-sm">
                  <text :class="newCountdown.target_date ? 'text-fg' : 'text-fg-subtle'">
                    {{ newCountdown.target_date || '请选择日期' }}
                  </text>
                  <text class="i-lucide-calendar w-4 h-4 text-fg-subtle"></text>
                </view>
              </picker>
            </view>

            <!-- 描述 -->
            <view class="flex flex-col gap-2">
              <text class="text-sm font-medium text-fg">描述（可选）</text>
              <textarea
                v-model="newCountdown.description"
                placeholder="添加一些描述信息"
                class="border-solid border-[1px] border-line rounded-lg p-2 text-sm box-border w-full"
                maxlength="200"
              />
              <text class="text-xs text-fg-subtle">{{ newCountdown.description.length }}/200</text>
            </view>
          </view>
        </scroll-view>
      </template>
      <template #footer>
        <view
          @tap="hideAddModal"
          class="flex-1 py-3 px-4 bg-surface-muted text-fg-muted rounded-lg text-center text-sm font-medium"
        >
          取消
        </view>
        <view
          @tap="submitCountdown"
          :class="[
            'flex-1 py-3 px-4 rounded-lg text-center text-white text-sm font-medium',
            canSubmit ? 'bg-brand' : 'bg-line',
          ]"
        >
          {{ submitting ? '提交中...' : '添加' }}
        </view>
      </template>
    </AppModal>

    <!-- 编辑倒数日弹窗 -->
    <AppModal v-if="showEditModal && currentCountdown" title="编辑倒数日" @close="hideEditModal">
      <template #actions>
        <view class="w-10 h-10 flex items-center justify-center rounded-full active:bg-danger-soft" role="button" aria-label="删除" @tap="deleteCountdown">
          <text class="i-lucide-trash-2 w-5 h-5 text-danger"></text>
        </view>
      </template>
      <template #default>
        <scroll-view :scroll-y="true" class="shrink" style="max-height: 52vh;">
          <view class="p-4 space-y-4">
            <!-- 标题 -->
            <view class="flex flex-col gap-2">
              <text class="text-sm font-medium text-fg">标题</text>
              <input
                v-model="editCountdown.title"
                placeholder="请输入倒数日标题"
                class="border-solid border-[1px] border-line rounded-lg px-3 h-10 text-sm box-border"
              />
            </view>

            <!-- 目标日期 -->
            <view class="flex flex-col gap-2">
              <text class="text-sm font-medium text-fg">目标日期</text>
              <picker
                mode="date"
                :value="editCountdown.target_date"
                @change="onEditDateChange"
              >
                <view class="flex items-center justify-between border border-line rounded-lg p-3 text-sm">
                  <text :class="editCountdown.target_date ? 'text-fg' : 'text-fg-subtle'">
                    {{ editCountdown.target_date || '请选择日期' }}
                  </text>
                  <text class="i-lucide-calendar w-4 h-4 text-fg-subtle"></text>
                </view>
              </picker>
            </view>

            <!-- 描述 -->
            <view class="flex flex-col gap-2">
              <text class="text-sm font-medium text-fg">描述（可选）</text>
              <textarea
                v-model="editCountdown.description"
                placeholder="添加一些描述信息"
                class="border-solid border-[1px] border-line rounded-lg p-2 text-sm box-border w-full"
                maxlength="200"
              />
              <text class="text-xs text-fg-subtle">{{ editCountdown.description.length }}/200</text>
            </view>
          </view>
        </scroll-view>
      </template>
      <template #footer>
        <view
          @tap="hideEditModal"
          class="flex-1 py-3 px-4 bg-surface-muted text-fg-muted rounded-lg text-center text-sm font-medium"
        >
          取消
        </view>
        <view
          @tap="updateCountdown"
          :class="[
            'flex-1 py-3 px-4 rounded-lg text-center text-white text-sm font-medium',
            canEditSubmit ? 'bg-brand' : 'bg-line',
          ]"
        >
          {{ submitting ? '更新中...' : '更新' }}
        </view>
      </template>
    </AppModal>
  </view>
</template>

<script setup>
import AppModal from '../../../components/AppModal.vue'
import { computed, ref, watch } from 'vue'
import { useHomeSection } from '../../../composables/useHomeSection'
import Taro from '@tarojs/taro'
import { showNativeModal } from '../../../utils/modal'
import { useAuthStore } from '../../../stores/auth'
import { useCountdownStore } from '../../../stores/countdown'

// 定义组件名称
defineOptions({
  name: 'CountdownCard'
})

const emit = defineEmits(['modal-visibility-change'])
const authStore = useAuthStore()
const countdownStore = useCountdownStore()

// 响应式数据
const showAddModal = ref(false)
const showEditModal = ref(false)
const showAllCountdowns = ref(false)
const submitting = ref(false)
const currentCountdown = ref(null)

watch(() => showAddModal.value || showEditModal.value, visible => emit('modal-visibility-change', visible))

// 新增倒数日数据
const newCountdown = ref({
  title: '',
  description: '',
  target_date: ''
})

// 编辑倒数日数据
const editCountdown = ref({
  title: '',
  description: '',
  target_date: ''
})

// 计算属性
const { loading, failed: loadFailed, visible, reload } = useHomeSection(
  'countdowns', countdownStore,
  items => { countdownStore.countdowns = items },
  countdownStore.clearCountdowns
)
const isLoading = computed(() => loading.value || countdownStore.isLoading)

// 日期在本机变化，无需等下一次网络请求才更新剩余天数。
const today = ref(new Date().setHours(0, 0, 0, 0))
watch(visible, (shown, _, onCleanup) => {
  if (!shown) return
  let timer
  const updateDay = () => {
    const date = new Date()
    today.value = date.setHours(0, 0, 0, 0)
    timer = setTimeout(updateDay, date.setDate(date.getDate() + 1) - Date.now())
  }
  updateDay()
  onCleanup(() => clearTimeout(timer))
}, { flush: 'sync' })
const countdowns = computed(() => {
  return countdownStore.countdowns
    .map(countdown => ({
      ...countdown,
      daysLeft: calculateDaysLeft(countdown.target_date)
    }))
    .sort((a, b) => {
      // 如果都是未过期的倒数日，按剩余天数从近到远排序
      if (a.daysLeft >= 0 && b.daysLeft >= 0) {
        return a.daysLeft - b.daysLeft
      }
      // 如果都是纪念日，按时间从近到远排序（最近过期的在前）
      if (a.daysLeft < 0 && b.daysLeft < 0) {
        return b.daysLeft - a.daysLeft
      }
      // 未过期的倒数日排在纪念日前面
      if (a.daysLeft >= 0 && b.daysLeft < 0) {
        return -1
      }
      if (a.daysLeft < 0 && b.daysLeft >= 0) {
        return 1
      }
      return 0
    })
})

const displayCountdowns = computed(() => {
  if (showAllCountdowns.value) {
    return countdowns.value
  }
  return countdowns.value.slice(0, 4)
})

const canSubmit = computed(() => {
  return newCountdown.value.title.trim() &&
         newCountdown.value.target_date &&
         !submitting.value
})

const canEditSubmit = computed(() => {
  return editCountdown.value.title.trim() &&
         editCountdown.value.target_date &&
         !submitting.value
})

// 按本地日期 00:00 解析，避免 iOS 对 YYYY-MM-DD 按 UTC 解析导致跨天偏差
const parseLocalDate = (dateStr) => {
  if (!dateStr) return null
  const match = String(dateStr).trim().match(/^(\d{4})-(\d{1,2})-(\d{1,2})/)
  if (match) {
    return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
  }
  let d = new Date(dateStr)
  if (Number.isNaN(d.getTime())) {
    d = new Date(String(dateStr).replace(/-/g, '/'))
  }
  if (Number.isNaN(d.getTime())) return null
  d.setHours(0, 0, 0, 0)
  return d
}

// 计算剩余天数
const calculateDaysLeft = (targetDate) => {
  const target = parseLocalDate(targetDate)
  if (!target) return 0
  const diffTime = target.getTime() - today.value
  return Math.round(diffTime / (1000 * 60 * 60 * 24))
}

// 格式化目标日期
const formatTargetDate = (dateStr) => {
  const date = parseLocalDate(dateStr)
  if (!date) return ''
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

const relativeDays = { '-1': '昨天', 0: '今天', 1: '明天' }

const countdownColor = (daysLeft) => {
  if (daysLeft < 0) return 'bg-slate-100 text-slate-600 dark:bg-slate-400/15 dark:text-slate-300'
  if (daysLeft === 0) return 'bg-[#fce8ed] text-[#b73558] dark:bg-rose-400/15 dark:text-rose-300'
  if (daysLeft <= 3) return 'bg-[#ffefdf] text-[#aa541c] dark:bg-orange-400/15 dark:text-orange-300'
  if (daysLeft <= 7) return 'bg-[#e1f4ef] text-[#167567] dark:bg-teal-400/15 dark:text-teal-300'
  if (daysLeft <= 30) return 'bg-[#e6efff] text-[#345fc0] dark:bg-blue-400/15 dark:text-blue-300'
  return 'bg-[#eeebff] text-[#664bb8] dark:bg-violet-400/15 dark:text-violet-300'
}

// 显示编辑弹窗
const showEditCountdownModal = (countdown) => {
  if (!authStore.requireAuth()) return

  currentCountdown.value = countdown
  editCountdown.value = {
    title: countdown.title,
    description: countdown.description || '',
    target_date: formatTargetDate(countdown.target_date)
  }
  showEditModal.value = true
}

// 隐藏添加弹窗
const hideAddModal = () => {
  showAddModal.value = false
  resetNewCountdown()
}

// 隐藏编辑弹窗
const hideEditModal = () => {
  showEditModal.value = false
  currentCountdown.value = null
  resetEditCountdown()
}

// 重置新增表单
const resetNewCountdown = () => {
  newCountdown.value = {
    title: '',
    description: '',
    target_date: ''
  }
}

// 重置编辑表单
const resetEditCountdown = () => {
  editCountdown.value = {
    title: '',
    description: '',
    target_date: ''
  }
}

// 日期选择处理
const onDateChange = (e) => {
  newCountdown.value.target_date = e.detail.value
}

// 编辑日期选择处理
const onEditDateChange = (e) => {
  editCountdown.value.target_date = e.detail.value
}

// 提交新增倒数日
const submitCountdown = async () => {
  if (!canSubmit.value) return

  submitting.value = true
  try {
    await countdownStore.createCountdown(newCountdown.value)

    Taro.showToast({
      title: '添加成功',
      icon: 'success'
    })

    hideAddModal()
  } catch (error) {

  } finally {
    submitting.value = false
  }
}

// 更新倒数日
const updateCountdown = async () => {
  if (!canEditSubmit.value || !currentCountdown.value) return

  submitting.value = true
  try {
    await countdownStore.updateCountdown(currentCountdown.value.id, editCountdown.value)

    Taro.showToast({
      title: '更新成功',
      icon: 'success'
    })

    hideEditModal()
  } catch (error) {

  } finally {
    submitting.value = false
  }
}

// 删除倒数日
const deleteCountdown = async () => {
  if (!currentCountdown.value) return

  const res = await showNativeModal({
    title: '删除倒数日',
    content: '确定要删除这个倒数日吗？',
    confirmText: '删除',
    destructive: true
  })

  if (res.confirm) {
    try {
      await countdownStore.deleteCountdown(currentCountdown.value.id)

      Taro.showToast({
        title: '删除成功',
        icon: 'success'
      })

      hideEditModal()
    } catch (error) {

    }
  }
}

watch(() => authStore.isLoggedIn ? authStore.userId : undefined, () => {
  showAllCountdowns.value = false
  hideAddModal()
  hideEditModal()
})
</script>
