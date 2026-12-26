import { defineStore } from 'pinia'
import { notificationAPI } from '../api'
import { HOME_NOTIFICATION_LIMIT } from '../api/home'
import { saveHomeCache } from '../utils/homeCache'
import { useAuthStore } from './auth'

export const useNotificationStore = defineStore('notifications', {
  state: () => ({
    // 通知相关状态
    notifications: [],
    homeLoadedAt: 0,
    homeRevision: 0,
    categories: [],
    isLoading: false,

    // 通知分页状态
    notificationCurrentPage: 1,
    notificationTotalPages: 1,
    notificationTotalCount: 0,
  }),

  getters: {
    // 检查通知是否有更多数据
    hasMore: (state) => {
      return state.notificationCurrentPage < state.notificationTotalPages
    }
  },

  actions: {
    // 获取通知列表
    async fetchNotifications(params = {}, options = {}) {
      const requestId = ++this.homeRevision
      const { silent = false } = options
      this.isLoading = !silent
      try {
        const defaultParams = {
          page: this.notificationCurrentPage,
          size: 10,
          status: 3, // 只获取已发布的通知
          ...params
        }

        const result = await notificationAPI.getNotifications(defaultParams, { silent })
        if (requestId !== this.homeRevision) return result

        if (params.page === 1 || !params.page) {
          this.notifications = (result.data || []).slice(0, HOME_NOTIFICATION_LIMIT)
        } else {
          this.notifications.push(...(result.data || []))
        }

        this.notificationTotalCount = result.total || 0
        this.notificationTotalPages = Math.ceil(this.notificationTotalCount / (params.size || 10))
        this.notificationCurrentPage = params.page || 1
        this.homeLoadedAt = Date.now()
        return result
      } catch (error) {
        console.error('获取信息列表失败:', error)
        throw error
      } finally {
        if (requestId === this.homeRevision) this.isLoading = false
      }
    },

    setHomeNotifications(notifications = []) {
      this.homeRevision++
      this.isLoading = false
      this.notifications = notifications.slice(0, HOME_NOTIFICATION_LIMIT)
      this.homeLoadedAt = Date.now()
      saveHomeCache('notifications', useAuthStore().userId, this.notifications, this.homeLoadedAt)
    },

    // 获取通知分类
    async fetchCategories() {
      const userId = useAuthStore().userId
      try {
        const result = await notificationAPI.getCategories()
        if (userId !== useAuthStore().userId) return
        this.categories = result || []
        return result
      } catch (error) {
        console.error('获取信息分类失败:', error)
        throw error
      }
    },

    // 重置状态
    resetState() {
      this.notifications = []
      this.homeLoadedAt = 0
      this.homeRevision++
      this.categories = []

      // 重置通知分页状态
      this.notificationCurrentPage = 1
      this.notificationTotalPages = 1
      this.notificationTotalCount = 0

      this.isLoading = false
    }
  }
})
