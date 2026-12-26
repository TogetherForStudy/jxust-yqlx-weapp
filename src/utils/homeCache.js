import Taro from '@tarojs/taro'

// 每组只保留当前账号的一份首屏数据。空数组也代表一次成功的加载。
export const homeTTL = {
  notifications: 60 * 1000,
  tasks: 2 * 60 * 1000,
  countdowns: 5 * 60 * 1000
}
const key = name => 'home:v1:' + name

export function validHomeData(name, data) {
  if (name === 'tasks') {
    const stats = data?.stats
    return Array.isArray(data?.pending) && data.pending.every(item => item?.id && item.status === 1) &&
      [stats?.total_count, stats?.pending_count, stats?.completed_count].every(n => Number.isInteger(n) && n >= 0)
  }
  return Array.isArray(data) && data.every(item => item?.id)
}

export function readHomeCache(name, userId) {
  try {
    const entry = Taro.getStorageSync(key(name))
    if (entry?.userId !== userId || !Number.isFinite(entry.loadedAt)) return
    const age = Date.now() - entry.loadedAt
    if (age >= 0 && age < homeTTL[name] && validHomeData(name, entry.data)) return entry
  } catch (error) {
    console.warn('读取首页缓存失败', name, error)
  }
}

export function removeHomeCache(name) {
  try {
    Taro.removeStorageSync(key(name))
  } catch (error) {
    console.warn('清除首页缓存失败', name, error)
  }
}

export function saveHomeCache(name, userId, data, loadedAt) {
  try {
    Taro.setStorageSync(key(name), { userId, loadedAt, data })
  } catch (error) {
    removeHomeCache(name)
    console.warn('保存首页缓存失败', name, error)
  }
}

// 写入成功后保留已更新的内存列表，拒绝较早发出的读请求，重启时重新获取首屏。
export function invalidateHomeCache(store, name) {
  store.homeRevision++
  removeHomeCache(name)
}
