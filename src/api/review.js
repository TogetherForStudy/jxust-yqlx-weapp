import { get, post } from '../utils/request'

export const reviewAPI = {
  getTeacherReviews(params) {
    // 首屏搜索由页面提供重试，翻页失败继续使用统一提示。
    return get('/api/v0/reviews/teacher', params, { publicRequest: true, silent: params.page === 1 })
  },

  createReview(data) {
    return post('/api/v0/reviews/', data)
  },

  getUserReviews(params) {
    return get('/api/v0/reviews/user', params)
  },
}
