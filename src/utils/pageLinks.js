import Taro from '@tarojs/taro'
import { configAPI } from '../api/config'
import { trackEvent } from './telemetry'

/**
 * 后台单一 JSON 配置 key。
 * value_type = json，统一管理页面跳转链接：
 * {
 *   "discover": {
 *     "graduationPaper": "https://mp.weixin.qq.com/s/8lXrMp0ro3Z7flxHpAdq0A",
 *     "baoyan": "https://mp.weixin.qq.com/s/beDH82F7Vgh_eADTofcVAA",
 *     "aboutUs": "https://mp.weixin.qq.com/s/JMGgpIF9VYlfWXxQIi84Zg",
 *     "jwxt": 23
 *   }
 * }
 */
export const PAGE_LINKS_CONFIG_KEY = 'pageLinks'

export const PAGE_LINK_FIELD = {
  discover: {
    graduationPaper: 'discover.graduationPaper',
    baoyan: 'discover.baoyan',
    aboutUs: 'discover.aboutUs',
    jwxt: 'discover.jwxt',
  },
}

export const DEFAULT_PAGE_LINKS = {
  discover: {
    graduationPaper: 'https://mp.weixin.qq.com/s/8lXrMp0ro3Z7flxHpAdq0A',
    baoyan: 'https://mp.weixin.qq.com/s/beDH82F7Vgh_eADTofcVAA',
    aboutUs: 'https://mp.weixin.qq.com/s/JMGgpIF9VYlfWXxQIi84Zg',
    jwxt: 23,
  },
}

let cached = null
let inflight = null

function parseJsonValue(raw) {
  if (raw == null || raw === '') return null
  if (typeof raw === 'object') return raw
  if (typeof raw !== 'string') return null
  try {
    return JSON.parse(raw)
  } catch (error) {
    console.error('pageLinks JSON 解析失败:', error)
    return null
  }
}

export function getByPath(obj, path) {
  if (!obj || !path) return undefined
  return String(path)
    .split('.')
    .reduce((acc, key) => {
      if (acc == null) return undefined
      return acc[key]
    }, obj)
}

export function pickLinkTarget(links, path) {
  const value = getByPath(links, path)
  if (value != null && value !== '') return value
  return getByPath(DEFAULT_PAGE_LINKS, path)
}

export function clearPageLinksCache() {
  cached = null
  inflight = null
}

export async function loadPageLinks(forceRefresh = false) {
  if (cached && !forceRefresh) return cached
  if (!inflight) {
    inflight = (async () => {
      try {
        const response = await configAPI.getConfig(PAGE_LINKS_CONFIG_KEY)
        const parsed = parseJsonValue(response?.value ?? response)
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
          throw new Error('链接配置格式无效')
        }
        cached = parsed
        return cached
      } catch (error) {
        console.error('加载 pageLinks 失败，使用默认兜底配置:', error)
        return cached || DEFAULT_PAGE_LINKS
      } finally {
        inflight = null
      }
    })()
  }
  return inflight
}

export async function getPageLinkTarget(path, fallback = '') {
  try {
    const links = await loadPageLinks()
    const target = pickLinkTarget(links, path)
    if (target != null && target !== '') {
      return target
    }
  } catch {
    // 忽略加载异常
  }

  const defTarget = getByPath(DEFAULT_PAGE_LINKS, path)
  return defTarget != null && defTarget !== '' ? defTarget : fallback
}

/**
 * 统一跳转约定规则：
 * 1. 链接（以 http:// 或 https:// 开头）：作为外部链接跳转，通过内置 webview 页面访问
 * 2. 数字（number 类型或纯数字字符串）：作为信息详情的 ID 访问，跳转至 /pages/notifications/detail/index?id=${id}
 * 3. 内部路径（以 /pages/ 开头）：作为小程序原生路由页面直接跳转
 * 4. 空值或无效值：弹出 notFoundMessage 提示
 */
export async function navigateToLinkTarget(target, notFoundMessage = '链接暂未配置') {
  if (target == null || target === '') {
    Taro.showToast({ title: notFoundMessage, icon: 'none' })
    return
  }

  // 纯数字或纯数字字符串：通知 ID 跳转
  if (typeof target === 'number' || (/^\d+$/.test(String(target).trim()))) {
    const id = Number(target)
    if (Number.isFinite(id) && id > 0) {
      await Taro.navigateTo({
        url: `/pages/notifications/detail/index?id=${id}`,
      })
      return
    }
  }

  const str = String(target).trim()

  // 外部链接
  if (/^https?:\/\//i.test(str)) {
    await Taro.navigateTo({
      url: `/pages/webview/index?url=${encodeURIComponent(str)}`,
    })
    return
  }

  // 小程序内路径
  if (str.startsWith('/')) {
    await Taro.navigateTo({
      url: str,
    })
    return
  }

  Taro.showToast({ title: notFoundMessage, icon: 'none' })
}

/**
 * 统一根据配置字段路径触发跳转
 * @param {string} path 字段路径，如 PAGE_LINK_FIELD.discover.graduationPaper
 * @param {string} notFoundMessage 未配置时的 Toast 提示内容
 */
export async function openPageLink(path, notFoundMessage = '链接暂未配置') {
  trackEvent('discover_link_click', { link_key: path })
  try {
    const target = await getPageLinkTarget(path)
    await navigateToLinkTarget(target, notFoundMessage)
  } catch (error) {
    console.error(`openPageLink error [${path}]:`, error)
    Taro.showToast({ title: '加载失败，请稍后重试', icon: 'none' })
  }
}
