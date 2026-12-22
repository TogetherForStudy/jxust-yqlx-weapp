import { get, post, put } from '../utils/request'

export const mealAPI = {
  current() {
    return get('/api/v0/meals/current', null, { silent: true })
  },

  draw(campus) {
    return post('/api/v0/meals/draw', { campus }, { silent: true })
  },

  history(page, size) {
    return get('/api/v0/meals/history', { page, size }, { silent: true })
  },

  rate(id, rating) {
    return put(`/api/v0/meals/history/${id}/rating`, { rating })
  }
}
