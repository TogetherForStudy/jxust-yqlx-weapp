import assert from 'node:assert/strict'
import { after, beforeEach, test } from 'node:test'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { createServer } from 'vite'
import { compileScript, parse } from 'vue/compiler-sfc'
import { createRenderer, nextTick, ref } from 'vue'
import { createPinia, setActivePinia } from 'pinia'

const fixtures = resolve('tests/telemetry-fixtures.mjs')
const server = await createServer({
  configFile: false,
  resolve: { alias: { '@tarojs/taro': fixtures } },
  ssr: { noExternal: ['@tarojs/taro'] },
  envFile: false,
  server: { middlewareMode: true, hmr: false },
  optimizeDeps: { disabled: true },
  plugins: [{
    name: 'telemetry-fixtures',
    enforce: 'pre',
    resolveId(id, importer) {
      if (!importer?.includes('/src/')) return
      if (/(^|\/)api\/(index\.js|config|notification)$/.test(id)) return fixtures
      if (/(^|\/)(api(\/index|\/home)?|auth|notifications|study-tasks|countdown|courseTableCache|homeCache|utils(\/index)?|AppModal\.vue|AnswerSheetModal\.vue|ScoreHistoryModal\.vue|app\.css)$/.test(id)) return fixtures
    },
    load(id) {
      if (id.endsWith('.vue')) {
        const { descriptor } = parse(readFileSync(id, 'utf8'))
        return compileScript(descriptor, { id }).content
      }
    },
  }],
})
const load = path => server.ssrLoadModule(path)
globalThis.API_BASE_URL = 'https://test.invalid'
after(() => server.close())
let api, taro, mock, storage, calls, config, onHide, onShow
const events = () => calls.filter(c => c.method === 'POST').flatMap(c => c.data.events)
const response = value => ({ statusCode: 200, data: { StatusCode: 0, Result: { value: JSON.stringify(value) } } })
const track = () => api.trackEvent('schedule_action', { action: 'week_switch' })

beforeEach(async () => {
  server.moduleGraph.invalidateAll()
  setActivePinia(createPinia())
  mock = await load('/tests/telemetry-fixtures.mjs')
  taro = mock.default
  storage = new Map()
  calls = []
  config = response({ enabled: true, sample_rate: 1 })
  Object.assign(taro, {
    getAppBaseInfo: () => ({ theme: 'light' }),
    getCurrentInstance: () => ({}),
    setNavigationBarTitle: async () => {},
    navigateTo() {},
    useDidShow() {},
    useDidHide() {},
    useShareAppMessage() {},
    useShareTimeline() {},
    removeStorageSync: key => storage.delete(key),
    getStorageSync: key => storage.get(key),
    setStorageSync: (key, value) => storage.set(key, value),
    onAppHide: fn => { onHide = fn },
    onAppShow: fn => { onShow = fn },
    request: async options => {
      calls.push(options)
      return options.method === 'GET' ? config : {}
    },
  })
  api = await load('/src/utils/telemetry.js')
})

// 挂载 setup 即可触发真实的侦听器和销毁钩子，无需浏览器或微信开发者工具。
function mount(setup, t) {
  let state
  const renderer = createRenderer({ createComment: () => ({}), insert() {}, remove() {} })
  const app = renderer.createApp({
    setup() {
      state = setup()
      return () => null
    },
  })
  app.mount({})
  const close = () => app.unmount()
  t?.after(close)
  return { state, close }
}

for (const theme of ['light', 'dark']) {
  test('冷启动仅发送一次实际主题 ' + theme, async () => {
    taro.getAppBaseInfo = () => ({ theme })
    const app = (await load('/src/app.js')).default
    app._component.onLaunch()
    await onShow()
    await onHide()
    assert.deepEqual(events(), [{ event: 'theme_state', props: { theme } }])
    assert.deepEqual(calls.at(-1).header, { 'Content-Type': 'application/json' })
  })
}

for (const policy of [{ enabled: false }, { sample_rate: 0 }]) {
  test('配置返回前满批和切后台均不能绕过 ' + JSON.stringify(policy), async () => {
    let finish
    config = new Promise(resolve => { finish = resolve })
    api.initTelemetry('light')
    for (let i = 0; i < 12; i++) track()
    const hidden = onHide()
    assert.equal(calls.length, 1)
    finish(response(policy))
    await hidden
    track()
    await onHide()
    assert.deepEqual(events(), [])
  })
}

test('配置过期后前台重载，网络失败保留关闭决策', async t => {
  let now = Date.now()
  const original = Date.now
  Date.now = () => now
  t.after(() => { Date.now = original })
  api.initTelemetry('dark')
  await onShow()
  now += 3600001
  config = response({ enabled: false })
  await onShow()
  now += 3600001
  taro.request = async () => { throw new Error('offline') }
  await onShow()
  track()
  await onHide()
  assert.equal(calls.length, 2)
  assert.equal(storage.get('telemetryRemoteConfigCache').config.enabled, false)
  assert.deepEqual(events(), [])
})

test('未配置时默认开启，批量发送失败静默处理', async () => {
  config = { statusCode: 404, data: { StatusCode: 13002 } }
  api.initTelemetry()
  await onShow()
  taro.request = async options => {
    calls.push(options)
    throw new Error('offline')
  }
  for (let i = 0; i < 10; i++) track()
  await onHide()
  assert.equal(events().length, 10)
})

test('损坏的配置无法恢复为全量上报', async () => {
  config = response(null)
  api.initTelemetry('dark')
  await onHide()
  assert.deepEqual(events(), [])
})

test('关闭偏好读写失败时停止上报并清空积压事件', async () => {
  api.initTelemetry('dark')
  taro.setStorageSync = () => { throw new Error('full') }
  assert.equal(api.setTelemetryEnabledByUser(false), false)
  assert.equal(api.isTelemetryEnabledByUser(), false)
  track()
  await onHide()
  assert.equal(api.setTelemetryEnabledByUser(true), false)
  assert.equal(api.isTelemetryEnabledByUser(), false)
  assert.deepEqual(events(), [])
})

test('读取偏好异常时默认关闭', async () => {
  taro.getStorageSync = () => { throw new Error('unavailable') }
  api.initTelemetry('dark')
  track()
  await onHide()
  assert.deepEqual(calls, [])
})

test('已关闭用户冷启动及回前台不拉取配置，重新开启后只发送新事件', async () => {
  storage.set('telemetryUserOptOut', true)
  api.initTelemetry('dark')
  await onShow()
  track()
  assert.deepEqual(calls, [])
  assert.ok(api.setTelemetryEnabledByUser(true))
  track()
  await onHide()
  assert.equal(events().length, 1)
  assert.equal(events()[0].event, 'schedule_action')
})

test('路由仅发送固定模板', () => {
  assert.equal(api.sanitizeApiRoute('/api/v0/config/sample-name-001'), '/api/v0/config/:key')
  assert.equal(api.sanitizeApiRoute('/api/v0/user/some-name'), 'other')
  assert.equal(api.sanitizeApiRoute('https://example.invalid/api/v0/questions/71?q=text'), '/api/v0/questions/:id')
  assert.equal(api.sanitizeApiRoute('/api/v0/materials/' + 'a'.repeat(32) + '/download'), '/api/v0/materials/:hash/download')
  assert.equal(api.sanitizeApiRoute('/api/v0/materials/search?keywords=sample'), '/api/v0/materials/search')
})

test('仅 MCP 撤销路由将 UUID 归入 :id，忽略查询参数和片段', () => {
  const uuid = '33b5a5ea-7232-426d-a218-11968b9a0651'
  const path = '/api/v0/mcp/tokens/'
  assert.equal(api.sanitizeApiRoute(path + uuid + '?x=1#detail'), path + ':id')
  assert.equal(api.sanitizeApiRoute(path + ':id'), path + ':id')
  assert.equal(api.sanitizeApiRoute(path + 'invalid-id'), 'other')
  assert.equal(api.sanitizeApiRoute(path + uuid + '/extra'), 'other')
  assert.equal(api.sanitizeApiRoute('/api/v0/questions/' + uuid), 'other')
})

test('地图和通知图片渲染失败仅记录来源、阶段、页面，保留地图重试状态', async t => {
  mock.auth.isLoggedIn = false
  const map = (await load('/src/pages/map/index.vue')).default
  const detail = (await load('/src/pages/notifications/detail/index.vue')).default
  const { state: campusMap } = mount(() => map.setup({}, { expose() {} }), t)
  const { state: article } = mount(() => detail.setup({}, { expose() {} }), t)
  const campus = campusMap.currentCampus.value
  campus.uri = 'campus/private.png'
  campus.loading = true
  campusMap.onImageError(campus)
  assert.equal(campus.loading, false)
  assert.equal(campus.error, '地图显示失败，请重试')
  const src = 'https://example.invalid/photo.jpg?signature=private'
  article.onImageError({ rawHref: '/images/photo.jpg', src })
  article.onImageError({ rawHref: src, src })
  await api.flushTelemetry()
  assert.deepEqual(events(), [
    { event: 'image_load_error', props: { source: 'upyun', stage: 'render', page: 'map' } },
    { event: 'image_load_error', props: { source: 'local_signed', stage: 'render', page: 'notifications' } },
    { event: 'image_load_error', props: { source: 'unknown', stage: 'render', page: 'notifications' } },
  ])
})

test('切周仅统计实际发生的用户操作，自动定位、边界和重复选择均跳过', async t => {
  taro.eventCenter = { on() {}, off() {} }
  taro.useUnload = () => {}
  const component = (await load('/src/pages/schedule/index.vue')).default
  const table = (await load('/src/pages/schedule/components/ScheduleTable.vue')).default
  const { state: page } = mount(() => component.setup({}, { expose() {} }), t)
  const { state: grid } = mount(() => table.setup({}, { expose() {}, emit() {} }), t)
  const schedule = page.scheduleStore
  t.mock.method(schedule, 'calculateWeekNumber', () => 2)
  schedule.semesterConfig = { semesters: [{ id: 'test', startDate: '2026-09-01', weeks: 3 }] }
  schedule.updateSemesterInfo('test', true)
  assert.equal(schedule.currentWeek, 2)
  page.handleWeekSelect(2)
  grid.goToCurrentWeek()
  await api.flushTelemetry()
  assert.deepEqual(events(), [])

  const swipe = delta => {
    grid.handleTouchStart({ touches: [{ clientX: 100, clientY: 10 }] })
    const touches = [{ clientX: 100 + delta, clientY: 10 }]
    grid.handleTouchMove({ touches })
    grid.handleTouchEnd({ changedTouches: touches })
  }
  page.previousWeek()
  page.previousWeek()
  assert.equal(schedule.currentWeek, 1)
  page.nextWeek()
  page.handleWeekSelect(3)
  swipe(-80)
  assert.equal(schedule.currentWeek, 3)
  swipe(80)
  assert.equal(schedule.currentWeek, 2)
  swipe(-80)
  assert.equal(schedule.currentWeek, 3)
  grid.goToCurrentWeek()
  assert.equal(schedule.currentWeek, 2)
  await api.flushTelemetry()
  assert.deepEqual(events(), Array(6).fill({ event: 'schedule_action', props: { action: 'week_switch' } }))
})

test('查班搜索跨页、返回首页和重复点击只记一次转化', async t => {
  mock.courseTableAPI.getBindCount = async () => ({ bind_count: 0 })
  mock.courseTableAPI.searchClass = async () => ({ list: [{}], total: 30 })
  const component = (await load('/src/pages/schedule/schedule-bind/index.vue')).default
  const { state: page } = mount(() => component.setup({}, { expose() {} }), t)
  await page.fetchBindCount()
  await page.runSearch('sample')
  page.selectClass({})
  await page.runSearch('sample', 2)
  page.selectClass({})
  await page.runSearch('sample', 1)
  page.selectClass({})
  await page.runSearch('another')
  page.selectClass({})
  await api.flushTelemetry()
  assert.deepEqual(events().map(e => e.props.action), ['query', 'click', 'query', 'click'])
})

test('绑定前检查次数，限制账号可联系客服，重置后重新显示选班', async t => {
  let show
  taro.useDidShow = fn => { show = fn }
  mock.courseTableAPI.getBindCount = async () => ({ bind_count: 2, unlimited: false })
  mock.courseTableAPI.recordBindLimitContact = t.mock.fn()
  mock.courseTableAPI.searchClass = t.mock.fn()
  const component = (await load('/src/pages/schedule/schedule-bind/index.vue')).default
  const { state: page } = mount(() => component.setup({}, { expose() {} }), t)
  assert.equal(page.canSelectClass.value, false)
  await show()
  assert.equal(page.limitReached.value, true)
  await page.runSearch('sample')
  page.selectClass({ class_id: 'new' })
  assert.equal(mock.courseTableAPI.searchClass.mock.callCount(), 0)
  assert.equal(page.selectedClass.value, null)
  await page.recordContact()
  assert.equal(mock.courseTableAPI.recordBindLimitContact.mock.callCount(), 1)
  mock.courseTableAPI.getBindCount = async () => ({ bind_count: 1 })
  await show()
  assert.equal(page.canSelectClass.value, true)
  page.selectClass({ class_id: 'new' })
  mock.courseTableAPI.updateClass = async () => { throw { businessStatusCode: 22005 } }
  await page.confirmBind()
  assert.equal(page.limitReached.value, true)
  assert.equal(page.selectedClass.value, null)
  mock.courseTableAPI.getBindCount = async () => ({ bind_count: 3, unlimited: true })
  await show()
  assert.equal(page.canSelectClass.value, true)
  assert.equal(page.showBindCount.value, false)
})

test('绑定次数查询失败可重试，迟到的旧结果不会覆盖重置后的状态', async t => {
  t.mock.method(console, 'error', () => {})
  const component = (await load('/src/pages/schedule/schedule-bind/index.vue')).default
  const { state: page } = mount(() => component.setup({}, { expose() {} }), t)
  mock.courseTableAPI.getBindCount = async () => { throw new Error('offline') }
  await page.fetchBindCount()
  assert.equal(page.bindCountFailed.value, true)
  assert.equal(page.canSelectClass.value, false)
  const stale = Promise.withResolvers()
  mock.courseTableAPI.getBindCount = () => stale.promise
  const first = page.fetchBindCount()
  mock.courseTableAPI.getBindCount = async () => ({ bind_count: 0 })
  await page.fetchBindCount()
  stale.resolve({ bind_count: 2 })
  await first
  assert.equal(page.canSelectClass.value, true)
  assert.equal(page.bindCountFailed.value, false)
})

test('一轮查询和点击共用采样，零结果不计点击', async () => {
  config = response({ enabled: true, sample_rate: 0.5 })
  const tracker = api.createSearchTracker('material')
  const original = Math.random
  try {
    Math.random = () => 0.1
    tracker.query(4)
    Math.random = () => 0.8
    tracker.click()
    tracker.click()
    tracker.query(5)
    Math.random = () => 0.1
    tracker.click()
    tracker.query(0)
    tracker.click()
  } finally {
    Math.random = original
  }
  await api.flushTelemetry()
  assert.deepEqual(events().map(e => e.props.action), ['query', 'click', 'query'])
})

test('每日一词同一次曝光多次打开仅转化一次', async t => {
  const day = Math.floor((Date.now() + 8 * 3600000) / 86400000)
  storage.set('dailyWord:v1:7', { day, history: [], card: { entry: { word: 'sample' } }, prompting: true })
  taro.useDidShow = fn => { onShow = fn }
  taro.useDidHide = fn => { onHide = fn }
  taro.getCurrentInstance = () => ({})
  const { useDailyWord } = await load('/src/composables/useDailyWord.js')
  const { state: word } = mount(() => useDailyWord(ref(false)), t)
  onShow()
  await nextTick()
  word.markViewed()
  word.markViewed()
  await api.flushTelemetry()
  assert.deepEqual(events().map(e => e.props.action), ['impression', 'review_prompt_open'])
})

test('刷题恢复按题目增量累计，学习模式用已看快照', async () => {
  const { reviewSegment } = await load('/src/pages/final-review/reviewTelemetry.js')
  const ids = Array.from({ length: 10 }, (_, index) => index + 1)
  const answers = {}
  for (const id of ids.slice(0, 5)) answers[id] = { hasSubmitted: true, resultStatus: 'correct' }
  const first = reviewSegment(ids, answers, 'practice', 50, false)
  assert.equal(first.props.answered, 5)
  assert.equal(first.props.correct, 5)
  const saved = JSON.parse(JSON.stringify(first.checkpoint))
  assert.equal(reviewSegment(ids, answers, 'practice', 60, false, saved), null)
  saved.day = Math.floor((Date.now() + 8 * 3600000) / 86400000) - 1
  for (const id of ids.slice(5)) answers[id] = { hasSubmitted: true, resultStatus: 'incorrect' }
  const next = reviewSegment(ids, answers, 'practice', 100, true, saved)
  assert.deepEqual(next.props, { mode: 'practice', continued: true, days_ago: 1, answered: 5, correct: 0, duration_sec: 50, completed: true })
  assert.equal(reviewSegment(ids, answers, 'practice', 100, false, next.checkpoint), null)
  const study = reviewSegment(ids, { 1: { viewed: true }, 2: { viewed: true } }, 'study', 6, true)
  assert.equal(study.props.answered, 2)
  assert.equal(reviewSegment(ids, answers, 'practice', 100, true, { disabled: true }), null)
})

test('微信拒绝下载域名时回退到签名 URL，遥测不携带链接和原始错误', async () => {
  const { getSignedImageUrl } = await load('/src/utils/image.js')
  const url = 'https://test.invalid/images/demo.png?_ims=private'
  mock.imageSignAPI.sign = async () => ({ signed_url: url, expire_at: Date.now() / 1000 + 600 })
  taro.downloadFile = async () => { throw { errMsg: 'downloadFile:fail url not in domain list ' + url } }
  assert.equal(await getSignedImageUrl('/images/demo.png'), url)
  await api.flushTelemetry()
  assert.deepEqual(events(), [{
    event: 'image_load_error',
    props: { source: 'local_signed', stage: 'download', page: 'other', reason: 'domain' },
  }])
})

test('课表缓存满 24 小时后首次访问才校验，首页和课表页共用一次请求', async t => {
  const { useScheduleStore } = await load('/src/stores/schedule.js')
  const schedule = useScheduleStore()
  const checkedAt = Date.now()
  let now = checkedAt + 24 * 60 * 60 * 1000 - 1
  t.mock.method(Date, 'now', () => now)
  schedule.semester = 'test'
  schedule.semesterConfig = { current: 'test' }
  storage.set('semester_config_time', now)
  mock.courseTableCache.readCourseTable = () => ({ data: {}, timestamp: 1, personal: false, checkedAt })
  mock.courseTableCache.markChecked = () => {}
  const requests = []
  mock.courseTableAPI.getCourseTable = async params => {
    requests.push(params)
    return { class_id: 'sample', has_changes: false, last_modified: 1, has_personal_schedule: false }
  }
  await schedule.initialize()
  await schedule.initialize()
  assert.equal(requests.length, 0)
  now++
  await Promise.all([schedule.initialize(), schedule.initialize()])
  await schedule.initialize()
  assert.deepEqual(requests, [{ semester: 'test', last_modified: 1 }])
  await api.flushTelemetry()
  assert.deepEqual(events().map(e => e.props.action), ['disk_hit', 'memory_hit', 'version_hit', 'memory_hit'])
})

test('课表的五种加载路径各记录一次', async () => {
  const { useScheduleStore } = await load('/src/stores/schedule.js')
  const schedule = useScheduleStore()
  schedule.semester = 'test'
  schedule.lastCheckedAt = Date.now()
  await schedule.initialize()
  const cache = { data: {}, timestamp: 1, personal: false, checkedAt: schedule.lastCheckedAt }
  mock.courseTableCache.readCourseTable = () => cache
  mock.courseTableCache.markChecked = () => {}
  mock.courseTableCache.saveCourseTable = () => {}
  const request = () => schedule.requestCourseTable('test', false, () => true)
  await request()
  mock.courseTableAPI.getCourseTable = async () => ({ class_id: 'sample', has_changes: false, last_modified: 1, has_personal_schedule: false })
  await request()
  mock.courseTableAPI.getCourseTable = async () => { throw new Error('offline') }
  assert.equal((await request()).from_cache, true)
  mock.courseTableAPI.getCourseTable = async () => ({ has_changes: true, last_modified: 2, course_data: {} })
  await request()
  await api.flushTelemetry()
  assert.deepEqual(events().map(e => e.props.action), ['memory_hit', 'disk_hit', 'version_hit', 'offline_fallback', 'network_sync'])
})


test('资料搜索刷新和加载更多保持同一轮转化', async t => {
  mock.auth.isLoggedIn = false
  mock.materialAPI.searchMaterials = async () => ({ materials: [], total: 60 })
  const component = (await load('/src/pages/materials/index.vue')).default
  const { state: page } = mount(() => component.setup({}, { expose() {} }), t)
  await page.quickSearch('sample')
  await new Promise(resolve => setImmediate(resolve))
  page.enterMaterial({})
  await page.loadMore()
  page.enterMaterial({})
  await page.onPullRefresh()
  page.enterMaterial({})
  await api.flushTelemetry()
  assert.deepEqual(events().map(e => e.props.action), ['query', 'click'])
})

test('挂科率加载第二页后不重复计点击', async t => {
  mock.auth.isLoggedIn = false
  mock.failRateAPI.search = async () => ({ list: [{}], total: 40 })
  const component = (await load('/src/pages/failrate/index.vue')).default
  const { state: page } = mount(() => component.setup({}, { expose() {} }), t)
  page.quickSearch('sample')
  await new Promise(resolve => setImmediate(resolve))
  page.openCourseAction({})
  await page.searchFailRate('sample', 2)
  page.openCourseAction({})
  await api.flushTelemetry()
  assert.deepEqual(events().map(e => e.props.action), ['query', 'click'])
})

test('学习页离开后恢复并完成，进度基线只保留在本机', async () => {
  mock.auth.requireAuth = () => true
  mock.questionsAPI.getQuestionIds = async () => [1, 2]
  mock.questionsAPI.getQuestionDetail = async id => ({ id, type: 3 })
  const component = (await load('/src/pages/final-review/session/index.vue')).default
  const open = async action => {
    taro.useRouter = () => ({ params: { id: '42', mode: 'study', action, resumeType: 'study' } })
    const { state: page, close } = mount(() => component.setup({}, { expose() {} }))
    await new Promise(resolve => setImmediate(resolve))
    return { page, close }
  }
  const first = await open('start')
  first.close()
  assert.deepEqual(storage.get('finalReviewProgress:42:study').telemetryCheckpoint.counted, [1])
  const resumed = await open('resume')
  await resumed.page.loadQuestionDetail(1)
  resumed.page.finishCurrentSession()
  resumed.close()
  await api.flushTelemetry()
  assert.deepEqual(events().map(({ props }) => [props.answered, props.continued, props.completed]), [
    [1, false, false], [1, true, true],
  ])
  for (const { props } of events()) {
    assert.equal(props.counted, undefined)
    assert.equal(props.sample, undefined)
    assert.equal(props.attemptId, undefined)
  }
})
