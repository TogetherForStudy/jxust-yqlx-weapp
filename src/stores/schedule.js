import { defineStore } from 'pinia'
import { courseTableAPI, configAPI } from '../api'
import { useAuthStore } from './auth'
import { BIZ_STATUS_CODES, COURSE_COLORS } from '../utils/constants'
import { courseTableCache } from '../utils/courseTableCache'
import { semesterCache } from '../utils/semesterCache'
import { trackEvent } from '../utils/telemetry'

// 从最近一次成功校验起算，首页、课表页和冷启动共用同一个 24 小时窗口。
const COURSE_CHECK_INTERVAL = 24 * 60 * 60 * 1000

export const useScheduleStore = defineStore('schedule', {
  state: () => ({
    courseData: {},
    currentWeek: 1,
    pendingCourse: null,
    semester: '',
    isLoading: false,
    lastCheckedAt: 0,
    courseVersion: null,
    pendingLoad: null,
    // 当前学期是否存在用户编辑过的个人课表
    hasPersonalSchedule: false,
    // 学期开始时间（默认值，实际会从 API 获取）
    semesterStartDate: new Date(),
    // 课程颜色映射
    courseColors: new Map(),
    // 学期配置
    semesterConfig: null, // { semesters: [...], current: '2025-2026-1' }
    // 当前学期信息
    currentSemesterInfo: null, // { id, startDate, weeks }
    maxWeeks: 20,
    // 学期变更标志
    hasChanged: false,
    newSemester: ''
  }),

  getters: {
    // 获取当前周的课程
    currentWeekCourses: (state) => {
      return state.courseData
    },

    // 获取今天是第几周（使用普通函数以便通过 this 调用 actions）
    currentWeekNumber() {
      return this.calculateWeekNumber()
    },

    scheduleGrid() {
      const grid = []
      const timeSlots = [
        { period: 1, time: '08:30-10:05' },
        { period: 2, time: '10:25-12:00' },
        { period: 3, time: '14:00-15:35' },
        { period: 4, time: '15:55-17:30' },
        { period: 5, time: '19:00-20:35' }
      ]

      for (let period = 1; period <= 5; period++) {
        const row = {
          period,
          time: timeSlots[period - 1].time,
          courses: []
        }

        for (let day = 0; day < 7; day++) {
          const courseIndex = day * 5 + period
          const course = this.courseData[courseIndex.toString()]

          if (course) {
            const colorKey = `${course.course}-${course.teacher}`
            row.courses.push({
              ...course,
              day,
              period,
              colorIndex: this.courseColors.get(colorKey) ?? 0,
              isInCurrentWeek: this.isCourseInCurrentWeek(course.week)
            })
          } else {
            row.courses.push(null)
          }
        }

        grid.push(row)
      }

      return grid
    },

    // 周数列表
    weekOptions() {
      const maxWeeks = this.maxWeeks
      return Array.from({ length: maxWeeks }, (_, i) => {
        const weekNum = i + 1
        const isCurrentWeek = weekNum === this.currentWeekNumber
        return {
          value: weekNum,
          label: `第${weekNum}周`,
          isCurrentWeek
        }
      })
    },

    // 判断当前选择的周是否在学期内
    isInSemester: (state) => {
      return state.currentWeek >= 1 && state.currentWeek <= state.maxWeeks
    },

    // 判断当前真实日期是否在学期周内（用于显示"假期中"提示）
    isInSemesterWeek() {
      const realWeek = this.calculateWeekNumber()
      return realWeek >= 1 && realWeek <= this.maxWeeks
    },

    // 获取所有学期列表
    semesterList: (state) => {
      return state.semesterConfig?.semesters || []
    },

    // 判断当前选择的学期是否与配置中的current学期一致
    isSemesterMismatch: (state) => {
      if (!state.semesterConfig || !state.semesterConfig.current) {
        return false
      }
      return state.semester !== state.semesterConfig.current
    }
  },

  actions: {
    invalidateCourseTable() {
      this.pendingLoad = null
      this.lastCheckedAt = 0
      this.courseVersion = null
      this.isLoading = false
      this.courseData = {}
      this.courseColors.clear()
      this.hasPersonalSchedule = false
    },

    // 首页和课表页共用一次版本检查。离线回退不延长有效期。
    async initialize(forceRefresh = false) {
      const auth = useAuthStore()
      if (!auth.isLoggedIn || !auth.userClass) return
      const age = Date.now() - this.lastCheckedAt
      if (!forceRefresh && this.lastCheckedAt && age >= 0 && age < COURSE_CHECK_INTERVAL) {
        trackEvent('schedule_action', { action: 'memory_hit' })
        return { newSemester: this.semesterConfig?.current }
      }
      await this.fetchCourseTable(this.semester, forceRefresh, true)
      return { newSemester: this.semesterConfig?.current }
    },

    async prepareSemester(forceRefresh) {
      if (!forceRefresh && this.semester && this.semesterConfig && !semesterCache.shouldUpdate()) return
      await this.fetchSemesterConfig(forceRefresh)

      if (!this.hasChanged) {
        this.hasChanged = this.checkSemesterChange()
      }

      if (this.hasChanged && this.semesterConfig?.current) {
        this.newSemester = this.semesterConfig.current
      } else {
        this.newSemester = ''
        if (this.semesterConfig?.current) {
          semesterCache.saveLastKnownCurrent(this.semesterConfig.current)
        }
      }
    },

    /**
     * 计算指定日期是学期的第几周
     * @param {Date} date - 要计算的日期，默认为今天
     * @returns {number} 周数（可能为负数或超出学期范围）
     */
    calculateWeekNumber(date = new Date()) {
      // 标准化到当天的 00:00:00，消除时分秒和时区影响
      const targetDay = new Date(date.getFullYear(), date.getMonth(), date.getDate())
      const startDate = new Date(
        this.semesterStartDate.getFullYear(),
        this.semesterStartDate.getMonth(),
        this.semesterStartDate.getDate()
      )
      const diffTime = targetDay.getTime() - startDate.getTime()
      const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24))
      return Math.floor(diffDays / 7) + 1
    },

    /**
     * 获取学期配置信息（支持缓存，每天仅请求一次）
     * @param {boolean} forceRefresh - 是否强制刷新，忽略缓存
     * @returns {Promise<Object>} 返回 { config, hasChanged, newSemester }
     */
    async fetchSemesterConfig(forceRefresh = false) {
      try {
        // 在获取新配置前，先获取用户已确认的当前学期（用于检测变更）
        const lastKnownCurrent = semesterCache.getLastKnownCurrent()

        // 检查是否需要更新缓存
        if (!forceRefresh && !semesterCache.shouldUpdate()) {
          const cachedConfig = semesterCache.get()
          if (cachedConfig) {
            this.semesterConfig = cachedConfig
            // 首次加载时初始化学期信息
            if (!this.semester) {
              this.initializeSemester()
            }
            return { config: cachedConfig, hasChanged: false }
          }
        }

        // 从API获取学期配置
        const response = await configAPI.getConfig('semesters', { silent: !forceRefresh && !!this.semesterConfig })

        // 验证响应数据结构
        if (response?.value) {
          // 尝试解析 value（可能是 JSON 字符串）
          let configData = response.value
          if (typeof configData === 'string') {
            try {
              configData = JSON.parse(configData)
            } catch (e) {
              console.error('学期配置 JSON 解析失败:', e.message)
            }
          }

          // 对比已确认学期与服务器最新学期，检测是否变更
          this.hasChanged = lastKnownCurrent && configData.current && configData.current !== lastKnownCurrent
          this.newSemester = configData.current

          // 保存到缓存
          semesterCache.save(configData)
          this.semesterConfig = configData

          // 首次加载时初始化学期信息
          if (!this.semester) {
            this.initializeSemester()
          }

          return { config: configData }
        } else {
          console.error('API 响应缺少 value 字段，响应键:', response ? Object.keys(response) : 'response 为空')
        }
      } catch (error) {
        console.error('获取学期配置失败:', error)

        // 失败时尝试使用缓存
        const cachedConfig = semesterCache.get()
        if (cachedConfig) {
          this.semesterConfig = cachedConfig
          // 首次加载时初始化学期信息
          if (!this.semester) {
            this.initializeSemester()
          }
          return { config: cachedConfig }
        }

        throw error
      }
    },

    /**
     * 初始化学期信息（首次加载时调用）
     */
    initializeSemester() {
      if (!this.semesterConfig) {
        console.warn('semesterConfig 未初始化')
        return
      }

      // 获取用户手动选择的学期，如果没有则使用配置中的 current
      const userSelected = semesterCache.getUserSelectedSemester()
      const targetSemesterId = this.semesterConfig.semesters?.some(item => item.id === userSelected)
        ? userSelected
        : this.semesterConfig.current

      this.updateSemesterInfo(targetSemesterId, true)
    },

    /**
     * 更新学期信息
     * @param {string} semesterId - 学期ID
     * @param {boolean} updateCurrentWeek - 是否更新当前周数
     */
    updateSemesterInfo(semesterId, updateCurrentWeek = false) {
      if (!this.semesterConfig?.semesters) {
        console.error('semesterConfig.semesters 不可用')
        return
      }

      const targetSemester = this.semesterConfig.semesters.find(
        s => s.id === semesterId
      )

      if (!targetSemester) {
        console.warn(`未找到目标学期: ${semesterId}`)
        return
      }

      this.currentSemesterInfo = targetSemester
      this.semester = targetSemester.id
      this.maxWeeks = targetSemester.weeks
      const startMatch = typeof targetSemester.startDate === 'string'
        ? targetSemester.startDate.trim().match(/^(\d{4})-(\d{1,2})-(\d{1,2})/)
        : null
      this.semesterStartDate = startMatch
        ? new Date(Number(startMatch[1]), Number(startMatch[2]) - 1, Number(startMatch[3]))
        : new Date(targetSemester.startDate)

      // 仅在需要时更新当前周数
      if (updateCurrentWeek) {
        const realWeek = this.calculateWeekNumber()

        // 学期自动定位不计入用户切周，假期中默认显示第一周。
        this.currentWeek = realWeek >= 1 && realWeek <= this.maxWeeks ? realWeek : 1
      }
    },

    /**
     * 切换学期
     * @param {string} semesterId - 学期ID
     */
    async switchSemester(semesterId) {
      const semester = this.semesterConfig?.semesters.find(s => s.id === semesterId)
      if (!semester) {
        throw new Error('学期不存在')
      }

      // 拉取成功后再切换，失败时仍显示原学期的周次和课程。
      const result = await this.fetchCourseTable(semesterId, true)
      if (!result) return false
      this.updateSemesterInfo(semesterId, true)
      semesterCache.saveUserSelectedSemester(semesterId)
      return true
    },

    /**
     * 确认当前学期变更（用户点击确认后调用）
     * 持久化 lastKnownCurrent 和 userSelectedSemester，清除变更标志
     */
    acknowledgeCurrentSemester() {
      if (this.semesterConfig?.current) {
        semesterCache.saveLastKnownCurrent(this.semesterConfig.current)
        semesterCache.saveUserSelectedSemester(this.semesterConfig.current)
      }
      this.hasChanged = false
      this.newSemester = ''
    },

    /**
     * 检查学期是否发生变更
     * @returns {boolean} 如果学期发生变更返回true
     * 注意：此方法假设 semesterConfig 已经被加载（通过 fetchSemesterConfig 调用）
     */
    checkSemesterChange() {
      try {
        const lastKnownCurrent = semesterCache.getLastKnownCurrent()

        if (!this.semesterConfig) {
          console.warn('semesterConfig 未加载，无法检查学期变更')
          return false
        }

        // 对比用户已确认的学期与配置中的当前学期
        if (lastKnownCurrent && this.semesterConfig.current !== lastKnownCurrent) {
          return true
        }

        return false
      } catch (error) {
        console.error('检查学期变更失败:', error)
        return false
      }
    },

    /**
     * 扫描 courseData 并更新 courseColors 映射
     */
    assignCourseColors() {
      for (let day = 0; day < 7; day++) {
        for (let period = 1; period <= 5; period++) {
          const courseIndex = day * 5 + period
          const course = this.courseData[courseIndex.toString()]
          if (course) {
            const colorKey = `${course.course}-${course.teacher}`
            if (!this.courseColors.has(colorKey)) {
              const colorIndex = Math.abs(this.hashCode(colorKey)) % COURSE_COLORS.length
              this.courseColors.set(colorKey, colorIndex)
            }
          }
        }
      }
    },

    hashCode(str) {
      let hash = 0
      for (let i = 0; i < str.length; i++) {
        hash = ((hash << 5) - hash + str.charCodeAt(i)) & 0xffffffff
      }
      return hash
    },

    // 生成课程颜色索引
    generateCourseColorIndex(key) {
      // 根据课程名称生成固定的颜色索引
      return Math.abs(this.hashCode(key)) % COURSE_COLORS.length
    },

    /**
     * 检查课程是否在指定周
     * @param {string} weekStr - 周数字符串，例如 "1-4,6-17周", "10-17周", "1-4,6-17单周"
     * @param {number|null} targetWeek - 目标周数，null表示使用用户当前选择的周
     * @returns {boolean}
     */
    isCourseInWeek(weekStr, targetWeek = null) {
      if (!weekStr) return false

      const week = targetWeek !== null ? targetWeek : this.currentWeek

      // 解析周数字符串
      const weekRanges = weekStr.split(',')

      for (const range of weekRanges) {
        if (this.isWeekInRange(week, range.trim())) {
          return true
        }
      }

      return false
    },

    // 检查课程是否在当前周（用户选择的周）
    isCourseInCurrentWeek(weekStr) {
      return this.isCourseInWeek(weekStr, this.currentWeek)
    },

    // 检查课程是否在今天所在的周
    isCourseInTodayWeek(weekStr) {
      return this.isCourseInWeek(weekStr, this.currentWeekNumber)
    },

    // 检查周数是否在范围内
    isWeekInRange(week, rangeStr) {
      // 移除"周"字符
      rangeStr = rangeStr.replace(/[周]/g, '')

      // 处理单双周
      const isOddWeek = rangeStr.includes('单')
      const isEvenWeek = rangeStr.includes('双')
      rangeStr = rangeStr.replace(/[单双]/g, '')

      if (isOddWeek && week % 2 === 0) return false
      if (isEvenWeek && week % 2 === 1) return false

      // 解析范围
      if (rangeStr.includes('-')) {
        const [start, end] = rangeStr.split('-').map(Number)
        return week >= start && week <= end
      } else {
        return week === Number(rangeStr)
      }
    },

    /**
     * 获取课程表（支持版本检测和缓存）
     * @param {string} semester - 学期标识
     * @param {boolean} forceRefresh - 是否强制刷新，忽略缓存
     * @returns {Promise} 返回课表数据
     */
    async fetchCourseTable(semester = this.semester, forceRefresh = false, prepareSemester = false) {
      if (this.pendingLoad && !forceRefresh) return this.pendingLoad

      const auth = useAuthStore()
      const userId = auth.userId
      const classId = auth.userClass
      const isCurrent = () => this.pendingLoad === task && auth.userId === userId && auth.userClass === classId
      const task = Promise.resolve().then(async () => {
        if (!isCurrent()) return
        if (prepareSemester) {
          await this.prepareSemester(forceRefresh)
          if (!isCurrent()) return
          semester = this.semester
        }
        if (!semester) return
        return this.requestCourseTable(semester, forceRefresh, isCurrent)
      })
      this.pendingLoad = task
      this.isLoading = forceRefresh || !Object.keys(this.courseData).length
      this.lastCheckedAt = 0
      try {
        return await task
      } finally {
        if (this.pendingLoad === task) {
          this.pendingLoad = null
          this.isLoading = false
        }
      }
    },

    async requestCourseTable(semester, forceRefresh, isCurrent) {
      const authStore = useAuthStore()
      const currentClassId = authStore.userClass
      let cache = null
      if (!forceRefresh) {
        if (semester === this.semester && this.courseVersion) {
          cache = { data: this.courseData, timestamp: this.courseVersion, personal: this.hasPersonalSchedule }
        } else {
          cache = courseTableCache.readCourseTable(semester, currentClassId, authStore.userId)
          if (cache && semester === this.semester && cache.personal !== null && cache.checkedAt) {
            this.courseData = cache.data
            this.assignCourseColors()
            this.hasPersonalSchedule = cache.personal
            this.isLoading = false
            const age = Date.now() - cache.checkedAt
            if (age >= 0 && age < COURSE_CHECK_INTERVAL) {
              this.courseVersion = cache.timestamp
              this.lastCheckedAt = cache.checkedAt
              trackEvent('schedule_action', { action: 'disk_hit' })
              return { course_data: cache.data, semester, from_cache: true }
            }
          }
        }
      }
      if (semester === this.semester) this.courseVersion = null
      try {
        const lastModified = cache && cache.personal !== null ? cache.timestamp : null
        const options = { silent: !!cache }
        let result = await courseTableAPI.getCourseTable({ semester, last_modified: lastModified }, options)
        if (!isCurrent()) return

        // 同一秒内个人课表和班级课表的版本可能相同，旧服务也可能在时间戳回退时返回无变化。
        const matchesCache = lastModified !== null && result.last_modified === lastModified &&
          result.has_personal_schedule === cache.personal && result.class_id === currentClassId
        if (!result.has_changes && !matchesCache) {
          cache = null
          courseTableCache.clearCache(semester)
          result = await courseTableAPI.getCourseTable({ semester })
          if (!isCurrent()) return
        }

        if (result.class_id && result.class_id !== currentClassId) {
          authStore.setBoundClass(result.class_id)
        }
        const data = result.has_changes ? result.course_data : cache?.data
        if (data !== this.courseData) {
          this.courseData = data || {}
          this.assignCourseColors()
        }
        this.courseVersion = result.last_modified
        this.semester = result.semester || semester || this.semester
        this.hasPersonalSchedule = result.has_personal_schedule === true
        trackEvent('schedule_action', { action: result.has_changes ? 'network_sync' : 'version_hit' })
        if (result.has_changes) {
          courseTableCache.saveCourseTable(
            this.semester,
            this.courseData,
            result.last_modified,
            result.class_id,
            this.hasPersonalSchedule,
            authStore.userId
          )
        } else if (matchesCache) {
          courseTableCache.markChecked(this.semester, authStore.userId, result.last_modified)
        }

        this.lastCheckedAt = Date.now()
        return result
      } catch (error) {
        if (!isCurrent()) return
        if (Number(error?.businessStatusCode) === BIZ_STATUS_CODES.COURSE_TABLE_SCHEDULE_NOT_FOUND || error.httpStatusCode === 403) {
          courseTableCache.clearCache(semester)
          if (this.semester === semester) this.invalidateCourseTable()
          throw error
        }

        if (cache) {
          if (cache.data !== this.courseData) {
            this.courseData = cache.data
            this.assignCourseColors()
          }
          this.courseVersion = cache.personal === null ? null : cache.timestamp
          this.hasPersonalSchedule = cache.personal === true
          this.semester = semester || this.semester
          trackEvent('schedule_action', { action: 'offline_fallback' })
          return {
            course_data: cache.data,
            semester: semester,
            from_cache: true
          }
        }

        throw error
      }
    },

    // 搜索班级
    async searchClass(keyword, page = 1, size = 10) {
      try {
        const response = await courseTableAPI.searchClass({ keyword, page, size })
        return {
          classes: response.list || [],
          total: response.total || 0,
          page: response.page || page,
          size: response.size || size
        }
      } catch (error) {
        console.error('搜索班级失败:', error)
        throw error
      }
    },

    /**
     * 更新班级
     * @param {string} classId - 班级ID
     */
    async updateClass(classId) {
      const auth = useAuthStore()
      const userId = auth.userId
      await courseTableAPI.updateClass({ class_id: classId })
      if (auth.userId !== userId) return
      if (auth.userClass === classId) {
        this.invalidateCourseTable()
        courseTableCache.clearAllCache()
      } else {
        auth.setBoundClass(classId)
      }
    },

    async resetPersonalSchedule() {
      const semester = this.semester
      const auth = useAuthStore()
      const userId = auth.userId
      await courseTableAPI.deleteSchedule(semester)
      if (userId !== auth.userId) return
      courseTableCache.clearCache(semester)
      if (semester === this.semester) this.invalidateCourseTable()
    },

    // 周选择器、箭头、左右滑动和回到本周共用此入口。
    setCurrentWeek(week) {
      if (week === this.currentWeek) return
      this.currentWeek = week
      trackEvent('schedule_action', { action: 'week_switch' })
    },

    // 获取课程详情
    getCourseDetail(day, period) {
      const courseIndex = day * 5 + period
      return this.courseData[courseIndex.toString()] || null
    },

    /**
     * 编辑课程格子（添加、编辑、删除）
     * @param {string} semester - 学期标识
     * @param {number} index - 课程格子索引
     * @param {object} courseData - 课程数据
     * @param {string} operationType - 操作类型：add/edit/delete
     * @param {object} originalCourse - 原始课程数据（编辑和删除时需要）
     */
    async editCourseCell(semester, index, courseData, operationType = 'add', originalCourse = null) {
      const auth = useAuthStore()
      const userId = auth.userId
      const classId = auth.userClass
      const targetSemester = semester || this.semester
      try {
        // 获取当前格子的所有课程数据
        const currentCourses = this.courseData[index.toString()] || []
        const coursesArray = Array.isArray(currentCourses) ? [...currentCourses] : []

        let updatedCourses = []

        if (operationType === 'add') {
          // 添加课程：保留所有现有课程，添加新课程
          updatedCourses = [...coursesArray, courseData]
        } else if (operationType === 'edit') {
          // 编辑课程：替换特定课程，保留其他课程
          updatedCourses = coursesArray.map(course => {
            if (this.isSameCourse(course, originalCourse)) {
              return courseData
            }
            return course
          })
        } else if (operationType === 'delete') {
          // 删除课程：移除特定课程，保留其他课程
          updatedCourses = coursesArray.filter(course =>
            !this.isSameCourse(course, originalCourse)
          )
        }

        await courseTableAPI.editCourseCell({
          semester: targetSemester,
          index: index.toString(),
          value: updatedCourses
        })

        // 编辑后清除缓存，确保下次获取最新数据
        if (auth.userId !== userId || auth.userClass !== classId) return
        courseTableCache.clearCache(targetSemester)

        // 强制刷新课程表数据
        if (this.semester === targetSemester) await this.fetchCourseTable(targetSemester, true)
      } catch (error) {
        console.error('编辑课程格子失败:', error)
        throw error
      }
    },

    // 判断是否是同一个课程（用于编辑和删除时定位课程）
    isSameCourse(course1, course2) {
      if (!course1 || !course2) return false
      return course1.course === course2.course &&
        course1.teacher === course2.teacher &&
        course1.week === course2.week &&
        course1.classroom === course2.classroom
    },

    // 计算课程格子索引（从1开始）
    calculateCourseIndex(dayIndex, period) {
      return dayIndex * 5 + period
    }
  }
})
