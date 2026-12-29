<template>
  <page-meta
    :page-style="themeStore.pageStyle"
    :background-color="themeStore.nativeTheme.pageBg"
    :background-text-style="themeStore.nativeTheme.backgroundTextStyle"
  />
  <view class="min-h-screen flex flex-col bg-page text-fg" :class="[themeStore.rootClass]">
    <!-- 主要内容 -->
    <view class="flex-1 flex flex-col">
      <!-- Logo和标题 -->
      <view class="flex flex-col items-center mb-8 mt-24">
        <image :src="logoSrc" class="w-[539px] h-[155px]" mode="aspectFit"></image>
      </view>

      <!-- 登录按钮 -->
        <view
          class="mx-10 py-3 px-4 rounded-xl transition-all duration-200 text-center"
          :class="[
            isLoading ? 'opacity-50' : '',
            canLogin ? 'bg-brand text-white active:scale-95' : 'bg-line text-fg-muted'
          ]"
          @tap="handleWechatLogin"
        >
          <text v-if="!isLoading">
            微信一键登录
          </text>
          <text v-else>登录中...</text>
      </view>

      <!-- 条款同意 -->
      <view class="flex items-center justify-center my-6 px-4">
        <view
          class="flex items-center justify-center py-1 active:opacity-75"
          @tap="toggleTermsAgreement"
        >
          <view
            class="shrink-0 w-5 h-5 border-2 rounded flex items-center justify-center mr-2"
            :class="isTermsAgreed ? 'bg-brand border-brand' : 'border-line'"
          >
            <text v-if="isTermsAgreed" class="text-white text-xs leading-none">✓</text>
          </view>
          <view class="flex items-center flex-wrap">
            <text class="text-sm text-fg-muted">
              我已阅读并同意《
            </text>
            <text
              class="text-sm text-brand underline underline-offset-4"
              @tap.stop="goToTermsOfService"
            >
              用户协议与隐私政策
            </text>
            <text class="text-sm text-fg-muted">
              》
            </text>
          </view>
        </view>
      </view>

      <!-- 版权信息 -->
      <view
        class="text-center"
        :style="{ paddingBottom: 'calc(24px + env(safe-area-inset-bottom))' }"
      >
        <text class="text-xs text-fg-subtle">© 2026 江理一起来学 版权所有</text>
      </view>
    </view>

    <!-- 加载提示 -->
    <AppModal v-if="isLoading" compact :closable="false">
      <view class="p-6 flex flex-col items-center">
        <view class="w-8 h-8 border-4 border-brand border-t-transparent rounded-full animate-spin mb-4"></view>
        <text class="text-fg">正在登录...</text>
      </view>
    </AppModal>
  </view>
</template>

<script setup>
import AppModal from '../../components/AppModal.vue'
import { useThemePage } from '../../composables/useThemePage'
import { ref, computed } from 'vue'
import { useAuthStore } from '../../stores/auth'
import Taro from '@tarojs/taro'

const themeStore = useThemePage()

const logoSrc = computed(() => themeStore.isDark ? '/assets/images/logodark.png' : '/assets/images/logolight.png')

const authStore = useAuthStore()
const isLoading = ref(false)
const isTermsAgreed = ref(false)
const loginButtonDisabled = ref(false) // 额外的按钮禁用状态

// 计算是否可以登录
const canLogin = computed(() => {
  return isTermsAgreed.value && !isLoading.value && !loginButtonDisabled.value
})

// 切换条款同意状态
const toggleTermsAgreement = () => {
  isTermsAgreed.value = !isTermsAgreed.value
}

const goToTermsOfService = () => {
  Taro.navigateTo({ url: '/pages/terms-of-service/index' })
}

let leaving = false
const returnAfterLogin = () => {
  if (leaving) return
  leaving = true
  const url = authStore.loginDestination
  authStore.loginDestination = ''
  const back = () => {
    if (Taro.getCurrentPages().length > 1) Taro.navigateBack()
    else Taro.switchTab({ url: '/pages/home/index' })
  }
  if (url) Taro.redirectTo({ url, fail: back })
  else back()
}

Taro.useUnload(() => {
  leaving = true
  authStore.loginDestination = ''
})

// 微信登录
const handleWechatLogin = async () => {
  if (isLoading.value || loginButtonDisabled.value) return

  // 检查是否同意条款
  if (!isTermsAgreed.value) {
    Taro.showToast({
      title: '请先阅读并同意用户协议',
      icon: 'none',
      duration: 1500
    })
    return
  }

  try {
    isLoading.value = true
    loginButtonDisabled.value = true

    await authStore.wechatLogin()

    returnAfterLogin()
  } catch {
    // 登录失败，等待2秒（错误提示消失）后再启用按钮
    setTimeout(() => {
      loginButtonDisabled.value = false
    }, 2000)
  } finally {
    isLoading.value = false
  }
}

// 页面显示时检查是否已登录
Taro.useDidShow(async () => {
  await authStore.waitForCredentials()
  if (authStore.isLoggedIn) {
    returnAfterLogin()
  }
})
</script>

<style scoped>
@keyframes spin {
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
}

.animate-spin {
  animation: spin 1s linear infinite;
}

button:active {
  transform: scale(0.95);
}
</style>
