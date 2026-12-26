import { get } from '../utils/request'

export const notificationAPI = {
  getNotifications(params, options = {}) {
    return get('/api/v0/notifications/', params, options)
  },

  getNotificationDetail(id, options = {}) {
    return get(`/api/v0/notifications/${id}`, undefined, options)
  },

  getCategories(options = {}) {
    return get('/api/v0/categories/', undefined, options)
  },

}
