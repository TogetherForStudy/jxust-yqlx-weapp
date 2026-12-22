import { get, post, del, generateUUID } from '../utils/request'

export const mcpAPI = {
  // 签发 MCP Token
  async createToken(data = {}) {
    // 每次确认轮转都是独立操作，重试同一次请求时沿用该键。
    return post('/api/v0/mcp/tokens', data, {
      header: { 'X-Idempotency-Key': await generateUUID() }
    })
  },

  // 获取 MCP Token 列表
  getTokens() {
    return get('/api/v0/mcp/tokens')
  },

  // 撤销指定 MCP Token
  revokeToken(id) {
    return del(`/api/v0/mcp/tokens/${id}`)
  }
}
