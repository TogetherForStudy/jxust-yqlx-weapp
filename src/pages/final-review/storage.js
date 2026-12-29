import Taro from '@tarojs/taro'

export const SETTINGS_KEY = 'finalReviewSettings'
export const GROUP_SIZE = 50
export const MOCK_COUNT_OPTIONS = [20, 30, 50]
export const MAX_SCORE_RECORDS = 30

export const DEFAULT_SETTINGS = {
  instantJudge: true,
  autoNextOnCorrect: true,
  tapCorrectToNext: true,
  autoRemoveWrong: true,
  studyMaskMode: false,
  subSingleMode: false,
  hideAnsweredMatching: false,
}

export const getProgressKeys = (projectId) => ({
  old: `finalReviewProgress:${projectId}`,
  study: `finalReviewProgress:${projectId}:study`,
  practice: `finalReviewProgress:${projectId}:practice`,
  wrongbook: `finalReviewProgress:${projectId}:wrongbook`,
  group: `finalReviewProgress:${projectId}:group`,
  mock: `finalReviewProgress:${projectId}:mock`,
})

export const getWrongBookKey = (projectId) => `finalReviewWrongBook:${projectId}`

export const getScoreHistoryKey = (projectId) => `finalReviewScores:${projectId}`

export const getProgressStorageKey = (projectId, type) => {
  const keys = getProgressKeys(projectId)
  if (type === 'study') return keys.study
  if (type === 'wrongbook') return keys.wrongbook
  if (type === 'practice') return keys.practice
  if (type === 'group') return keys.group
  if (type === 'mock') return keys.mock
  return keys.old
}

export const resolveProgressSlot = ({ useWrongBook, scopeType, mode }) => {
  if (useWrongBook) return 'wrongbook'
  if (scopeType === 'group') return 'group'
  if (scopeType === 'mock') return 'mock'
  return mode === 'study' ? 'study' : 'practice'
}

export const buildQuestionGroups = (totalCount, groupSize = GROUP_SIZE) => {
  const total = Number(totalCount || 0)
  if (total <= groupSize) return []
  const groups = []
  let index = 0
  for (let start = 0; start < total; start += groupSize) {
    const end = Math.min(start + groupSize, total)
    groups.push({
      index,
      start,
      end,
      count: end - start,
      label: `${start + 1}-${end}`,
      title: `第${index + 1}组 (${start + 1}-${end})`,
    })
    index += 1
  }
  return groups
}

export const loadReviewSettings = () => {
  const result = { ...DEFAULT_SETTINGS }
  try {
    const saved = Taro.getStorageSync(SETTINGS_KEY)
    if (saved && typeof saved === 'object') {
      if (typeof saved.instantJudge === 'boolean') result.instantJudge = saved.instantJudge
      if (typeof saved.autoNextOnCorrect === 'boolean') result.autoNextOnCorrect = saved.autoNextOnCorrect
      if (typeof saved.tapCorrectToNext === 'boolean') result.tapCorrectToNext = saved.tapCorrectToNext
      if (typeof saved.autoRemoveWrong === 'boolean') result.autoRemoveWrong = saved.autoRemoveWrong
      if (typeof saved.studyMaskMode === 'boolean') result.studyMaskMode = saved.studyMaskMode
      if (typeof saved.subSingleMode === 'boolean') result.subSingleMode = saved.subSingleMode
      if (typeof saved.hideAnsweredMatching === 'boolean') result.hideAnsweredMatching = saved.hideAnsweredMatching
    }
  } catch (error) {
    console.error('load settings failed', error)
  }
  return result
}

export const saveReviewSettings = (settings) => {
  try {
    Taro.setStorageSync(SETTINGS_KEY, {
      instantJudge: !!settings.instantJudge,
      autoNextOnCorrect: !!settings.autoNextOnCorrect,
      tapCorrectToNext: !!settings.tapCorrectToNext,
      autoRemoveWrong: !!settings.autoRemoveWrong,
      studyMaskMode: !!settings.studyMaskMode,
      subSingleMode: !!settings.subSingleMode,
      hideAnsweredMatching: !!settings.hideAnsweredMatching,
    })
  } catch (error) {
    console.error('save settings failed', error)
  }
}

export const loadWrongBookIds = (projectId) => {
  if (!projectId) return []
  try {
    const saved = Taro.getStorageSync(getWrongBookKey(projectId))
    return Array.isArray(saved) ? saved : []
  } catch (error) {
    console.error('load wrong book failed', error)
    return []
  }
}

export const saveWrongBookIds = (projectId, ids) => {
  if (!projectId) return
  try {
    Taro.setStorageSync(getWrongBookKey(projectId), Array.isArray(ids) ? ids : [])
  } catch (error) {
    console.error('save wrong book failed', error)
  }
}

export const loadProjectProgressList = (projectId) => {
  if (!projectId) return []
  const keys = getProgressKeys(projectId)
  const list = []
  const slotDefs = [
    { key: keys.study, type: 'study' },
    { key: keys.practice, type: 'practice' },
    { key: keys.wrongbook, type: 'wrongbook' },
    { key: keys.group, type: 'group' },
    { key: keys.mock, type: 'mock' },
  ]

  try {
    for (const def of slotDefs) {
      const saved = Taro.getStorageSync(def.key)
      if (saved && Number(saved.projectId) === Number(projectId) && saved.questionIds?.length) {
        list.push({ ...saved, type: def.type })
      }
    }

    const oldProgress = Taro.getStorageSync(keys.old)
    if (oldProgress && Number(oldProgress.projectId) === Number(projectId) && oldProgress.questionIds?.length && oldProgress.mode) {
      let oldType = 'practice'
      if (oldProgress.useWrongBook) {
        oldType = 'wrongbook'
      } else if (oldProgress.mode === 'study') {
        oldType = 'study'
      }
      list.push({
        ...oldProgress,
        type: oldType,
        isOldVersion: true,
      })
    }
  } catch (error) {
    console.error('load project progress list failed', error)
  }

  return list.sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0))
}

export const clearProjectProgress = (projectId, type = null) => {
  if (!projectId) return
  const keys = getProgressKeys(projectId)
  try {
    if (type && Object.prototype.hasOwnProperty.call(keys, type)) {
      Taro.removeStorageSync(keys[type])
    } else if (!type) {
      Object.values(keys).forEach((key) => Taro.removeStorageSync(key))
    }
  } catch (error) {
    console.error('clear progress failed', error)
  }
}

export const checkWrongBookChanged = (projectId, currentWrongBookIds) => {
  if (!projectId) return false
  try {
    const savedProgress = Taro.getStorageSync(getProgressKeys(projectId).wrongbook)
    if (!savedProgress || Number(savedProgress.projectId) !== Number(projectId)) {
      return false
    }
    const savedSorted = [...(savedProgress.questionIds || [])].sort((a, b) => a - b)
    const currentSorted = [...(currentWrongBookIds || [])].sort((a, b) => a - b)
    if (savedSorted.length !== currentSorted.length) return true
    for (let i = 0; i < savedSorted.length; i++) {
      if (savedSorted[i] !== currentSorted[i]) return true
    }
    return false
  } catch (error) {
    console.error('check wrong book update failed', error)
    return false
  }
}

export const getProgressTypeLabel = (type) => {
  switch (type) {
    case 'study':
      return '学习模式'
    case 'practice':
      return '考试模式'
    case 'wrongbook':
      return '错题本'
    case 'group':
      return '分组刷题'
    case 'mock':
      return '随机抽测'
    default:
      return '复习记录'
  }
}

export const getProgressShortLabel = (type) => {
  switch (type) {
    case 'study':
      return '学习'
    case 'practice':
      return '考试'
    case 'wrongbook':
      return '错题本'
    case 'group':
      return '分组'
    case 'mock':
      return '抽测'
    default:
      return '复习'
  }
}

// 快照以题目 ID 为键。只计本轮已提交的题，浏览记录和草稿不计入考试进度。
export const getProgressCount = (progress) => {
  const ids = progress.questionIds || []
  if (progress.mode === 'study') return Math.min((progress.currentIndex ?? 0) + 1, ids.length)
  return ids.filter(id => progress.answerSnapshot?.[id]?.s).length
}

export const firstUnansweredIndex = (progress) => {
  if (progress.mode !== 'practice') return -1
  return progress.questionIds.findIndex(id => !progress.answerSnapshot?.[id]?.s)
}

export const getProgressInfoText = (progress) => {
  if (!progress) return ''
  const orderText = progress.randomOrder ? '乱序' : '顺序'
  const total = progress.questionIds?.length || 0
  const current = Math.min((progress.currentIndex ?? 0) + 1, total)
  const modeShort = progress.mode === 'study' ? '学习' : progress.mode === 'practice' ? '考试' : ''

  if (progress.mode === 'practice') {
    const scope = progress.type === 'group' ? `${progress.scopeLabel || "分组"} · ` : ''
    return `${scope}已答 ${getProgressCount(progress)}/${total} · 上次在第 ${current} 题`
  }

  if (progress.type === 'group') {
    const label = progress.scopeLabel || `分组`
    return `${modeShort ? `${modeShort} · ` : ''}${label} · 第 ${current}/${total} 题`
  }

  if (progress.type === 'mock') {
    return `${modeShort ? `${modeShort} · ` : ''}随机 ${total} 题 · 第 ${current}/${total} 题`
  }

  if (progress.type === 'wrongbook') {
    return modeShort
      ? `${orderText} · ${modeShort}模式 · 第 ${current}/${total} 题`
      : `${orderText} · 第 ${current}/${total} 题`
  }

  const sourceText = progress.useWrongBook ? '错题本' : '全部题'
  return `${orderText} · ${sourceText} · 第 ${current}/${total} 题`
}

export const getProgressPercent = (progress) => {
  const total = progress?.questionIds?.length || 0
  if (!total) return 0
  const count = getProgressCount(progress)
  return count === total ? 100 : Math.min(99, Math.round(count / total * 100))
}

// 紧凑序列化本轮作答状态，便于暂存恢复时保留答题卡红绿与历史作答
export const serializeAnswerSnapshot = (answerMap, totalCount = 0) => {
  if (!answerMap || typeof answerMap !== 'object') return {}
  const skipLongText = totalCount > 400
  const out = {}
  for (const [qid, entry] of Object.entries(answerMap)) {
    if (!entry) continue
    const compact = {}
    if (entry.optionKey) compact.o = entry.optionKey
    if (!skipLongText && entry.textAnswer) compact.t = String(entry.textAnswer).slice(0, 400)
    if (entry.subAnswers && Object.keys(entry.subAnswers).length) compact.sa = entry.subAnswers
    if (entry.hasSubmitted) compact.s = 1
    if (entry.resultStatus) compact.r = entry.resultStatus
    if (typeof entry.essayMastered === 'boolean') compact.m = entry.essayMastered ? 1 : 0
    if (entry.viewed) compact.v = 1
    if (Object.keys(compact).length) {
      out[qid] = compact
    }
  }
  return out
}

export const deserializeAnswerSnapshot = (raw) => {
  const out = {}
  if (!raw || typeof raw !== 'object') return out
  for (const [qid, compact] of Object.entries(raw)) {
    if (!compact || typeof compact !== 'object') continue
    out[qid] = {
      optionKey: compact.o || '',
      textAnswer: compact.t || '',
      subAnswers: compact.sa && typeof compact.sa === 'object' ? { ...compact.sa } : {},
      hasSubmitted: Boolean(compact.s),
      resultStatus: compact.r || null,
      essayMastered: compact.m === 1 ? true : compact.m === 0 ? false : null,
      viewed: Boolean(compact.v),
      autoWrongAction: null,
    }
  }
  return out
}

export const decodeRouteParam = (value = '') => {
  try {
    return decodeURIComponent(String(value).replace(/\+/g, ' '))
  } catch (error) {
    return value
  }
}

export const buildQueryString = (params) => {
  return Object.entries(params)
    .filter(([, value]) => value !== undefined && value !== null && value !== '')
    .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`)
    .join('&')
}

// ===================== 本地成绩记录 =====================

export const loadProjectScores = (projectId) => {
  if (!projectId) return []
  try {
    const saved = Taro.getStorageSync(getScoreHistoryKey(projectId))
    if (!Array.isArray(saved)) return []
    return saved
      .filter((item) => item && typeof item === 'object')
      .sort((a, b) => Number(b.timestamp || 0) - Number(a.timestamp || 0))
  } catch (error) {
    console.error('load project scores failed', error)
    return []
  }
}

export const saveProjectScore = (projectId, record) => {
  if (!projectId || !record) return []
  try {
    const existing = loadProjectScores(projectId)
    const filtered = record.id ? existing.filter((item) => item.id !== record.id) : existing
    const next = [record, ...filtered].slice(0, MAX_SCORE_RECORDS)
    Taro.setStorageSync(getScoreHistoryKey(projectId), next)
    return next
  } catch (error) {
    console.error('save project score failed', error)
    return []
  }
}

export const deleteProjectScore = (projectId, recordId) => {
  if (!projectId || !recordId) return []
  try {
    const next = loadProjectScores(projectId).filter((item) => item.id !== recordId)
    Taro.setStorageSync(getScoreHistoryKey(projectId), next)
    return next
  } catch (error) {
    console.error('delete project score failed', error)
    return []
  }
}

export const clearProjectScores = (projectId) => {
  if (!projectId) return
  try {
    Taro.removeStorageSync(getScoreHistoryKey(projectId))
  } catch (error) {
    console.error('clear project scores failed', error)
  }
}

export const getProjectScoreSummary = (projectId) => {
  const list = loadProjectScores(projectId)
  if (!list.length) {
    return {
      count: 0,
      bestAccuracy: 0,
      avgAccuracy: 0,
      latest: null,
    }
  }
  let best = 0
  let sum = 0
  for (const item of list) {
    const acc = Number(item.accuracy || 0)
    if (acc > best) best = acc
    sum += acc
  }
  return {
    count: list.length,
    bestAccuracy: best,
    avgAccuracy: Math.round(sum / list.length),
    latest: list[0],
  }
}

export const formatDuration = (seconds) => {
  const sec = Math.max(0, Math.round(Number(seconds) || 0))
  if (sec < 60) return `${sec}秒`
  const mins = Math.floor(sec / 60)
  const rem = sec % 60
  if (mins < 60) return rem > 0 ? `${mins}分${rem}秒` : `${mins}分钟`
  const hours = Math.floor(mins / 60)
  const remMins = mins % 60
  return remMins > 0 ? `${hours}时${remMins}分` : `${hours}小时`
}

export const formatScoreTime = (timestamp) => {
  const ts = Number(timestamp || 0)
  if (!ts) return ''
  const d = new Date(ts)
  if (Number.isNaN(d.getTime())) return ''
  const pad = (n) => String(n).padStart(2, '0')
  return `${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}
