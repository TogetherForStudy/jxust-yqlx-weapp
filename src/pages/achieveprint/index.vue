<!-- eslint-disable vue/multi-word-component-names -->
<template>
  <page-meta
    :page-style="themeStore.pageStyle"
    :background-color="themeStore.nativeTheme.pageBg"
    :background-text-style="themeStore.nativeTheme.backgroundTextStyle"
  />
  <config-image-view
    :field="PAGE_IMAGE_FIELD.achieveprint"
    title="现场实拍与样张参考"
    icon="i-lucide-printer"
    login-title="登录后查看成绩单打印指南"
    footnote="如遇自助机维护或点位微调，请以现场指引为准"
  >
    <template #header>
      <!-- 各校区自助打印点 -->
      <view class="bg-surface rounded-2xl px-4 py-3.5 shadow-sm flex flex-col gap-3">
        <view class="flex items-center gap-1.5">
          <text class="i-lucide-map-pin w-4 h-4 text-brand shrink-0"></text>
          <text class="text-base font-semibold text-fg">各校区自助打印点</text>
        </view>

        <view class="flex flex-col gap-2.5">
          <view
            v-for="spot in printSpots"
            :key="spot.campus"
            class="flex items-center gap-2.5"
          >
            <view class="h-6 px-2 rounded-md bg-brand-soft text-brand text-xs font-medium shrink-0 flex items-center justify-center">
              <text class="leading-none">{{ spot.campus }}</text>
            </view>
            <text class="text-sm text-fg leading-snug flex-1">{{ spot.location }}</text>
          </view>
        </view>
      </view>

      <!-- 可打印材料与携带提醒 -->
      <view class="bg-surface rounded-2xl px-4 py-3.5 shadow-sm flex flex-col gap-3">
        <view class="flex flex-col gap-2">
          <view class="flex items-center gap-1.5">
            <text class="i-lucide-file-text w-4 h-4 text-brand shrink-0"></text>
            <text class="text-base font-semibold text-fg">支持打印项目</text>
          </view>
          <view class="flex flex-wrap gap-2">
            <view
              v-for="item in printableItems"
              :key="item"
              class="px-2.5 py-1 rounded-full bg-surface-muted text-fg text-xs"
            >
              {{ item }}
            </view>
          </view>
        </view>

        <view class="bg-warning-soft rounded-xl px-3.5 py-2.5 flex flex-col gap-1">
          <view class="flex items-center gap-1.5">
            <text class="i-lucide-id-card w-3.5 h-3.5 text-warning shrink-0"></text>
            <text class="text-xs font-medium text-warning">请携带校园卡或身份证登录打印</text>
          </view>
          <text class="text-xs text-fg-muted leading-relaxed">
            免费次数用完后校园卡扣费；毕业生请咨询档案馆
          </text>
        </view>
      </view>
    </template>
  </config-image-view>
</template>

<script setup>
import { useThemePage } from '../../composables/useThemePage'
import Taro from '@tarojs/taro'
import ConfigImageView from '../../components/ConfigImageView.vue'
import { PAGE_IMAGE_FIELD } from '../../utils/pageImages.js'

const themeStore = useThemePage()

const printSpots = [
  { campus: '三江东园', location: '文山楼正门一层大厅' },
  { campus: '三江西园', location: '阳明楼一楼大厅' },
  { campus: '红旗校区', location: '图书馆一楼 / 龙飞教学楼一楼' },
  { campus: '南昌校区', location: '第二教学楼转角处（2栋对面）' },
]

const printableItems = [
  '成绩单',
  '学业成绩档案',
  '成绩记载说明',
  '学籍异动证明',
  '在读证明',
  '英语四六级证明',
]

Taro.useShareAppMessage(() => ({
  title: '成绩单自助打印指南 - 江理一起来学',
  path: '/pages/achieveprint/index',
}))

Taro.useShareTimeline(() => ({
  title: '成绩单自助打印指南 - 江理一起来学',
}))
</script>
