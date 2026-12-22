import { get } from '../utils/request'

export const dictionaryAPI = {
  getRandomWord(options) {
    return get('/api/v0/dictionary/word', null, options)
  }
}
