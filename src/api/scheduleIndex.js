import { get } from '../utils/request'

export const scheduleIndexAPI = {
  getEmptyClassrooms(params) {
    return get('/api/v0/schedule/empty-classrooms', params)
  },

  getTeacherLocations(params) {
    return get('/api/v0/schedule/teacher-locations', params)
  },

  getAuditCourses(params) {
    return get('/api/v0/schedule/audit-courses', params)
  },

  suggestTeachers(params, options = {}) {
    return get('/api/v0/schedule/teachers/suggest', params, options)
  },

  suggestCourses(params, options = {}) {
    return get('/api/v0/schedule/courses/suggest', params, options)
  },

  getMeta(params, options = {}) {
    return get('/api/v0/schedule/meta', params, options)
  },
}
