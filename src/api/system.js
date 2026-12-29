import { get } from '../utils/request'

export const systemAPI = {
  healthCheck() {
    return get('/health', null, { publicRequest: true, silent: true })
  }
}

export const statAPI = {
  getSystemOnline() {
    return get('/api/v0/stat/system/online', null, { silent: true })
  },

  getProjectOnline(projectId) {
    return get(`/api/v0/stat/project/${projectId}/online`, null, { silent: true })
  }
}
