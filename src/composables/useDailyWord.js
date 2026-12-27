import { computed, onBeforeUnmount, ref, shallowRef, watch } from 'vue'
import Taro from '@tarojs/taro'
import { dictionaryAPI } from '../api'
import { useAuthStore } from '../stores/auth'
import { trackEvent } from '../utils/telemetry'

const DAY_MS = 86400000
const BEIJING_OFFSET = 8 * 3600000
const ROUND_SIZE = 3

// 多义词用搭配限定含义，避免把词典的第一条释义套到短语上。
const highlights = new Map([
  ['apply', ['apply for', '申请']],
  ['conduct', ['conduct research', '进行研究']],
  ['account', ['account for', '占…比例']],
  ['address', ['address a problem', '处理问题']],
  ['access', ['have access to', '有权使用']],
  ['benefit', ['benefit from', '从…中受益']],
  ['impact', ['have an impact on', '影响']],
  ['charge', ['in charge of', '负责']],
  ['issue', ['issue a statement', '发表声明']],
  ['decline', ['decline an offer', '婉拒提议']],
  ['observe', ['observe the rules', '遵守规则']],
  ['object', ['object to', '反对']],
  ['major', ['major in', '主修']],
  ['deadline', ['deadline', '截止日期']],
  ['postpone', ['postpone', '推迟']]
])

function shortMeaning(cn) {
  if (typeof cn !== 'string') return ''
  for (const sense of cn.split(/[；;]/)) {
    if (/[（(](?:人名|姓氏|[男女]子?名)[）)]/.test(sense)) continue
    const meaning = sense.trim()
      .replace(/^-?\s*[a-z]+\.\s*/i, '')
      .replace(/^<(英|美|正式|英，正式)>\s*/, '')
      .replace(/[（(][^）)]*[）)]/g, '')
      .replace(/\.{2,}|…+/g, '…')
      .split(/[，,、]/)[0].trim()
    if (/^[一-龥…]{1,9}$/.test(meaning)) return meaning
  }
  return ''
}

// 词典里还有大量专业名词组合，优先取含介词或副词的常见搭配。
const phrasePattern = /\b(about|against|as|at|away|by|down|for|from|in|into|of|off|on|out|over|through|to|up|with|without)\b/i

function makeCard(entry) {
  const word = entry.word.trim()
  const highlight = highlights.get(word.toLowerCase())
  if (highlight) return { entry, cue: highlight[0], meaning: highlight[1] }

  // 一行内只取同一条短语的中英对，过长时退回单词本身。
  for (const phrase of entry.phrases || []) {
    const cue = phrase?.c?.trim()
    if (!cue || cue.length > 18 || !phrasePattern.test(cue)) continue
    if (!cue.toLowerCase().split(' ').includes(word.toLowerCase())) continue
    const meaning = shortMeaning(phrase?.cn)
    if (meaning && meaning.length <= 6) return { entry, cue, meaning }
  }
  for (const item of entry.trans || []) {
    const meaning = shortMeaning(item?.cn)
    if (meaning) return { entry, cue: word, meaning }
  }
  return null
}

function readCache(key) {
  try {
    const saved = Taro.getStorageSync(key)
    if (!saved?.card?.entry?.word || !Array.isArray(saved.history)) return null
    if (saved.history.every(item => item?.card?.entry?.word && Number.isInteger(item.day))) return saved
  } catch (error) {
    console.warn('读取每日一词失败', error)
  }
  return null
}

async function drawCard(history, lastCard) {
  const seen = new Set(history.map(item => item.card.entry.word.toLowerCase()))
  if (lastCard) seen.add(lastCard.entry.word.toLowerCase())
  for (let attempt = 0; attempt < 2; attempt++) {
    const entry = await dictionaryAPI.getRandomWord({ silent: true })
    if (!entry?.word?.trim() || entry.source === 'system' || entry.word === '暂无词条') return null
    const card = makeCard(entry)
    if (card && !seen.has(card.entry.word.toLowerCase())) return card
  }
  return null
}

export function useDailyWord(isCovered) {
  const auth = useAuthStore()
  const userId = computed(() => auth.isLoggedIn && auth.userId)
  const day = ref(0)
  const pageShown = ref(false)
  const atTop = ref(true)
  const visible = computed(() => pageShown.value && atTop.value && !isCovered.value)
  const cacheKey = computed(() => 'dailyWord:v1:' + userId.value)
  const daily = shallowRef(null)
  const card = computed(() => daily.value?.card)
  const prompting = computed(() => daily.value?.prompting === true)
  const loading = ref(false)
  let midnightTimer
  let topObserver = null
  let version = 0
  let lastImpressedDay = 0
  let openSample = null

  function saveDaily(record) {
    daily.value = record
    try {
      Taro.setStorageSync(cacheKey.value, record)
    } catch (error) {
      console.warn('保存每日一词失败', error)
    }
  }

  function markViewed() {
    if (openSample !== null) {
      trackEvent('daily_word_action', {
        action: prompting.value ? 'review_prompt_open' : 'open_detail',
      }, openSample)
      openSample = null
    }
    if (prompting.value) saveDaily({ ...daily.value, prompting: false })
  }

  async function load() {
    if (!visible.value || !userId.value || loading.value || card.value) return
    const today = day.value
    const saved = readCache(cacheKey.value)
    if (saved?.day === today) {
      // 旧缓存没有查看状态，只有回顾日的历史为空。
      daily.value = { ...saved, prompting: saved.prompting ?? (saved.history.length === 0) }
      return
    }

    const requestVersion = ++version
    loading.value = true
    try {
      // 每个到访日只入队一次。三次新词之后只回顾一条，过期的整轮跳过。
      let history = saved && today - saved.day <= 7 ? saved.history : []
      let review
      if (history.length >= ROUND_SIZE) {
        review = history.find(item => today - item.day >= 3 && today - item.day <= 7)
        history = []
      }
      const next = review?.card || await drawCard(history, saved?.card)
      if (requestVersion !== version || !visible.value || !next) return
      if (!review) history.push({ day: today, card: next })
      saveDaily({ day: today, card: next, history, prompting: !!review })
    } catch (error) {
      console.warn('更新每日一词失败', error)
    } finally {
      if (requestVersion === version) loading.value = false
    }
  }

  function updateDay() {
    clearTimeout(midnightTimer)
    const now = Date.now() + BEIJING_OFFSET
    day.value = Math.floor(now / DAY_MS)
    midnightTimer = setTimeout(updateDay, DAY_MS - now % DAY_MS)
  }

  // 跨日返回时页面可见性和日期会同时变化，先重置再取词。
  watch([userId, day, visible], ([id, today, shown], [lastId, lastDay]) => {
    if (id !== lastId || today !== lastDay) {
      version++
      lastImpressedDay = 0
      openSample = null
      daily.value = null
      loading.value = false
    }
    if (shown) load()
  })

  watch([visible, card, day], ([shown, currentCard, today]) => {
    if (shown && currentCard && today > 0 && lastImpressedDay !== today) {
      lastImpressedDay = today
      const sample = Math.random()
      openSample = trackEvent('daily_word_action', { action: 'impression' }, sample) ? sample : null
    }
  })

  function disconnectTopObserver() {
    if (topObserver) {
      topObserver.disconnect()
      topObserver = null
    }
  }

  function connectTopObserver() {
    disconnectTopObserver()
    try {
      const page = Taro.getCurrentInstance().page
      if (!page || typeof Taro.createIntersectionObserver !== 'function') return
      topObserver = Taro.createIntersectionObserver(page, { nativeMode: true })
      topObserver.relativeToViewport().observe('#home-top-sentinel', (res) => {
        atTop.value = res.intersectionRatio > 0
      })
    } catch (error) {
      console.warn('监听首页顶部可见性失败', error)
    }
  }

  Taro.useDidShow(() => {
    updateDay()
    pageShown.value = true
    connectTopObserver()
  })
  function hide() {
    pageShown.value = false
    clearTimeout(midnightTimer)
    disconnectTopObserver()
  }
  Taro.useDidHide(hide)
  onBeforeUnmount(hide)

  return { card, prompting, loading, load, markViewed }
}
