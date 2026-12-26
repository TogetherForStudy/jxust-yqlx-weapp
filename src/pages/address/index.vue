<!-- eslint-disable vue/multi-word-component-names -->
<template>
  <page-meta
    :page-style="themeStore.pageStyle"
    :background-color="themeStore.nativeTheme.pageBg"
    :background-text-style="themeStore.nativeTheme.backgroundTextStyle"
  />
  <scroll-view
    class="h-screen bg-page text-fg"
    :scroll-y="true"
    :class="[themeStore.rootClass]"
  >
    <view
      class="px-4 pt-3.5 flex flex-col gap-3"
      style="padding-bottom: calc(20px + env(safe-area-inset-bottom));"
    >
      <view
        v-for="campus in campusList"
        :key="campus.name"
        class="bg-surface rounded-xl px-4 py-3.5 shadow-sm"
      >
        <!-- 顶部：校区名 + 复制地址 -->
        <view class="flex items-center justify-between gap-2">
          <view class="flex items-center gap-1.5 min-w-0 flex-1">
            <text class="i-lucide-map-pin w-4 h-4 text-brand shrink-0"></text>
            <text class="text-base font-semibold text-fg shrink-0">{{ campus.name }}</text>
            <text
              v-if="campus.subtitle"
              class="text-xs text-fg-subtle truncate"
            >
              · {{ campus.subtitle }}
            </text>
          </view>
          <view
            @tap="copyText(campus.address, '地址')"
            class="flex items-center gap-1 px-2.5 h-7 rounded-full bg-brand-soft text-brand active:opacity-75 shrink-0"
          >
            <text class="i-lucide-copy w-3.5 h-3.5"></text>
            <text class="text-xs font-medium leading-none">复制地址</text>
          </view>
        </view>

        <!-- 详细地址（轻点也可复制） -->
        <view
          @tap="copyText(campus.address, '地址')"
          class="mt-2 active:opacity-70"
        >
          <text class="text-sm text-fg leading-relaxed block">{{ campus.address }}</text>
        </view>

        <!-- 底部：邮编快捷复制 + 所在城市 -->
        <view class="mt-2.5 flex items-center justify-between gap-2">
          <view
            @tap="copyText(campus.zipCode, '邮编')"
            class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-surface-muted active:bg-line"
          >
            <text class="text-xs text-fg-subtle">邮编</text>
            <text class="text-xs font-medium text-fg-muted tabular-nums">{{ campus.zipCode }}</text>
            <text class="i-lucide-copy w-3 h-3 text-fg-subtle"></text>
          </view>
          <text class="text-xs text-fg-subtle">{{ campus.city }}</text>
        </view>
      </view>
    </view>
  </scroll-view>
</template>

<script setup>
import { useThemePage } from '../../composables/useThemePage'
import Taro from '@tarojs/taro'

const themeStore = useThemePage()

// 各校区快递地址数据
const campusList = [
  {
    name: '三江东园',
    city: '赣州',
    address: '江西省赣州市客家大道1958号江西理工大学三江校区(东园)',
    zipCode: '341000'
  },
  {
    name: '三江西园',
    city: '赣州',
    address: '江西省赣州市南康区唐江镇唐凤大道南侧江西理工大学三江校区(西园)',
    zipCode: '341000'
  },
  {
    name: '红旗校区',
    city: '赣州',
    address: '江西省赣州市红旗大道86号江西理工大学红旗校区',
    zipCode: '341000'
  },
  {
    name: '南昌校区',
    city: '南昌',
    address: '江西省南昌市昌北开发区双港东大街1180号江西理工大学南昌校区',
    zipCode: '330013'
  },
  {
    name: '鹰潭校区',
    subtitle: '先进铜产业学院',
    city: '鹰潭',
    address: '江西省鹰潭市信江新区信江北大道58号江西理工大学先进铜产业学院',
    zipCode: '335000'
  }
]

// 复制文本功能
const copyText = (text, type) => {
  Taro.setClipboardData({
    data: text,
    success: () => {
      Taro.showToast({
        title: `${type}已复制`,
        icon: 'success',
        duration: 1500
      })
    },
    fail: () => {
      Taro.showToast({
        title: '复制失败',
        icon: 'none',
        duration: 1500
      })
    }
  })
}

Taro.useShareAppMessage(() => ({
  title: '江西理工大学各校区快递地址 - 江理一起来学',
  path: '/pages/address/index'
}))

Taro.useShareTimeline(() => ({
  title: '江西理工大学各校区快递地址 - 江理一起来学'
}))
</script>
