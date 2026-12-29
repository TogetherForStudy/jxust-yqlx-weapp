import { defineStore } from 'pinia'
import { reviewAPI } from '../api'
import { REVIEW_STATUS, REVIEW_ATTITUDES, PAGINATION } from '../utils/constants'

export const useReviewsStore = defineStore('reviews', {
  state: () => ({
    // 教师评价列表
    teacherReviews: [],
    teacherReviewsTotal: 0,
    recommended: null,
    reviewRequest: 0,
    teacherReviewsLoading: false,

    // 用户评价记录
    userReviews: [],
    userReviewsTotal: 0,
    userReviewsLoading: false,

    // 当前查看的教师
    currentTeacher: null,

    // 搜索和筛选条件
    searchFilters: {
      teacherName: '',
      status: null,
      attitude: null
    },

    // 分页信息
    pagination: {
      page: PAGINATION.DEFAULT_PAGE,
      size: PAGINATION.DEFAULT_SIZE
    }
  }),

  getters: {
    // 获取评价状态文本
    getStatusText: () => (status) => {
      const statusMap = {
        [REVIEW_STATUS.PENDING]: '待审核',
        [REVIEW_STATUS.APPROVED]: '已通过',
        [REVIEW_STATUS.REJECTED]: '已拒绝'
      }
      return statusMap[status] || '未知状态'
    },

    // 获取评价态度文本
    getAttitudeText: () => (attitude) => {
      const attitudeMap = {
        [REVIEW_ATTITUDES.RECOMMEND]: '推荐',
        [REVIEW_ATTITUDES.AVOID]: '避雷',
        [REVIEW_ATTITUDES.NEUTRAL]: '中立'
      }
      return attitudeMap[attitude] || '未知'
    },

    // 获取评价态度样式类
    getAttitudeClass: () => (attitude) => {
      const classMap = {
        [REVIEW_ATTITUDES.RECOMMEND]: 'bg-success-soft text-success',
        [REVIEW_ATTITUDES.AVOID]: 'bg-danger-soft text-danger',
        [REVIEW_ATTITUDES.NEUTRAL]: 'bg-surface-muted text-fg'
      }
      return classMap[attitude] || 'bg-surface-muted text-fg'
    },

    // 获取状态样式类
    getStatusClass: () => (status) => {
      const classMap = {
        [REVIEW_STATUS.PENDING]: 'bg-warning-soft text-warning',
        [REVIEW_STATUS.APPROVED]: 'bg-success-soft text-success',
        [REVIEW_STATUS.REJECTED]: 'bg-danger-soft text-danger'
      }
      return classMap[status] || 'bg-surface-muted text-fg'
    },

    // 获取已通过的评价
    approvedTeacherReviews: (state) => {
      return state.teacherReviews.filter(review => review.status === REVIEW_STATUS.APPROVED)
    }
  },

  actions: {
    // 获取指定教师的评价
    async fetchTeacherReviews(teacherName, page = 1, size = 10) {
      const request = ++this.reviewRequest
      this.teacherReviewsLoading = true
      try {
        const params = { teacher_name: teacherName, page, size }
        const result = await reviewAPI.getTeacherReviews(params)

        if (request !== this.reviewRequest) return null
        if (page === 1) {
          this.teacherReviews = result.data || []
        } else {
          // 分页加载，追加数据
          this.teacherReviews.push(...(result.data || []))
        }

        this.teacherReviewsTotal = result.total || 0
        this.recommended = result.recommended ?? null
        this.currentTeacher = teacherName

        return result
      } catch (error) {
        if (request !== this.reviewRequest) return null
        console.error('获取教师评价失败:', error)
        throw error
      } finally {
        if (request === this.reviewRequest) this.teacherReviewsLoading = false
      }
    },

    // 创建教师评价
    async createTeacherReview(reviewData) {
      try {
        const result = await reviewAPI.createReview(reviewData)

        return result
      } catch (error) {
        console.error('创建评价失败:', error)
        throw error
      }
    },

    // 搜索教师
    async searchTeachers(keyword) {
      try {
        // 这里可以调用教师搜索API，或者从现有评价中提取教师名单
        // 暂时返回空数组，后续可以根据需要实现
        return []
      } catch (error) {
        console.error('搜索教师失败:', error)
        throw error
      }
    },

    // 重置搜索条件
    resetFilters() {
      this.searchFilters = {
        teacherName: '',
        status: null,
        attitude: null
      }
    },

    // 清除教师评价数据
    clearTeacherReviews() {
      this.teacherReviews = []
      this.teacherReviewsTotal = 0
      this.recommended = null
      this.reviewRequest++
      this.teacherReviewsLoading = false
      this.currentTeacher = null
    },

    // 清除用户评价数据
    clearUserReviews() {
      this.userReviews = []
      this.userReviewsTotal = 0
    }
  }
})
