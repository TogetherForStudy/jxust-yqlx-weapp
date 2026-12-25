import { configAPI } from '../api/config'
import { semesterCache } from './semesterCache'

/**
 * 解析学期配置数据
 * @param {any} raw - API 响应或缓存数据
 * @returns {Object|null} 解析后的配置对象 { semesters: [...], current: '...' }
 */
export function parseSemesterConfig(raw) {
  if (!raw) return null
  let data = raw
  if (data?.value !== undefined) {
    data = data.value
  }
  if (typeof data === 'string') {
    try {
      data = JSON.parse(data)
    } catch (e) {
      console.error('学期配置 JSON 解析失败:', e.message)
      return null
    }
  }
  if (data && typeof data === 'object' && Array.isArray(data.semesters)) {
    return data
  }
  return null
}

/**
 * 解析日期为本地日期（消除时分秒与时区影响）
 * @param {string|Date} dateInput - 日期字符串 (如 '2026-08-31') 或 Date 对象
 * @returns {Date|null}
 */
export function parseLocalDate(dateInput) {
  if (!dateInput) return null
  if (dateInput instanceof Date) {
    return new Date(dateInput.getFullYear(), dateInput.getMonth(), dateInput.getDate(), 0, 0, 0, 0)
  }
  if (typeof dateInput === 'string') {
    const parts = dateInput.trim().split(/[-/]/).map(Number)
    if (parts.length >= 3 && !isNaN(parts[0]) && !isNaN(parts[1]) && !isNaN(parts[2])) {
      return new Date(parts[0], parts[1] - 1, parts[2], 0, 0, 0, 0)
    }
  }
  const d = new Date(dateInput)
  if (isNaN(d.getTime())) return null
  return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0)
}

/**
 * 获取当前配置中指定的当前学期对象
 * @param {Object} config - 学期配置
 * @returns {Object|null} 当前学期信息 { id, startDate, weeks }
 */
export function getCurrentSemester(config) {
  if (!config || !Array.isArray(config.semesters) || !config.current) {
    return null
  }
  return config.semesters.find((s) => s.id === config.current) || null
}

/**
 * 判断指定日期是否在学期范围内（包含开学前一周）
 * @param {Object} semester - 学期对象 { startDate, weeks }
 * @param {Date} [targetDate=new Date()] - 待检查的日期，默认为当前时间
 * @returns {boolean}
 */
export function isDateInSemester(semester, targetDate = new Date()) {
  if (!semester) return false
  const rawStartDate = semester.startDate || semester.start_date
  if (!rawStartDate) return false

  const startDay = parseLocalDate(rawStartDate)
  if (!startDay) return false

  const targetDay = parseLocalDate(targetDate)
  if (!targetDay) return false

  const maxWeeks = Number(semester.weeks || semester.week_count) || 0
  if (maxWeeks <= 0) return false

  const diffMs = targetDay.getTime() - startDay.getTime()
  const diffDays = Math.round(diffMs / (24 * 60 * 60 * 1000))
  const maxDays = maxWeeks * 7

  // 支持开学前一周（提前 7 天）至学期结束（最后一周周日）
  return diffDays >= -7 && diffDays < maxDays
}

/**
 * 计算指定日期是学期的第几周
 * @param {Object} semester - 学期对象
 * @param {Date} [targetDate=new Date()] - 待计算的日期
 * @returns {number} 周数（1 为第一周，可能超出范围或为非正数）
 */
export function calculateSemesterWeek(semester, targetDate = new Date()) {
  if (!semester) return 0
  const rawStartDate = semester.startDate || semester.start_date
  if (!rawStartDate) return 0

  const startDay = parseLocalDate(rawStartDate)
  if (!startDay) return 0

  const targetDay = parseLocalDate(targetDate)
  if (!targetDay) return 0

  const diffMs = targetDay.getTime() - startDay.getTime()
  const diffDays = Math.round(diffMs / (24 * 60 * 60 * 1000))
  return Math.floor(diffDays / 7) + 1
}

/**
 * 检查当前学期是否开放（当前时间是否在当前学期之内）
 * 每次进入功能时调用：优先获取最新系统配置，失败时降级读取本地缓存
 * @param {Object} [options]
 * @param {Date} [options.date=new Date()] - 检查的日期时间
 * @returns {Promise<{ isOpen: boolean, currentSemester: Object|null, config: Object|null, weekNumber: number }>}
 */
export async function checkCurrentSemesterOpen(options = {}) {
  const { date = new Date(), forceRefresh = false } = options
  let config = null
  let fetchError = null

  if (!forceRefresh && !semesterCache.shouldUpdate()) {
    const cached = semesterCache.get()
    if (cached?.semesters && cached?.current) {
      config = cached
    }
  }

  if (!config) {
    try {
      const response = await configAPI.getConfig('semesters')
      config = parseSemesterConfig(response)
      if (config?.semesters && config?.current) {
        semesterCache.save(config)
      }
    } catch (error) {
      fetchError = error
      console.warn('获取 semesters 配置失败，尝试降级读取本地缓存:', error?.message || error)
    }

    // 降级使用本地缓存
    if (!config?.semesters || !config?.current) {
      const cached = semesterCache.get()
      if (cached?.semesters && cached?.current) {
        config = cached
      }
    }
  }

  if (!config) {
    if (fetchError) throw fetchError
    throw new Error('未获取到学期配置信息')
  }

  const currentSemester = getCurrentSemester(config)
  if (!currentSemester) {
    return {
      isOpen: false,
      currentSemester: null,
      config,
      weekNumber: 0,
      reason: '未找到当前学期信息',
    }
  }

  const isOpen = isDateInSemester(currentSemester, date)
  const weekNumber = calculateSemesterWeek(currentSemester, date)

  return {
    isOpen,
    currentSemester,
    config,
    weekNumber,
  }
}
