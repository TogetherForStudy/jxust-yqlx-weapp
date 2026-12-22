import { configAPI } from '../api/config'

/**
 * 后台单一 JSON 配置 key。
 * value_type = json，字段对应各页面所需图片文件名：
 * {
 *   "calendar": "<IMAGE_XL>",
 *   "graduation": "<IMAGE_BYTJ>",
 *   "jwxt": "<IMAGE_JWXT>",
 *   "achieveprint": "<IMAGE_PRINT>",
 *   "map": {
 *     "sjdy": "<IMAGE_SJDY>",
 *     "sjxy": "<IMAGE_SJXY>",
 *     "hqxq": "<IMAGE_HQXQ>",
 *     "ncxq": "<IMAGE_NCXQ>"
 *   }
 * }
 */
export const PAGE_IMAGES_CONFIG_KEY = 'pageImages'

export const PAGE_IMAGE_FIELD = {
  calendar: 'calendar',
  graduation: 'graduation',
  jwxt: 'jwxt',
  achieveprint: 'achieveprint',
  mapSjdy: 'map.sjdy',
  mapSjxy: 'map.sjxy',
  mapHqxq: 'map.hqxq',
  mapNcxq: 'map.ncxq',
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
    console.error('pageImages JSON 解析失败:', error)
    return null
  }
}

export function getByPath(obj, path) {
  if (!obj || !path) return undefined
  return String(path).split('.').reduce((acc, key) => {
    if (acc == null) return undefined
    return acc[key]
  }, obj)
}

export function pickImageUri(images, path) {
  const value = getByPath(images, path)
  return typeof value === 'string' ? value.trim() : ''
}

export async function loadPageImages() {
  if (cached) return cached
  if (!inflight) {
    inflight = (async () => {
      try {
        const response = await configAPI.getConfig(PAGE_IMAGES_CONFIG_KEY)
        const parsed = parseJsonValue(response?.value ?? response)
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
          throw new Error('图片配置无效')
        }
        cached = parsed
        return cached
      } finally {
        inflight = null
      }
    })()
  }
  return inflight
}

export async function getPageImageUri(path) {
  const images = await loadPageImages()
  return pickImageUri(images, path)
}
