import { ossAPI, imageSignAPI } from '../api/index.js'
import Taro from '@tarojs/taro'
import { trackEvent, resolveCurrentImagePage } from './telemetry'

const LOCAL_IMAGE_FILE_RE = /^[a-fA-F0-9]{64}\.(jpg|png|webp|gif)$/i

export function isLocalImageUri(uri) {
  if (!uri || typeof uri !== 'string') return false
  const raw = uri.trim()
  if (LOCAL_IMAGE_FILE_RE.test(raw)) return true
  if (raw.startsWith('/images/')) return true
  if (/^https?:\/\/[^/]+\/images\//i.test(raw)) return true
  return false
}

export function trackImageRenderError(uri, page = resolveCurrentImagePage()) {
  // 通知正文还允许直接引用外部图片，无法由地址推断其存储服务。
  let source = 'unknown'
  if (isLocalImageUri(uri)) source = 'local_signed'
  else if (uri && page !== 'notifications') source = 'upyun'
  trackEvent('image_load_error', { source, stage: 'render', page })
}

export function normalizeLocalImageUri(uri) {
  const raw = uri.trim()
  if (LOCAL_IMAGE_FILE_RE.test(raw)) {
    return `/images/${raw}`
  }
  const path = raw.replace(/^https?:\/\/[^/]+/i, '')
  if (path.startsWith('/images/')) return path.split(/[?#]/, 1)[0]
  return raw
}

/**
 * 图片 URL 缓存
 * 结构: { uri: { signedUrl: string, expireAt: number } }
 */
const imageUrlCache = new Map()

/**
 * 本地文件缓存信息
 * 结构: { uri: { localPath: string, saveTime: number, expireTime: number } }
 */
const localFileCache = new Map()

// 正文只接受网络 URL。两种调用可以复用签名，但仅本地模式等待下载。
const signingTasks = new Map()
const localTasks = new Map()
const activeBatches = new Set()
let localCacheLoaded = false
let saveCacheTimer = null
let savedFiles = null
let fileUpdates = Promise.resolve()
const SAVE_CACHE_DEBOUNCE_MS = 500
const MAX_CONCURRENT_DOWNLOADS = 3
const MAX_BATCH_CONCURRENCY = 4
const downloadQueue = []
let activeDownloads = 0

// 本地缓存配置
const LOCAL_CACHE_CONFIG = {
  EXPIRE_DAYS: 7, // 缓存7天
  MAX_CACHE_SIZE: 8 * 1024 * 1024, // 最大缓存8MB (留2MB给其他文件)
  MAX_CACHE_COUNT: 800, // 最大缓存文件数 (留200个给其他文件)
  STORAGE_KEY: 'image_local_cache_info' // 本地存储键名
}

/**
 * 从本地存储加载缓存信息（懒加载）
 */
const ensureLocalCacheLoaded = () => {
  if (localCacheLoaded) return
  localCacheLoaded = true
  Taro.onAppHide(flushLocalCacheInfo)
  try {
    const cacheInfo = Taro.getStorageSync(LOCAL_CACHE_CONFIG.STORAGE_KEY)
    if (cacheInfo && typeof cacheInfo === 'object') {
      Object.entries(cacheInfo).forEach(([uri, info]) => {
        localFileCache.set(uri, info)
      })
    }
  } catch (error) {
    console.warn('加载本地缓存信息失败:', error)
  }
}

// 文件系统管理器使用回调接口，返回值本身不是异步操作的结果。
const fileOperation = (method, options = {}) => new Promise((resolve, reject) => {
  Taro.getFileSystemManager()[method]({ ...options, success: resolve, fail: reject })
})

// 下载可以并发，空间预留、保存和删除必须依次完成。
const updateFiles = (operation) => {
  const task = fileUpdates.then(operation)
  fileUpdates = task.catch(() => {})
  return task
}

const flushLocalCacheInfo = () => {
  if (saveCacheTimer === null) return
  clearTimeout(saveCacheTimer)
  saveCacheTimer = null
  updateFiles(() => Taro.setStorage({
    key: LOCAL_CACHE_CONFIG.STORAGE_KEY,
    data: Object.fromEntries(localFileCache)
  })).catch(error => console.warn('保存本地缓存信息失败:', error))
}

const saveLocalCacheInfo = () => {
  clearTimeout(saveCacheTimer)
  saveCacheTimer = setTimeout(flushLocalCacheInfo, SAVE_CACHE_DEBOUNCE_MS)
}

const isLocalFileExpired = info => !info?.expireTime || Date.now() >= info.expireTime

const checkLocalFileExists = async (filePath) => {
  try {
    await fileOperation('stat', { path: filePath })
    return true
  } catch (error) {
    return false
  }
}

const removeLocalFile = async (key) => {
  const info = localFileCache.get(key)
  if (!info) return
  try {
    await fileOperation('removeSavedFile', { filePath: info.localPath })
  } catch (error) {
    if (!/not exist|no such file/i.test(error?.errMsg || '')) {
      console.warn('删除缓存图片失败:', error)
      return
    }
  }
  savedFiles?.delete(info.localPath)
  localFileCache.delete(key)
  saveLocalCacheInfo()
}

// 首次写入和空间不足时校准文件列表，后续按实际文件大小增减。
const refreshSavedFiles = async () => {
  const { fileList } = await fileOperation('getSavedFileList')
  savedFiles = new Map(fileList.map(file => [file.filePath, file.size]))
  for (const [key, info] of localFileCache) {
    if (!savedFiles.has(info.localPath)) {
      localFileCache.delete(key)
      saveLocalCacheInfo()
    } else if (isLocalFileExpired(info)) {
      await removeLocalFile(key)
    }
  }
}

const reserveSpace = async (size, count, forceEviction = false) => {
  if (size > LOCAL_CACHE_CONFIG.MAX_CACHE_SIZE) return false
  if (!savedFiles || forceEviction) await refreshSavedFiles()
  let total = size
  for (const bytes of savedFiles.values()) total += bytes
  const fits = () => total <= LOCAL_CACHE_CONFIG.MAX_CACHE_SIZE &&
    savedFiles.size + count <= LOCAL_CACHE_CONFIG.MAX_CACHE_COUNT
  if (!forceEviction && fits()) return true

  const oldestFirst = [...localFileCache].sort((a, b) => a[1].saveTime - b[1].saveTime)
  const batches = [...activeBatches]
  for (const [key, info] of oldestFirst) {
    // 批量加载完成前，调用方还没有机会展示已下载的图片。
    if (localTasks.has(key) || batches.some(batch => batch.has(key))) continue
    const bytes = savedFiles.get(info.localPath) || 0
    await removeLocalFile(key)
    if (localFileCache.has(key)) continue
    total -= bytes
    if (fits()) return true
  }
  return false
}

const saveDownloadedFile = async (key, tempFilePath) => {
  const { stats } = await fileOperation('stat', { path: tempFilePath })
  const size = stats.size
  if (!Number.isFinite(size) || !await reserveSpace(size, 1)) return tempFilePath
  let result
  try {
    result = await fileOperation('saveFile', { tempFilePath })
  } catch (error) {
    if (!/storage limit|no space|quota|exceed/i.test(error?.errMsg || '')) throw error
    if (!await reserveSpace(size, 1, true)) return tempFilePath
    result = await fileOperation('saveFile', { tempFilePath })
  }
  const localPath = result.savedFilePath
  if (!localPath) return tempFilePath
  const saveTime = Date.now()
  savedFiles.set(localPath, size)
  localFileCache.set(key, {
    localPath,
    saveTime,
    expireTime: saveTime + LOCAL_CACHE_CONFIG.EXPIRE_DAYS * 86400000
  })
  saveLocalCacheInfo()
  return localPath
}

// 微信的原始错误可能含有签名 URL，遥测只记录固定分类。
const downloadFailureReason = error => {
  const message = error?.errMsg || error?.message || ''
  if (/domain list|domain.*not allowed|合法域名/i.test(message)) return 'domain'
  if (/timeout|timed out/i.test(message)) return 'timeout'
  if (/abort|cancel/i.test(message)) return 'cancelled'
  return 'other'
}

const downloadImage = async (url, source = 'unknown') => {
  if (activeDownloads >= MAX_CONCURRENT_DOWNLOADS) {
    await new Promise(resolve => downloadQueue.push(resolve))
  } else {
    activeDownloads++
  }
  let reason
  try {
    const result = await Taro.downloadFile({ url })
    if (result.statusCode === 200 && result.tempFilePath) return result.tempFilePath
    reason = result.statusCode === 200 ? 'missing_file' : 'http_status'
  } catch (error) {
    reason = downloadFailureReason(error)
  } finally {
    const next = downloadQueue.shift()
    if (next) next()
    else activeDownloads--
  }
  trackEvent('image_load_error', { source, stage: 'download', page: resolveCurrentImagePage(), reason })
}

const MARKDOWN_IMAGE_RE = /!\[[^\]]*]\(\s*<?([^)\s>]+)>?/g

export function extractLocalImageUris(markdown) {
  if (!markdown) return []
  const uris = []
  const re = new RegExp(MARKDOWN_IMAGE_RE.source, 'g')
  let match
  while ((match = re.exec(markdown))) {
    const raw = match[1]
    if (isLocalImageUri(raw)) {
      uris.push(normalizeLocalImageUri(raw))
    }
  }
  return [...new Set(uris)]
}

export function rewriteLocalImageUris(markdown, urlMap) {
  if (!markdown || !urlMap) return markdown || ''
  let out = markdown
  const keys = Object.keys(urlMap).sort((a, b) => b.length - a.length)
  for (const uri of keys) {
    const url = urlMap[uri]
    if (!url) continue
    out = out.split(uri).join(url)
  }
  return out
}

const getCacheKey = uri => isLocalImageUri(uri) ? normalizeLocalImageUri(uri) : String(uri).trim()

const shareTask = (tasks, key, operation) => {
  if (tasks.has(key)) return tasks.get(key)
  const isCurrent = () => tasks.get(key) === task
  const task = Promise.resolve().then(() => operation(isCurrent)).finally(() => {
    if (isCurrent()) tasks.delete(key)
  })
  tasks.set(key, task)
  return task
}

const getRemoteUrl = (key, expireSeconds, useCache) => {
  const cached = imageUrlCache.get(key)
  if (useCache && cached && cached.expireAt - Date.now() / 1000 > 30) {
    return cached.signedUrl
  }
  return shareTask(signingTasks, key, async (isCurrent) => {
    try {
      const response = isLocalImageUri(key)
        ? await imageSignAPI.sign(key, expireSeconds)
        : await ossAPI.getToken(key, expireSeconds)
      if (useCache && isCurrent()) {
        imageUrlCache.set(key, { signedUrl: response.signed_url, expireAt: response.expire_at })
        if (imageUrlCache.size > LOCAL_CACHE_CONFIG.MAX_CACHE_COUNT) {
          imageUrlCache.delete(imageUrlCache.keys().next().value)
        }
      }
      return response.signed_url
    } catch (error) {
      console.error('获取图片签名URL失败:', error)
      trackEvent('image_load_error', {
        source: isLocalImageUri(key) ? 'local_signed' : 'upyun',
        stage: 'sign',
        page: resolveCurrentImagePage(),
      })
      throw new Error('获取图片签名失败')
    }
  })
}

export async function getSignedImageUrl(uri, expireSeconds = 600, useCache = true, useLocalCache = true) {
  if (!uri) throw new Error('图片路径不能为空')
  const key = getCacheKey(uri)
  if (!useLocalCache) return getRemoteUrl(key, expireSeconds, useCache)

  ensureLocalCacheLoaded()
  return shareTask(localTasks, key, async (isCurrent) => {
    const cached = localFileCache.get(key)
    if (cached) {
      if (!isLocalFileExpired(cached) && await checkLocalFileExists(cached.localPath)) {
        return cached.localPath
      }
      await updateFiles(() => {
        if (localFileCache.get(key) === cached) return removeLocalFile(key)
      })
    }

    const url = await getRemoteUrl(key, expireSeconds, useCache)
    const tempFilePath = await downloadImage(url, isLocalImageUri(key) ? 'local_signed' : 'upyun')
    if (!tempFilePath) return url
    // saveFile 成功后临时路径会失效。保存失败时仍可展示已下载的临时文件。
    try {
      return await updateFiles(() => {
        if (!isCurrent() || localFileCache.has(key)) return tempFilePath
        return saveDownloadedFile(key, tempFilePath)
      })
    } catch (error) {
      console.warn('缓存图片失败:', error)
      return tempFilePath
    }
  })
}

/**
 * 批量获取签名的图片URLs（优先使用本地缓存）
 * @param {string[]} uris - 图片路径数组
 * @param {number} expireSeconds - 过期时间（秒），默认600秒
 * @param {boolean} useCache - 是否使用缓存，默认true
 * @param {boolean} useLocalCache - 是否使用本地文件缓存，默认true
 * @returns {Promise<{[uri: string]: string}>} uri到本地文件路径或签名URL的映射对象
 */
export async function getBatchSignedImageUrls(uris, expireSeconds = 600, useCache = true, useLocalCache = true) {
  if (!Array.isArray(uris) || uris.length === 0) {
    return {}
  }

  uris = [...new Set(uris)]
  const batch = useLocalCache ? new Set(uris.filter(Boolean).map(getCacheKey)) : null
  if (batch) activeBatches.add(batch)
  const results = {}
  let cursor = 0
  const workerCount = Math.min(MAX_BATCH_CONCURRENCY, uris.length)

  const worker = async () => {
    while (cursor < uris.length) {
      const index = cursor
      cursor += 1
      const uri = uris[index]
      try {
        const imageUrl = await getSignedImageUrl(uri, expireSeconds, useCache, useLocalCache)
        results[uri] = imageUrl
      } catch (error) {
        console.warn(`获取图片 ${uri} 失败:`, error)
        results[uri] = null
      }
    }
  }

  try {
    await Promise.all(Array.from({ length: workerCount }, () => worker()))
    return results
  } finally {
    if (batch) activeBatches.delete(batch)
  }
}

/**
 * 清除指定图片的缓存（包括本地文件和URL缓存）
 * @param {string} uri - 要清除的图片路径，不传则清除所有缓存
 * @param {boolean} clearLocalFile - 是否同时删除本地文件，默认true
 */
export async function clearImageCache(uri = null, clearLocalFile = true) {
  const key = uri ? getCacheKey(uri) : null
  const caches = [imageUrlCache, signingTasks]
  if (clearLocalFile) caches.push(localTasks)
  for (const cache of caches) {
    if (key) cache.delete(key)
    else cache.clear()
  }
  if (!clearLocalFile) return
  ensureLocalCacheLoaded()
  await updateFiles(async () => {
    if (key) return removeLocalFile(key)
    for (const entry of localFileCache.keys()) await removeLocalFile(entry)
  })
}

/**
 * 检查图片是否需要重新获取（URL过期或本地文件不存在）
 * @param {string} uri - 图片路径
 * @param {number} bufferSeconds - 缓冲时间（秒），默认60秒
 * @returns {Promise<boolean>} 是否需要重新获取
 */
export async function isImageExpiring(uri, bufferSeconds = 60) {
  if (!uri) return true
  ensureLocalCacheLoaded()
  const cacheKey = getCacheKey(uri)

  // 检查本地文件缓存
  if (localFileCache.has(cacheKey)) {
    const localInfo = localFileCache.get(cacheKey)

    // 检查是否过期
    if (!isLocalFileExpired(localInfo)) {
      // 检查文件是否存在
      const exists = await checkLocalFileExists(localInfo.localPath)
      if (exists) {
        return false // 本地文件有效，不需要重新获取
      }
    }
  }

  // 检查URL缓存
  if (!imageUrlCache.has(cacheKey)) {
    return true
  }

  const cached = imageUrlCache.get(cacheKey)
  const now = Math.floor(Date.now() / 1000)
  return (cached.expireAt - now) <= bufferSeconds
}

/**
 * 预加载图片到本地缓存（适用于已知即将使用的图片）
 * @param {string[]} uris - 要预加载的图片路径数组
 * @param {number} expireSeconds - 过期时间（秒），默认600秒
 * @param {boolean} useLocalCache - 是否保存到本地缓存，默认true
 * @returns {Promise<void>}
 */
export async function preloadImageUrls(uris, expireSeconds = 600, useLocalCache = true) {
  if (!Array.isArray(uris) || uris.length === 0) {
    return
  }

  // 过滤出需要预加载的图片
  const needPreload = []
  for (const uri of uris) {
    const isExpiring = await isImageExpiring(uri, 120)
    if (isExpiring) {
      needPreload.push(uri)
    }
  }

  if (needPreload.length > 0) {
    await getBatchSignedImageUrls(needPreload, expireSeconds, true, useLocalCache)
  }
}

/**
 * 获取本地缓存统计信息
 * @returns {Promise<{totalCount: number, totalSize: number, expiredCount: number}>}
 */
export async function getLocalCacheStats() {
  ensureLocalCacheLoaded()
  try {
    const result = await fileOperation('getSavedFileList')

    // 检查返回结果
    if (!result || !result.fileList || !Array.isArray(result.fileList)) {
      console.warn('获取缓存统计信息时文件列表结果无效')
      return {
        totalCount: 0,
        totalSize: 0,
        expiredCount: 0
      }
    }

    const fileList = result.fileList
    const now = Date.now()

    let totalSize = 0
    let expiredCount = 0

    // 计算总大小和过期文件数
    for (const file of fileList) {
      totalSize += file.size || 0
    }

    localFileCache.forEach((cacheInfo) => {
      if (now > cacheInfo.expireTime) {
        expiredCount++
      }
    })

    return {
      totalCount: fileList.length,
      totalSize: totalSize,
      expiredCount: expiredCount
    }
  } catch (error) {
    console.error('获取缓存统计失败:', error)
    return {
      totalCount: 0,
      totalSize: 0,
      expiredCount: 0
    }
  }
}

/**
 * 手动清理过期的本地缓存文件
 * @returns {Promise<number>} 清理后剩余的缓存文件数量
 */
export async function cleanExpiredLocalCache() {
  ensureLocalCacheLoaded()
  try {
    return await updateFiles(async () => {
      await refreshSavedFiles()
      await reserveSpace(0, 0)
      return savedFiles.size
    })
  } catch (error) {
    console.error('清理过期缓存失败:', error)
    return 0
  }
}
