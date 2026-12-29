import { get, post } from '../utils/request'

export const materialAPI = {
  getMaterials(params, options = {}) {
    return get('/api/v0/materials/', params, options)
  },

  getTopMaterials(params, options = {}) {
    return get('/api/v0/materials/top', params, options)
  },

  getHotWords(params, options = {}) {
    return get('/api/v0/materials/hot-words', params, options)
  },

  searchMaterials(params, options = {}) {
    return get('/api/v0/materials/search', params, options)
  },

  getMaterialDetail(md5, options = {}) {
    return get(`/api/v0/materials/${md5}`, undefined, options)
  },

  rateMaterial(md5, data, options = {}) {
    return post(`/api/v0/materials/${md5}/rating`, data, options)
  },

  downloadMaterial(md5, options = {}) {
    return post(`/api/v0/materials/${md5}/download`, undefined, options)
  },

  getCategories(params, options = {}) {
    return get('/api/v0/material-categories/', params, options)
  },
}
