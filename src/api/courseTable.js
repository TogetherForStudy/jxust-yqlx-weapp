import { get, post, put, del } from '../utils/request'
import { BIZ_STATUS_CODES } from '../utils/constants'

export const courseTableAPI = {
  // 该学期尚无班级课表属于预期业务场景，交由页面展示友好提示
  getCourseTable(params, options = {}) {
    return get('/api/v0/coursetable/', params, {
      silentBizCodes: [BIZ_STATUS_CODES.COURSE_TABLE_SCHEDULE_NOT_FOUND],
      ...options
    })
  },

  getBindCount() {
    return get('/api/v0/coursetable/bind-count', null, { silent: true })
  },

  recordBindLimitContact() {
    return post('/api/v0/coursetable/bind-limit/contact', {}, { silent: true })
  },

  searchClass(params) {
    return get('/api/v0/coursetable/search', params)
  },

  updateClass(data) {
    return put('/api/v0/coursetable/class', data, {
      silentBizCodes: [BIZ_STATUS_CODES.COURSE_TABLE_BIND_LIMIT_REACHED]
    })
  },

  editCourseCell(data) {
    return put('/api/v0/coursetable/', data)
  },

  deleteSchedule(semester) {
    if (!semester) return Promise.reject(new Error('缺少学期信息'))
    return del(`/api/v0/coursetable/schedule?semester=${encodeURIComponent(semester)}`)
  }
}
