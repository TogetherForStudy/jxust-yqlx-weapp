import { configAPI } from '../api/config'

/**
 * 后台单一 JSON 配置 key。
 * value_type = json，管理「我的」页面等级体系文案，未配置时使用下方默认值：
 * {
 *   "levels": [
 *     {
 *       "key": "user_verified",
 *       "text": "认证用户",
 *       "benefit": ["课表绑定不限次数（不受 2 次上限限制）"],
 *       "requirement": "成为江理一起来学成员"
 *     }
 *   ]
 * }
 */
export const USER_LEVELS_CONFIG_KEY = 'userLevels'

// 等级体系只列普通用户可见的等级，顺序即展示顺序（从高到低）
export const DEFAULT_USER_LEVELS = [
  {
    key: 'user_verified',
    text: '认证用户',
    benefit: ['课表绑定不限次数（不受 2 次上限限制）', '新功能优先体验'],
    requirement: '成为江理一起来学成员'
  },
  {
    key: 'user_active',
    text: '活跃用户',
    benefit: ['课表绑定不限次数（不受 2 次上限限制）'],
    requirement: '100 天内活跃登录满 25 天，次日 3 时结算'
  },
  {
    key: 'user_basic',
    text: '基本用户',
    benefit: ['全部基础功能'],
    requirement: '微信登录后默认获得'
  }
]

let cached = null
let inflight = null

function parseJsonValue(raw) {
  if (raw == null || raw === '') return null
  if (typeof raw === 'object') return raw
  if (typeof raw !== 'string') return null
  try {
    return JSON.parse(raw)
  } catch (error) {
    console.error('userLevels JSON 解析失败:', error)
    return null
  }
}

// 权益支持数组，也兼容后台写成单个字符串
function normalizeBenefit(raw, fallback) {
  const list = Array.isArray(raw) ? raw : [raw]
  const items = list
    .filter(item => typeof item === 'string')
    .map(item => item.trim())
    .filter(Boolean)
  if (items.length) return items
  return Array.isArray(fallback) ? fallback : []
}

// 只保留字段完整的条目，缺字段的等级回落到默认文案
export function normalizeUserLevels(raw) {
  const list = Array.isArray(raw) ? raw : raw?.levels
  if (!Array.isArray(list)) return DEFAULT_USER_LEVELS

  const normalized = list
    .filter(item => item && typeof item.key === 'string' && item.key)
    .map(item => {
      const fallback = DEFAULT_USER_LEVELS.find(level => level.key === item.key) || {}
      return {
        key: item.key,
        text: item.text || fallback.text || item.key,
        benefit: normalizeBenefit(item.benefit, fallback.benefit),
        requirement: item.requirement || fallback.requirement || ''
      }
    })

  return normalized.length ? normalized : DEFAULT_USER_LEVELS
}

export async function loadUserLevels() {
  if (cached) return cached
  if (!inflight) {
    inflight = (async () => {
      try {
        const response = await configAPI.getConfig(USER_LEVELS_CONFIG_KEY)
        const parsed = parseJsonValue(response?.value ?? response)
        if (!parsed) {
          throw new Error('等级体系配置为空')
        }
        cached = normalizeUserLevels(parsed)
        return cached
      } catch (error) {
        console.error('加载 userLevels 失败，使用默认等级文案:', error)
        return cached || DEFAULT_USER_LEVELS
      } finally {
        inflight = null
      }
    })()
  }
  return inflight
}

export function clearUserLevelsCache() {
  cached = null
  inflight = null
}
