import { after, beforeEach, test } from 'node:test'
import assert from 'node:assert/strict'
import { createServer as createHttpServer } from 'node:http'
import { createServer } from 'vite'
import { createPinia, setActivePinia } from 'pinia'

const server = await createServer({
  configFile: false,
  envFile: false,
  server: { middlewareMode: true, hmr: { server: createHttpServer() } },
  ssr: { noExternal: ['@tarojs/taro'] },
  optimizeDeps: { noDiscovery: true },
  plugins: [{
    name: 'auth-runtime',
    enforce: 'pre',
    resolveId(id) {
      if (id === '@tarojs/taro') return '\0wx'
    },
    load(id) {
      if (id === '\0wx') return 'export default globalThis.wx'
    }
  }]
})
after(() => server.close())
globalThis.API_BASE_URL = 'https://api.example.test'
const key = 'auth.credentials.v1'
const user = { id: 7 }
const pair = { userId: 7, token: 'access-old', refreshToken: 'refresh-old', accessTokenExpiresAt: 4102444800 }
const renewed = { token: 'access-new', refresh_token: 'refresh-new', user_info: user, access_token_expires_at: 4102444800 }
const success = Result => ({ statusCode: 200, data: { StatusCode: 0, Result } })
let store, get, calls, plain, encrypted

beforeEach(async t => {
  t.mock.method(console, 'error', () => {})
  t.mock.method(console, 'warn', () => {})
  server.moduleGraph.invalidateAll()
  setActivePinia(createPinia())
  plain = new Map([['userInfo', user]])
  encrypted = new Map([[key, pair]])
  calls = []
  globalThis.wx = {
    getAppBaseInfo: () => ({ SDKVersion: '3.7.1' }),
    getStorageSync: k => plain.get(k),
    setStorageSync: (k, data) => plain.set(k, data),
    removeStorageSync(k) { plain.delete(k); encrypted.delete(k) },
    async setStorage({ key, data, encrypt }) {
      assert.equal(encrypt, true)
      encrypted.set(key, data)
    },
    async getStorage({ key, encrypt }) {
      assert.equal(encrypt, true)
      return { data: encrypted.get(key) }
    },
    getUserCryptoManager: () => ({ getRandomValues: ({ success }) => success({ randomValues: new ArrayBuffer(16) }) }),
    showToast() {},
    navigateTo() {},
    login: async () => ({ code: 'login-code' }),
    request: async options => {
      calls.push(options)
      return success(options.url.includes('/auth/') ? renewed : 'ok')
    }
  }
  // 请求模块的定时清理无需阻塞测试进程。
  const interval = globalThis.setInterval
  t.mock.method(globalThis, 'setInterval', (...args) => interval(...args).unref())
  const { useAuthStore } = await server.ssrLoadModule('/src/stores/auth.js')
  store = useAuthStore()
  get = (await server.ssrLoadModule('/src/utils/request.js')).get
})

test('旧版明文迁移到一条加密记录，普通请求等待解密后使用原访问凭据', async () => {
  encrypted.clear()
  for (const field of ['token', 'refreshToken', 'accessTokenExpiresAt']) plain.set(field, pair[field])
  const init = store.initAuth()
  assert.equal(store.isLoggedIn, true)
  assert.equal(await get('/profile'), 'ok')
  await init
  assert.deepEqual(encrypted.get(key), pair)
  assert.deepEqual([...plain.keys()], ['userInfo'])
  assert.equal('refreshToken' in store.$state, false)
  assert.equal('token' in store.$state, false)
  assert.equal(calls.length, 1)
  assert.equal(calls[0].header.Authorization, 'Bearer access-old')
})

test('冷启动并发请求共用一次续签，敏感请求跳过鉴权头和幂等缓存', async () => {
  encrypted.set(key, { ...pair, accessTokenExpiresAt: 1 })
  store.initAuth()
  await Promise.all([get('/a'), get('/b')])
  assert.equal(calls.length, 3)
  assert.deepEqual(calls[0].data, { refresh_token: pair.refreshToken })
  assert.equal(calls[0].header.Authorization, undefined)
  assert.equal(calls[0].header['X-Idempotency-Key'], undefined)
  for (const call of calls.slice(1)) assert.equal(call.header.Authorization, 'Bearer access-new')
  assert.equal(encrypted.get(key).refreshToken, 'refresh-new')
  await assert.rejects(get('https://api.example.test.other.test/path'))
  assert.equal(calls.length, 3)
})

test('基础库过旧或加密失败时只保留内存登录态，退出后清空', async () => {
  for (const sdk of ['2.21.2', '2.21.3']) {
    wx.getAppBaseInfo = () => ({ SDKVersion: sdk })
    if (sdk === '2.21.3') wx.setStorage = async () => { throw new Error('quota') }
    await store.wechatLogin()
    assert.equal(store.canRefresh(), true)
    assert.equal(calls.at(-1).header.Authorization, undefined)
    assert.equal(calls.at(-1).header['X-Idempotency-Key'], undefined)
    assert.deepEqual([...plain.keys()], ['userInfo'])
    assert.equal(encrypted.size, 0)
    await store.logout({ remote: false })
    assert.equal(store.canRefresh(), false)
    assert.equal(plain.size, 0)
  }
})

test('迟到的加密写入不能恢复已退出账号', async () => {
  await store.initAuth()
  const started = Promise.withResolvers()
  const finish = Promise.withResolvers()
  const save = wx.setStorage
  wx.setStorage = async options => {
    started.resolve()
    await finish.promise
    await save(options)
  }
  const pending = store.refreshAccessToken({ force: true })
  await started.promise
  await store.logout({ remote: false })
  finish.resolve()
  await assert.rejects(pending)
  assert.equal(encrypted.size, 0)
  assert.equal(store.isLoggedIn, false)
  assert.equal(store.canRefresh(), false)
})

test('续签 503 保留凭据，401 只尝试一次并清理本地状态', async () => {
  encrypted.set(key, { ...pair, accessTokenExpiresAt: 1 })
  await store.initAuth()
  for (const statusCode of [503, 401]) {
    wx.request = async options => {
      calls.push(options)
      return { statusCode, data: { StatusCode: 11014 } }
    }
    await assert.rejects(get('/profile', {}, { silent: true }), { httpStatusCode: statusCode })
    assert.equal(calls.length, 1)
    assert.equal(encrypted.has(key), statusCode === 503)
    calls.length = 0
  }
})

test('在线人数、学习和练习静默失败，进度补报复用幂等键且最多两次', async t => {
  await store.initAuth()
  const { statAPI } = await server.ssrLoadModule('/src/api/system.js')
  const { questionsAPI } = await server.ssrLoadModule('/src/api/questions.js')
  const delays = []
  t.mock.method(globalThis, 'setTimeout', (fn, ms) => {
    delays.push(ms)
    queueMicrotask(fn)
  })
  let nonce = 0
  wx.getUserCryptoManager = () => ({
    getRandomValues: ({ success }) => success({ randomValues: new Uint8Array(16).fill(++nonce).buffer })
  })
  wx.showModal = t.mock.fn()
  wx.request = async options => {
    calls.push(options)
    if (calls.length === 4) return { statusCode: 503 }
    if (calls.length === 5) return success('ok')
    throw { errMsg: 'request:fail timeout' }
  }
  await assert.rejects(statAPI.getSystemOnline(), { isNetworkError: true })
  await assert.rejects(statAPI.getProjectOnline(3), { isNetworkError: true })
  assert.equal(calls.length, 2)
  const data = { question_id: 4, project_id: 3 }
  assert.equal(await questionsAPI.recordStudy(data), 'ok')
  await assert.rejects(questionsAPI.recordPractice(data), { isNetworkError: true })
  assert.deepEqual(delays, [1000, 3000, 1000, 3000])
  const keys = calls.slice(2).map(c => c.header['X-Idempotency-Key'])
  assert.ok(keys[0] && keys[3] && keys[0] !== keys[3])
  assert.deepEqual(keys, [keys[0], keys[0], keys[0], keys[3], keys[3], keys[3]])
  assert.equal(wx.showModal.mock.callCount(), 0)
})

test('进度遇到业务错误或退避期间退出账号时停止补报', async t => {
  await store.initAuth()
  const { questionsAPI } = await server.ssrLoadModule('/src/api/questions.js')
  wx.request = async options => {
    calls.push(options)
    if (calls.length === 1) return { statusCode: 404, data: { StatusCode: 23001 } }
    throw { errMsg: 'request:fail' }
  }
  await assert.rejects(questionsAPI.recordPractice({ question_id: 1 }), { httpStatusCode: 404 })
  assert.equal(calls.length, 1)
  t.mock.method(globalThis, 'setTimeout', fn => {
    store.logout({ remote: false }).then(fn)
  })
  await assert.rejects(questionsAPI.recordStudy({ question_id: 2 }), /登录状态已变化/)
  assert.equal(calls.length, 2)
})

test('绑定上限交给页面处理，其他手动绑定错误仍提示，带业务码的 503 计入服务异常', async t => {
  await store.initAuth()
  const { courseTableAPI } = await server.ssrLoadModule('/src/api/courseTable.js')
  const { flushTelemetry } = await server.ssrLoadModule('/src/utils/telemetry.js')
  plain.set('telemetryRemoteConfigCache', { fetchedAt: Date.now(), config: { enabled: true, sample_rate: 1 } })
  wx.showModal = t.mock.fn()
  wx.request = async () => ({ statusCode: 409, data: { StatusCode: 22005 } })
  await assert.rejects(courseTableAPI.updateClass({ class_id: 'new' }), { businessStatusCode: 22005 })
  assert.equal(wx.showModal.mock.callCount(), 0)
  wx.request = async () => ({ statusCode: 404, data: { StatusCode: 22003 } })
  await assert.rejects(courseTableAPI.updateClass({ class_id: 'new' }), { businessStatusCode: 22003 })
  assert.equal(wx.showModal.mock.callCount(), 1)
  wx.request = async () => ({ statusCode: 503, data: { StatusCode: 10009 } })
  await assert.rejects(courseTableAPI.updateClass({ class_id: 'new' }), { httpStatusCode: 503 })
  const events = []
  wx.request = async ({ data }) => events.push(...data.events)
  await flushTelemetry()
  assert.deepEqual(events.map(e => e.props.error_type), ['biz', 'http_5xx'])
})

test('网络异常向页面和日志暴露的信息中没有请求头或续签密钥', async () => {
  await store.initAuth()
  wx.request = async options => { throw { errMsg: 'request:fail', options } }
  await assert.rejects(store.refreshAccessToken({ force: true }), err => {
    assert.equal(err.options, undefined)
    assert.equal(err.message, 'request:fail')
    return true
  })
  assert.equal(JSON.stringify(console.error.mock.calls).includes(pair.refreshToken), false)
})

test('密文和本地账号不匹配时清理凭据，阻止待发送的业务请求', async () => {
  encrypted.set(key, { ...pair, userId: 8 })
  store.initAuth()
  await assert.rejects(get('/profile'))
  assert.equal(calls.length, 0)
  assert.equal(store.isLoggedIn, false)
  assert.equal(encrypted.size, 0)
})

test('冷启动公开查询无需等待解密，凭据失效后仍接收响应，受保护请求被拦截', async () => {
  const { heroAPI, configAPI, reviewAPI, systemAPI, userAPI } = await server.ssrLoadModule('/src/api/index.js')
  const restore = Promise.withResolvers()
  const response = Promise.withResolvers()
  wx.getStorage = () => restore.promise
  wx.request = options => {
    calls.push(options)
    return response.promise
  }
  const init = store.initAuth()
  const profile = assert.rejects(userAPI.getProfile(), /登录状态已变化/)
  const queries = Promise.all([
    heroAPI.getHeroes(),
    configAPI.getConfig('semesters'),
    reviewAPI.getTeacherReviews({ teacher_name: 'sample' }),
    systemAPI.healthCheck()
  ])
  await new Promise(resolve => setImmediate(resolve))
  assert.equal(calls.length, 4)
  restore.resolve({ data: null })
  await init
  await profile
  assert.equal(store.isLoggedIn, false)
  response.resolve(success('ok'))
  assert.deepEqual(await queries, ['ok', 'ok', 'ok', 'ok'])
  assert.equal(calls.length, 4)
  for (const call of calls) {
    assert.equal(call.header.Authorization, undefined)
    assert.equal(call.publicRequest, undefined)
  }
})

test('公开请求准备请求头时切换会话，仍可匿名发出', async () => {
  const { configAPI } = await server.ssrLoadModule('/src/api/config.js')
  await store.initAuth()
  const random = Promise.withResolvers()
  wx.getUserCryptoManager = () => ({ getRandomValues: ({ success }) => random.resolve(success) })
  const header = { authorization: 'private', 'X-Test': 'ok' }
  const result = configAPI.getConfig('pageLinks', { authToken: pair.token, header })
  const complete = await random.promise
  await store.logout({ remote: false })
  complete({ randomValues: new ArrayBuffer(16) })
  assert.equal(await result, 'ok')
  assert.equal(calls[0].header.Authorization, undefined)
  assert.equal(calls[0].header.authorization, undefined)
  assert.equal(calls[0].header['X-Test'], 'ok')
  assert.equal(header.authorization, 'private')
})

test('公开请求遇到 401 不续签、不重放、不清除已登录账号', async () => {
  const { heroAPI } = await server.ssrLoadModule('/src/api/hero.js')
  encrypted.set(key, { ...pair, accessTokenExpiresAt: 1 })
  await store.initAuth()
  wx.request = async options => {
    calls.push(options)
    return { statusCode: 401, data: { StatusCode: 11007 } }
  }
  await assert.rejects(heroAPI.getHeroes({ silent: true }), { httpStatusCode: 401 })
  assert.equal(calls.length, 1)
  assert.ok(calls[0].url.endsWith('/heroes/'))
  assert.equal(calls[0].header.Authorization, undefined)
  assert.equal(store.isLoggedIn, true)
  assert.equal(store.canRefresh(), true)
})

test('旧账号迟到的 401 不能清除新账号，也不能使用新账号重放原请求', async () => {
  await store.initAuth()
  const started = Promise.withResolvers()
  const finish = Promise.withResolvers()
  const original = wx.request
  wx.request = async options => {
    if (!options.url.endsWith('/profile')) return original(options)
    started.resolve()
    await finish.promise
    return { statusCode: 401, data: { StatusCode: 11007 } }
  }
  const old = get('/profile')
  await started.promise
  await store.logout({ remote: false })
  await store.wechatLogin()
  finish.resolve()
  await assert.rejects(old)
  assert.equal(calls.length, 1)
  assert.equal(store.isLoggedIn, true)
  assert.equal(encrypted.get(key).token, renewed.token)
})
