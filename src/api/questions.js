import { generateUUID, get, post } from '../utils/request'
import { useAuthStore } from '../stores/auth'

const retryDelays = [1000, 3000]

async function reportProgress(url, data) {
  const auth = useAuthStore()
  const { userId, sessionVersion } = auth
  const header = { 'X-Idempotency-Key': await generateUUID() }
  // 小程序长时间挂起后，服务端的幂等键可能已经过期。
  const retryUntil = Date.now() + 2 * 60 * 1000
  for (let attempt = 0; ; attempt++) {
    if (!auth.isLoggedIn || auth.userId !== userId || auth.sessionVersion !== sessionVersion) {
      throw new Error('登录状态已变化')
    }
    try {
      return await post(url, data, { silent: true, header, timeout: 10000 })
    } catch (error) {
      const retryable = error.isNetworkError || [502, 503, 504].includes(error.httpStatusCode)
      if (!retryable || attempt >= retryDelays.length || Date.now() >= retryUntil) throw error
      await new Promise(resolve => setTimeout(resolve, retryDelays[attempt]))
      if (Date.now() >= retryUntil) throw error
    }
  }
}

export const questionsAPI = {
  getProjects() {
    return get('/api/v0/questions/projects')
  },

  getQuestionIds(params) {
    return get('/api/v0/questions/list', params)
  },

  getQuestionDetail(id, options = {}) {
    return get(`/api/v0/questions/${id}`, null, options)
  },

  recordStudy(data) {
    return reportProgress('/api/v0/questions/study', data)
  },

  recordPractice(data) {
    return reportProgress('/api/v0/questions/practice', data)
  }
}
