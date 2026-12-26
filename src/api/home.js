import { get } from '../utils/request'
import { useAuthStore } from '../stores/auth'
import { notificationAPI } from './notification'
import { studyTaskAPI } from './studyTask'
import { countdownAPI } from './countdown'
import { mealAPI } from './meal'

export const HOME_TASK_SIZE = 10
export const HOME_NOTIFICATION_LIMIT = 6

// 小程序和服务端可以分批发布。只有路由不存在时才回退，避免超时后放大流量。
let useLegacy = false
const legacy = {
  async notifications() {
    const page = await notificationAPI.getNotifications({ page: 1, size: HOME_NOTIFICATION_LIMIT, status: 3 }, { silent: true })
    return page.data || []
  },
  async tasks() {
    const [page, stats] = await Promise.all([
      studyTaskAPI.getList({ page: 1, size: HOME_TASK_SIZE, status: 1 }, { silent: true }),
      studyTaskAPI.getStats({ silent: true })
    ])
    return { pending: page.data || [], stats }
  },
  async countdowns() {
    return await countdownAPI.getList({ silent: true }) || []
  },
  meal: () => mealAPI.current()
}

async function fetchOverview(names) {
  if (useLegacy) return null
  try {
    return await get('/api/v0/home/overview', { sections: names.join(',') }, { silent: true })
  } catch (error) {
    if (error.httpStatusCode !== 404 && error.httpStatusCode !== 405) throw error
    useLegacy = true
    return null
  }
}

// 动态卡片的 setup、mounted 和页面显示可能连续触发。收集本轮缺失的分组，
// 请求发出后同一分组继续复用已有 Promise，隐藏卡片不参与收集。
let queued = null
const pending = new Map()

export function resetHomeRequests() {
  queued = null
  pending.clear()
}

export function getHomeSection(name) {
  const auth = useAuthStore()
  const userId = auth.userId
  if (!auth.isLoggedIn || userId == null) return Promise.reject(new Error('未登录'))
  if (pending.has(name)) return pending.get(name)

  if (!queued) {
    const batch = { names: [] }
    batch.result = new Promise(resolve => setTimeout(resolve, 0)).then(() => {
      if (queued !== batch || auth.userId !== userId) throw new Error('登录账号已切换')
      queued = null
      return fetchOverview(batch.names)
    })
    queued = batch
  }
  queued.names.push(name)
  const task = queued.result.then(result => {
    if (pending.get(name) !== task || auth.userId !== userId) throw new Error('登录账号已切换')
    if (result === null && useLegacy) return legacy[name]()
    if (result?.[name] == null) {
      const error = new Error('首页分组加载失败')
      error.businessStatusCode = result?.errors?.[name]
      throw error
    }
    return result[name]
  }).finally(() => {
    if (pending.get(name) === task) pending.delete(name)
  })
  pending.set(name, task)
  return task
}
