import { post } from '../utils/request'

// 本地图 _ims 签发（与又拍云 /oss/token 分开）
export const imageSignAPI = {
  sign(uri, expireSeconds = 600) {
    return post('/api/v0/images/sign', {
      uri,
      expire_seconds: expireSeconds
    })
  }
}
