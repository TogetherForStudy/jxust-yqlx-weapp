<!-- eslint-disable vue/multi-word-component-names -->
<template>
  <page-meta
    :page-style="themeStore.pageStyle"
    :background-color="themeStore.nativeTheme.pageBg"
    :background-text-style="themeStore.nativeTheme.backgroundTextStyle"
  />
  <config-image-view
    :field="PAGE_IMAGE_FIELD.calendar"
    title="官方校历"
    icon="i-lucide-calendar"
    login-title="登录后查看校历"
    footnote="具体放假调休安排以学校官方通知为准"
  >
    <template #header>
      <view
        v-if="semesterSummary"
        class="bg-surface rounded-2xl px-4 py-3.5 shadow-sm flex flex-col gap-2.5"
      >
        <view class="flex items-center justify-between gap-2">
          <view class="flex items-center gap-1.5 min-w-0">
            <text class="i-lucide-calendar-clock w-4 h-4 text-brand shrink-0"></text>
            <text class="text-base font-semibold text-fg truncate">
              {{ semesterSummary.id }} 学期
            </text>
          </view>
          <view
            class="px-2.5 py-0.5 rounded-full text-xs font-medium shrink-0 tabular-nums"
            :class="semesterSummary.badgeClass"
          >
            {{ semesterSummary.badgeText }}
          </view>
        </view>

        <view
          v-if="semesterSummary.inTerm"
          class="h-1.5 rounded-full bg-surface-muted overflow-hidden"
        >
          <view
            class="h-full rounded-full bg-brand"
            :style="{ width: `${semesterSummary.progressPercent}%` }"
          ></view>
        </view>

        <view class="flex items-center justify-between gap-2 text-xs text-fg-subtle tabular-nums">
          <text>开学 {{ semesterSummary.startDateText }}</text>
          <text>{{ semesterSummary.rightHint }}</text>
        </view>
      </view>
    </template>
  </config-image-view>
</template>

<script setup>
import { useThemePage } from '../../composables/useThemePage'
import { useAuthStore } from '../../stores/auth'
import { onMounted, ref } from 'vue'
import Taro from '@tarojs/taro'
import ConfigImageView from '../../components/ConfigImageView.vue'
import { PAGE_IMAGE_FIELD } from '../../utils/pageImages.js'
import { checkCurrentSemesterOpen, parseLocalDate } from '../../utils/semester.js'

const themeStore = useThemePage()
const authStore = useAuthStore()
const semesterSummary = ref(null)

const formatDateShort = (date) => {
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${m}-${d}`
}

const loadSemesterSummary = async () => {
  if (!authStore.isLoggedIn) return
  try {
    const res = await checkCurrentSemesterOpen()
    const sem = res?.currentSemester
    if (!sem) return

    const startDay = parseLocalDate(sem.startDate || sem.start_date)
    const totalWeeks = Number(sem.weeks || sem.week_count) || 0
    if (!startDay || totalWeeks <= 0) return

    const today = parseLocalDate(new Date())
    const totalDays = totalWeeks * 7
    const endDay = new Date(startDay)
    endDay.setDate(endDay.getDate() + totalDays - 1)

    const diffDays = Math.round((today.getTime() - startDay.getTime()) / (24 * 60 * 60 * 1000))
    const weekNumber = Math.floor(diffDays / 7) + 1
    const daysRemaining = totalDays - diffDays

    if (diffDays < 0) {
      semesterSummary.value = {
        id: sem.id,
        inTerm: false,
        badgeText: `距开学 ${Math.abs(diffDays)} 天`,
        badgeClass: 'bg-success-soft text-success',
        progressPercent: 0,
        startDateText: formatDateShort(startDay),
        rightHint: `共 ${totalWeeks} 周`,
      }
    } else if (diffDays < totalDays) {
      const clampedWeek = Math.min(Math.max(weekNumber, 1), totalWeeks)
      const progressPercent = Math.min(100, Math.max(4, Math.round(((diffDays + 1) / totalDays) * 100)))
      semesterSummary.value = {
        id: sem.id,
        inTerm: true,
        badgeText: `第 ${clampedWeek} / ${totalWeeks} 周`,
        badgeClass: 'bg-brand-soft text-brand',
        progressPercent,
        startDateText: formatDateShort(startDay),
        rightHint: `距学期结束还剩 ${Math.max(0, daysRemaining - 1)} 天`,
      }
    } else {
      semesterSummary.value = {
        id: sem.id,
        inTerm: false,
        badgeText: '假期中',
        badgeClass: 'bg-surface-muted text-fg-muted',
        progressPercent: 100,
        startDateText: formatDateShort(startDay),
        rightHint: `结束 ${formatDateShort(endDay)}`,
      }
    }
  } catch (err) {
    console.warn('加载学期进度失败:', err)
  }
}

onMounted(() => {
  loadSemesterSummary()
})

Taro.useDidShow(() => {
  if (authStore.isLoggedIn && !semesterSummary.value) {
    loadSemesterSummary()
  }
})

Taro.useShareAppMessage(() => ({
  title: '江西理工大学校历 - 江理一起来学',
  path: '/pages/calendar/index',
}))

Taro.useShareTimeline(() => ({
  title: '江西理工大学校历 - 江理一起来学',
}))
</script>
