import { get, post, put, del } from '../utils/request'

export const studyTaskAPI = {
  getList(params, options) {
    return get('/api/v0/study-tasks/', params, options)
  },

  getDetail(id) {
    return get(`/api/v0/study-tasks/${id}`)
  },

  create(data) {
    return post('/api/v0/study-tasks/', data)
  },

  update(id, data) {
    return put(`/api/v0/study-tasks/${id}`, data)
  },

  delete(id) {
    return del(`/api/v0/study-tasks/${id}`)
  },

  getStats(options) {
    return get('/api/v0/study-tasks/stats', undefined, options)
  }
}
