<template>
  <page-meta
    :page-style="themeStore.pageStyle"
    :background-color="themeStore.nativeTheme.pageBg"
    :background-text-style="themeStore.nativeTheme.backgroundTextStyle"
  />
  <config-image-view :field="PAGE_IMAGE_FIELD.achieveprint" />
</template>

<script setup>
import { useThemePage } from '../../composables/useThemePage'
import Taro from '@tarojs/taro'
import ConfigImageView from '../../components/ConfigImageView.vue'
import { PAGE_IMAGE_FIELD } from '../../utils/pageImages.js'

const themeStore = useThemePage()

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
