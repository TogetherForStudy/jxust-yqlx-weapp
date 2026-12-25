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
