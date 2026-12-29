/* global API_BASE_URL */
import Taro from '@tarojs/taro'
import { BIZ_STATUS_CODES } from './constants.js'

const BASE_URL = (typeof API_BASE_URL === 'string' ? API_BASE_URL : '').replace(/\/$/, '')
const TELEMETRY_ENDPOINT = '/api/v0/telemetry/events'
const REMOTE_CONFIG_ENDPOINT = '/api/v0/config/telemetry'

const USER_OPT_OUT_KEY = 'telemetryUserOptOut'
const REMOTE_CONFIG_CACHE_KEY = 'telemetryRemoteConfigCache'
const REMOTE_CONFIG_TTL_MS = 60 * 60 * 1000

const MAX_QUEUE_SIZE = 50
const FLUSH_BATCH_THRESHOLD = 10
const MAX_BATCH_PER_REQUEST = 20
const FLUSH_DEBOUNCE_MS = 15 * 1000

const DEFAULT_REMOTE_CONFIG = {
  enabled: true,
  sample_rate: 1,
}

const IMAGE_PAGE_ALLOWLIST = [
  'calendar',
  'map',
  'achieveprint',
  'graduation',
  'notifications',
  'final-review',
  'organization',
]

const queue = []
let flushTimer = null
let initialized = false
let userEnabled
let remoteConfig = null
let expiresAt = 0
let configRequest = null

export const isTelemetryEnabledByUser = () => {
  if (userEnabled !== undefined) return userEnabled
  try {
    userEnabled = Taro.getStorageSync(USER_OPT_OUT_KEY) !== true
  } catch {
    // 无法确认用户偏好时暂停收集。
    userEnabled = false
  }
  return userEnabled
}

const clearFlushTimer = () => {
  clearTimeout(flushTimer)
  flushTimer = null
}

const discardQueue = () => {
  queue.length = 0
  clearFlushTimer()
}

export const setTelemetryEnabledByUser = (enabled) => {
  if (!enabled) {
    userEnabled = false
    discardQueue()
  }
  try {
    Taro.setStorageSync(USER_OPT_OUT_KEY, !enabled)
  } catch {
    return false
  }
  userEnabled = enabled
  if (enabled) loadRemoteConfig()
  return true
}

const normalizeRemoteConfig = (raw) => {
  const config = typeof raw === 'string' ? JSON.parse(raw) : raw
  if (!config || typeof config !== 'object' || Array.isArray(config)) return null
  if (config.enabled !== undefined && typeof config.enabled !== 'boolean') return null
  const rate = Number(config.sample_rate ?? 1)
  if (!Number.isFinite(rate)) return null
  return { enabled: config.enabled !== false, sample_rate: Math.min(1, Math.max(0, rate)) }
}

const readCachedConfig = () => {
  try {
    const cached = Taro.getStorageSync(REMOTE_CONFIG_CACHE_KEY)
    const age = Date.now() - cached?.fetchedAt
    if (age >= 0 && age < REMOTE_CONFIG_TTL_MS) {
      remoteConfig = normalizeRemoteConfig(cached.config)
      if (remoteConfig) expiresAt = Number(cached.fetchedAt) + REMOTE_CONFIG_TTL_MS
    }
  } catch {
    // 缓存不可用时重新拉取。
  }
}

const fetchRemoteConfig = async () => {
  try {
    const res = await Taro.request({
      url: BASE_URL + REMOTE_CONFIG_ENDPOINT,
      method: 'GET',
      timeout: 5000,
    })
    const { StatusCode, Result } = res.data || {}
    let config = null
    if (StatusCode === BIZ_STATUS_CODES.CONFIG_KEY_NOT_FOUND) {
      config = DEFAULT_REMOTE_CONFIG
    } else if (res.statusCode === 200 && StatusCode === 0) {
      config = normalizeRemoteConfig(Result?.value ?? Result)
    }
    if (config) {
      const fetchedAt = Date.now()
      remoteConfig = config
      expiresAt = fetchedAt + REMOTE_CONFIG_TTL_MS
      try {
        Taro.setStorageSync(REMOTE_CONFIG_CACHE_KEY, { fetchedAt, config })
      } catch {
        // 内存配置仍然有效。
      }
      if (!config.enabled || !config.sample_rate) discardQueue()
      return
    }
  } catch {
    // 网络失败或配置损坏，禁止将关闭/降采样配置恢复为默认全量。
  }
  remoteConfig = null
  expiresAt = Date.now() + 60 * 1000
  discardQueue()
}

const loadRemoteConfig = () => {
  if (!BASE_URL || !isTelemetryEnabledByUser()) return
  if (configRequest) return configRequest
  if (!expiresAt) readCachedConfig()
  if (Date.now() < expiresAt) return
  configRequest = fetchRemoteConfig().finally(() => {
    configRequest = null
  })
  return configRequest
}

export const toResultBucket = (total) => {
  const n = Number(total)
  if (!Number.isFinite(n) || n <= 0) return '0'
  if (n <= 5) return '1-5'
  if (n <= 20) return '6-20'
  return '20+'
}

// 只发送与后端约定的模板。新增接口需同时更新服务端白名单。
const API_ROUTE_TEMPLATES = new Set([
  '/api/v0/auth/logout',
  '/api/v0/auth/logout-all',
  '/api/v0/auth/refresh',
  '/api/v0/auth/wechat-login',
  '/api/v0/categories/',
  '/api/v0/config/:key',
  '/api/v0/countdowns',
  '/api/v0/countdowns/',
  '/api/v0/countdowns/:id',
  '/api/v0/coursetable',
  '/api/v0/coursetable/',
  '/api/v0/coursetable/bind-count',
  '/api/v0/coursetable/bind-limit/contact',
  '/api/v0/coursetable/class',
  '/api/v0/coursetable/schedule',
  '/api/v0/coursetable/search',
  '/api/v0/dictionary/word',
  '/api/v0/failrate/rand',
  '/api/v0/failrate/search',
  '/api/v0/gpa/backup',
  '/api/v0/gpa/backup/:id',
  '/api/v0/heroes/',
  '/api/v0/home/overview',
  '/api/v0/images/sign',
  '/api/v0/material-categories',
  '/api/v0/material-categories/',
  '/api/v0/materials',
  '/api/v0/materials/',
  '/api/v0/materials/:hash',
  '/api/v0/materials/:hash/download',
  '/api/v0/materials/:hash/rating',
  '/api/v0/materials/hot-words',
  '/api/v0/materials/search',
  '/api/v0/materials/top',
  '/api/v0/mcp/tokens',
  '/api/v0/mcp/tokens/:id',
  '/api/v0/meals/current',
  '/api/v0/meals/draw',
  '/api/v0/meals/history',
  '/api/v0/meals/history/:id/rating',
  '/api/v0/notifications/',
  '/api/v0/notifications/:id',
  '/api/v0/oss/token',
  '/api/v0/points',
  '/api/v0/points/',
  '/api/v0/points/stats',
  '/api/v0/points/transactions',
  '/api/v0/pomodoro/count',
  '/api/v0/pomodoro/increment',
  '/api/v0/pomodoro/ranking',
  '/api/v0/questions/:id',
  '/api/v0/questions/list',
  '/api/v0/questions/practice',
  '/api/v0/questions/projects',
  '/api/v0/questions/study',
  '/api/v0/reviews/',
  '/api/v0/reviews/teacher',
  '/api/v0/reviews/user',
  '/api/v0/schedule/audit-courses',
  '/api/v0/schedule/courses/suggest',
  '/api/v0/schedule/empty-classrooms',
  '/api/v0/schedule/meta',
  '/api/v0/schedule/teacher-locations',
  '/api/v0/schedule/teachers/suggest',
  '/api/v0/stat/project/:id/online',
  '/api/v0/stat/system/online',
  '/api/v0/study-tasks',
  '/api/v0/study-tasks/',
  '/api/v0/study-tasks/:id',
  '/api/v0/study-tasks/stats',
  '/api/v0/user/features',
  '/api/v0/user/login-days',
  '/api/v0/user/profile',
  '/images/:hash.gif',
  '/images/:hash.jpeg',
  '/images/:hash.jpg',
  '/images/:hash.png',
  '/images/:hash.webp',
])

const MCP_TOKEN_ROUTE = /^\/api\/v0\/mcp\/tokens\/[a-fA-F0-9]{8}-[a-fA-F0-9]{4}-[a-fA-F0-9]{4}-[a-fA-F0-9]{4}-[a-fA-F0-9]{12}$/

export const sanitizeApiRoute = (rawUrl = '') => {
  if (!rawUrl || typeof rawUrl !== 'string') return ''
  let path = rawUrl.trim().split(/[?#]/, 1)[0].replace(/^https?:\/\/[^/]+/i, '')
  if (!path.startsWith('/api/') && !path.startsWith('/images/')) return ''
  if (/^\/api\/v0\/config\/[^/]+$/.test(path)) return '/api/v0/config/:key'
  if (MCP_TOKEN_ROUTE.test(path)) return '/api/v0/mcp/tokens/:id'
  path = path.replace(/\/[a-fA-F0-9]{32,64}(\.[a-zA-Z0-9]{2,5})?(?=\/|$)/g, '/:hash$1')
  path = path.replace(/\/\d+(?=\/|$)/g, '/:id')
  return API_ROUTE_TEMPLATES.has(path) ? path : 'other'
}

export const resolveCurrentImagePage = () => {
  try {
    const pages = Taro.getCurrentPages?.() || []
    const current = pages[pages.length - 1]
    const route = String(current?.route || current?.__route__ || '')
    for (const name of IMAGE_PAGE_ALLOWLIST) {
      if (route.includes(`pages/${name}/`)) {
        return name
      }
    }
  } catch {
    // 忽略获取路由失败
  }
  return 'other'
}

const sendBatch = async (events) => {
  try {
    await Taro.request({
      url: BASE_URL + TELEMETRY_ENDPOINT,
      method: 'POST',
      timeout: 6000,
      header: { 'Content-Type': 'application/json' },
      data: { events },
    })
  } catch {
    // 遥测发送失败即丢弃，不重试、不影响业务请求。
  }
}

export const flushTelemetry = async () => {
  clearFlushTimer()
  if (!queue.length) return
  const pending = loadRemoteConfig()
  if (pending) await pending
  if (!isTelemetryEnabledByUser() || !remoteConfig?.enabled) {
    discardQueue()
    return
  }

  // 配置就绪后统一采样。关联的曝光与点击使用相同的本地随机值，永不发送这个值。
  const events = queue.splice(0)
    .filter(item => item.sample < remoteConfig.sample_rate)
    .map(({ event, props }) => ({ event, props }))
  const requests = []
  while (events.length) {
    requests.push(sendBatch(events.splice(0, MAX_BATCH_PER_REQUEST)))
  }
  await Promise.all(requests)
}

export const trackEvent = (event, props = {}, sample = Math.random()) => {
  if (!BASE_URL || !event || typeof event !== 'string' || !isTelemetryEnabledByUser()) return
  const pending = loadRemoteConfig()
  if (!pending && (!remoteConfig?.enabled || !remoteConfig.sample_rate)) return
  if (queue.length >= MAX_QUEUE_SIZE) queue.shift()
  queue.push({ event, props, sample })
  if (queue.length >= FLUSH_BATCH_THRESHOLD) {
    flushTelemetry()
  } else if (!flushTimer) {
    flushTimer = setTimeout(flushTelemetry, FLUSH_DEBOUNCE_MS)
  }
  return true
}

export const initTelemetry = (initialTheme) => {
  if (initialized) return
  initialized = true
  try {
    Taro.onAppHide?.(flushTelemetry)
    Taro.onAppShow?.(loadRemoteConfig)
  } catch {
    // 旧平台缺少生命周期监听时，仍由定时器和每次入队检查配置。
  }
  if (!isTelemetryEnabledByUser()) return
  loadRemoteConfig()
  if (initialTheme === 'light' || initialTheme === 'dark') {
    trackEvent('theme_state', { theme: initialTheme })
  }
}

// 每次成功展示新查询的结果才重置转化状态。翻页、刷新及网络请求序号不影响去重。
export const createSearchTracker = (module) => {
  let clickSample = null
  return {
    query(total, fallbackUsed = false) {
      const sample = Math.random()
      const queued = trackEvent('search_quality', {
        module,
        action: 'query',
        result_bucket: toResultBucket(total),
        fallback_used: fallbackUsed,
      }, sample)
      clickSample = queued && total > 0 ? sample : null
    },
    click() {
      if (clickSample === null) return
      trackEvent('search_quality', { module, action: 'click' }, clickSample)
      clickSample = null
    },
  }
}
