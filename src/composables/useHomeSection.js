import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import Taro from '@tarojs/taro'
import { useAuthStore } from '../stores/auth'
import { getHomeSection } from '../api/home'
import { homeTTL, readHomeCache, removeHomeCache, saveHomeCache, validHomeData } from '../utils/homeCache'
import { BIZ_STATUS_CODES } from '../utils/constants'

// 仅在卡片挂载、首页重新可见或登录账号变化时检查有效期。
export function useHomeSection(name, store, apply, reset) {
  const auth = useAuthStore()
  const visible = ref(false)
  const loading = ref(false)
  const failed = ref(false)
  let pending = null

  async function load(force = false) {
    const userId = auth.userId
    if (!visible.value || !auth.isLoggedIn || userId == null || pending) return
    if (!force && !store.homeLoadedAt) {
      const cached = readHomeCache(name, userId)
      if (cached) {
        apply(cached.data)
        store.homeLoadedAt = cached.loadedAt
      }
    }
    const age = Date.now() - store.homeLoadedAt
    if (!force && store.homeLoadedAt && age >= 0 && age < homeTTL[name]) return

    const revision = store.homeRevision
    const task = getHomeSection(name)
    pending = task
    loading.value = !store.homeLoadedAt
    failed.value = false
    const current = () => pending === task && auth.userId === userId && store.homeRevision === revision
    try {
      const data = await task
      if (!current()) return
      if (!validHomeData(name, data)) throw new Error('首页数据格式异常')
      apply(data)
      store.homeLoadedAt = Date.now()
      saveHomeCache(name, userId, data, store.homeLoadedAt)
    } catch (error) {
      if (!current()) return
      if (error.businessStatusCode === BIZ_STATUS_CODES.FORBIDDEN || error.httpStatusCode === 403) {
        reset()
        removeHomeCache(name)
      }
      failed.value = !store.homeLoadedAt
      console.warn('首页数据加载失败', name, error)
    } finally {
      if (pending === task) {
        pending = null
        loading.value = false
      }
    }
  }

  const activate = () => {
    visible.value = true
    return load()
  }
  const resume = () => load()
  onMounted(() => {
    Taro.onAppShow(resume)
    activate()
  })
  Taro.useDidShow(activate)
  Taro.useDidHide(() => { visible.value = false })
  watch(() => auth.isLoggedIn ? auth.userId : undefined, () => {
    pending = null
    loading.value = false
    failed.value = false
    load()
  }, { flush: 'sync' })
  onBeforeUnmount(() => {
    Taro.offAppShow(resume)
    pending = null
  })

  return { visible, loading, failed, reload: () => load(true) }
}
