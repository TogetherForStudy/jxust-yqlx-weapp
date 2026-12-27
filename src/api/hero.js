import { get } from '../utils/request'

export const heroAPI = {
  getHeroes(options = {}) {
    return get('/api/v0/heroes/', undefined, { ...options, publicRequest: true })
  },
}
