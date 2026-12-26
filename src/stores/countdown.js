import { defineStore } from 'pinia'
import { countdownAPI } from '../api'
import { invalidateHomeCache } from '../utils/homeCache'

// 按本地日期 00:00 解析，避免 iOS 对 YYYY-MM-DD 按 UTC 解析导致跨天偏差
function parseLocalDate(dateStr) {
  if (!dateStr) return new Date(0)
  const match = String(dateStr).trim().match(/^(\d{4})-(\d{1,2})-(\d{1,2})/)
  if (match) {
    return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
  }
  let d = new Date(dateStr)
  if (Number.isNaN(d.getTime())) {
    d = new Date(String(dateStr).trim().replace(/-/g, '/'))
  }
  if (Number.isNaN(d.getTime())) return new Date(0)
  d.setHours(0, 0, 0, 0)
  return d
}

export const useCountdownStore = defineStore('countdown', {
  state: () => ({
    // 倒数日列表
    countdowns: [],
    homeLoadedAt: 0,
    homeRevision: 0,
    version: 0,
    // 加载状态
    isLoading: false,
    // 错误信息
    error: null
  }),

  getters: {
    // 按目标日期排序的倒数日列表
    sortedCountdowns: (state) => {
      return [...state.countdowns].sort((a, b) => {
        return parseLocalDate(a.target_date) - parseLocalDate(b.target_date)
      })
    },

    // 即将到来的倒数日（未过期的）
    upcomingCountdowns: (state) => {
      const now = new Date()
      now.setHours(0, 0, 0, 0)

      return state.countdowns.filter(countdown => {
        return parseLocalDate(countdown.target_date) >= now
      }).sort((a, b) => {
        return parseLocalDate(a.target_date) - parseLocalDate(b.target_date)
      })
    },

    // 已过期的倒数日
    expiredCountdowns: (state) => {
      const now = new Date()
      now.setHours(0, 0, 0, 0)

      return state.countdowns.filter(countdown => {
        return parseLocalDate(countdown.target_date) < now
      }).sort((a, b) => {
        return parseLocalDate(b.target_date) - parseLocalDate(a.target_date) // 倒序，最近过期的在前
      })
    }
  },

  actions: {
    // 获取倒数日列表
    async fetchCountdowns() {
      const version = this.version
      const revision = this.homeRevision
      this.isLoading = true
      this.error = null

      try {
        const data = await countdownAPI.getList()
        if (version !== this.version || revision !== this.homeRevision) return
        this.countdowns = data || []
        this.homeLoadedAt = Date.now()
        invalidateHomeCache(this, 'countdowns')
        return data
      } catch (error) {
        if (version !== this.version) return
        this.error = '获取倒数日列表失败，请稍后重试'
        console.error('获取倒数日列表失败:', error)
        throw error
      } finally {
        if (version === this.version) this.isLoading = false
      }
    },

    // 获取倒数日详情
    async fetchCountdownDetail(id) {
      const version = this.version
      try {
        const data = await countdownAPI.getDetail(id)
        if (version !== this.version) return

        // 更新本地列表中的对应项
        const index = this.countdowns.findIndex(item => item.id === id)
        if (index !== -1) {
          this.countdowns[index] = data
        }

        return data
      } catch (error) {
        console.error('获取倒数日详情失败:', error)
        throw error
      }
    },

    // 创建倒数日
    async createCountdown(countdownData) {
      const version = this.version
      try {
        const data = await countdownAPI.create(countdownData)
        if (version !== this.version) return
        invalidateHomeCache(this, 'countdowns')

        // 将新创建的倒数日添加到列表中
        if (data) {
          this.countdowns.push(data)
        }

        return data
      } catch (error) {
        console.error('创建倒数日失败:', error)
        throw error
      }
    },

    // 更新倒数日
    async updateCountdown(id, countdownData) {
      const version = this.version
      try {
        const data = await countdownAPI.update(id, countdownData)
        if (version !== this.version) return
        invalidateHomeCache(this, 'countdowns')

        // 更新本地列表中的对应项
        const index = this.countdowns.findIndex(item => item.id === id)
        if (index !== -1) {
          this.countdowns[index] = data || {
            ...this.countdowns[index],
            ...countdownData
          }
        }

        return data
      } catch (error) {
        console.error('更新倒数日失败:', error)
        throw error
      }
    },

    // 删除倒数日
    async deleteCountdown(id) {
      const version = this.version
      try {
        await countdownAPI.delete(id)
        if (version !== this.version) return
        invalidateHomeCache(this, 'countdowns')

        // 从本地列表中移除
        const index = this.countdowns.findIndex(item => item.id === id)
        if (index !== -1) {
          this.countdowns.splice(index, 1)
        }

        return true
      } catch (error) {
        console.error('删除倒数日失败:', error)
        throw error
      }
    },

    // 清空倒数日列表
    clearCountdowns() {
      this.countdowns = []
      this.version++
      this.homeRevision++
      this.homeLoadedAt = 0
      this.isLoading = false
      this.error = null
    },

    // 计算剩余天数
    calculateDaysLeft(targetDate) {
      const target = parseLocalDate(targetDate)
      const today = new Date()
      today.setHours(0, 0, 0, 0)

      const diffTime = target - today
      return Math.round(diffTime / (1000 * 60 * 60 * 24))
    },

    formatDate(dateStr) {
      const daysLeft = this.calculateDaysLeft(dateStr)

      if (daysLeft === 0) return '今天'
      if (daysLeft === 1) return '明天'
      if (daysLeft === -1) return '昨天'
      if (daysLeft > 0) return `${daysLeft}天后`
      return `${Math.abs(daysLeft)}天前`
    },

    // 获取倒数日状态
    getCountdownStatus(targetDate) {
      const daysLeft = this.calculateDaysLeft(targetDate)

      if (daysLeft < 0) {
        return 'expired' // 已过期
      } else if (daysLeft === 0) {
        return 'today' // 今天
      } else if (daysLeft <= 3) {
        return 'urgent' // 紧急（3天内）
      } else if (daysLeft <= 7) {
        return 'soon' // 即将到来（一周内）
      } else {
        return 'normal' // 正常
      }
    }
  }
})
