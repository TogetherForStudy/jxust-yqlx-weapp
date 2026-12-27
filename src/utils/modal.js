import Taro from '@tarojs/taro'
import { useThemeStore } from '../stores/theme'

// 微信原生弹窗只接受颜色值，打开时取当前主题，兼容回调和 Promise 两种调用方式。
export function showNativeModal({ destructive = false, ...options }) {
  const { tokens } = useThemeStore()
  return Taro.showModal({
    ...options,
    confirmColor: destructive ? tokens.themeDanger : tokens.themeBrand,
    cancelColor: tokens.themeFgMuted
  })
}

// 微信 showLoading 与 showToast 共用提示层；返回幂等关闭函数，避免在 showToast 之后重复 hideLoading。
export function showNativeLoading(options = {}) {
  let active = true
  Taro.showLoading(options)
  return () => {
    if (!active) return
    active = false
    Promise.resolve(Taro.hideLoading({ noConflict: true })).catch(() => {})
  }
}
