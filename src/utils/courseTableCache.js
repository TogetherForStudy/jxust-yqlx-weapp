import Taro from '@tarojs/taro'

/**
 * 课表缓存管理类
 * 用于管理课表数据的本地缓存和版本控制
 */
class CourseTableCache {
  constructor() {
    this.storagePrefix = 'courseTable_'
    this.timestampSuffix = '_timestamp'
    this.classIdSuffix = '_classId'
    this.sourceSuffix = '_personal'
    this.checkSuffix = '_checked'
  }

  /**
   * 获取缓存的课表数据
   * @param {string} semester - 学期标识
   * @returns {object|null} 课表数据或null
   */
  getCachedData(semester) {
    try {
      const key = `${this.storagePrefix}${semester}`
      const data = Taro.getStorageSync(key)
      return data || null
    } catch (error) {
      console.error('获取缓存数据失败:', error)
      return null
    }
  }

  /**
   * 获取缓存的时间戳
   * @param {string} semester - 学期标识
   * @returns {number|null} 时间戳或null
   */
  getCachedTimestamp(semester) {
    try {
      const key = `${this.storagePrefix}${semester}${this.timestampSuffix}`
      const timestamp = Taro.getStorageSync(key)
      return timestamp ? parseInt(timestamp, 10) : null
    } catch (error) {
      console.error('获取缓存时间戳失败:', error)
      return null
    }
  }

  /**
   * 获取缓存的班级ID
   * @param {string} semester - 学期标识
   * @returns {string|null} 班级ID或null
   */
  getCachedClassId(semester) {
    try {
      const key = `${this.storagePrefix}${semester}${this.classIdSuffix}`
      const classId = Taro.getStorageSync(key)
      return classId || null
    } catch (error) {
      console.error('获取缓存班级ID失败:', error)
      return null
    }
  }

  // 旧缓存未记录来源，首次联网时重新获取完整课表。
  getCachedSource(semester) {
    try {
      const value = Taro.getStorageSync(this.storagePrefix + semester + this.sourceSuffix)
      return typeof value === 'boolean' ? value : null
    } catch (error) {
      console.error('获取课表来源失败:', error)
      return null
    }
  }

  /**
   * 保存课表数据和时间戳
   * @param {string} semester - 学期标识
   * @param {object} courseData - 课表数据
   * @param {number} timestamp - 时间戳
   * @param {string} classId - 班级ID
   * @param {boolean} hasPersonalSchedule - 是否为个人课表
   */
  saveCourseTable(semester, courseData, timestamp, classId, hasPersonalSchedule, userId) {
    try {
      const dataKey = `${this.storagePrefix}${semester}`
      const timestampKey = `${this.storagePrefix}${semester}${this.timestampSuffix}`
      const classIdKey = `${this.storagePrefix}${semester}${this.classIdSuffix}`

      const sourceKey = this.storagePrefix + semester + this.sourceSuffix
      Taro.removeStorageSync(timestampKey)
      Taro.removeStorageSync(dataKey + this.checkSuffix)
      Taro.setStorageSync(dataKey, courseData)
      Taro.setStorageSync(classIdKey, classId)
      Taro.setStorageSync(sourceKey, hasPersonalSchedule)
      Taro.setStorageSync(timestampKey, timestamp.toString())
      this.markChecked(semester, userId, timestamp)
    } catch (error) {
      console.error('保存课表缓存失败:', error)
    }
  }

  // 版本号来自服务器，校验时间来自本机，两者独立。无变化时只写这个小记录。
  markChecked(semester, userId, timestamp) {
    if (userId == null) return
    try {
      Taro.setStorageSync(this.storagePrefix + semester + this.checkSuffix, {
        userId, timestamp, checkedAt: Date.now()
      })
    } catch (error) {
      console.warn('保存课表校验时间失败', error)
    }
  }

  /**
   * 清除指定学期的缓存
   * @param {string} semester - 学期标识
   */
  clearCache(semester) {
    try {
      const dataKey = `${this.storagePrefix}${semester}`
      const timestampKey = `${this.storagePrefix}${semester}${this.timestampSuffix}`
      const classIdKey = `${this.storagePrefix}${semester}${this.classIdSuffix}`

      Taro.removeStorageSync(dataKey)
      Taro.removeStorageSync(timestampKey)
      Taro.removeStorageSync(classIdKey)
      Taro.removeStorageSync(this.storagePrefix + semester + this.sourceSuffix)
      Taro.removeStorageSync(dataKey + this.checkSuffix)

    } catch (error) {
      console.error('清除课表缓存失败:', error)
    }
  }

  /**
   * 清除所有课表缓存
   */
  clearAllCache() {
    try {
      const info = Taro.getStorageInfoSync()
      const keys = info.keys.filter(key => key.startsWith(this.storagePrefix))
      keys.forEach(key => {
        Taro.removeStorageSync(key)
      })
    } catch (error) {
      console.error('清除所有课表缓存失败:', error)
    }
  }

  /**
   * 读取班级匹配的完整缓存，避免校验和使用时重复同步读取课表。
   * @param {string} semester - 学期标识
   * @param {string} currentClassId - 当前用户的班级ID
   * @returns {object|null}
   */
  readCourseTable(semester, currentClassId, userId) {
    if (!currentClassId || this.getCachedClassId(semester) !== currentClassId) return null
    const timestamp = this.getCachedTimestamp(semester)
    if (!timestamp) return null
    let checkedAt = 0
    try {
      const check = Taro.getStorageSync(this.storagePrefix + semester + this.checkSuffix)
      if (check) {
        if (check.userId !== userId || check.timestamp !== timestamp) return null
        checkedAt = check.checkedAt
      }
    } catch {
      return null
    }
    const data = this.getCachedData(semester)
    if (!data) return null
    return { data, timestamp, personal: this.getCachedSource(semester), checkedAt }
  }
}

// 导出单例
export const courseTableCache = new CourseTableCache()

