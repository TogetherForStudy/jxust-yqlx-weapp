import { computed, ref } from 'vue'
import Taro from '@tarojs/taro'
import { scheduleIndexAPI } from '../api/scheduleIndex'
import { TIME_SLOTS, WEEK_DAYS } from '../utils/constants'
import { checkCurrentSemesterOpen } from '../utils/semester'

export { checkCurrentSemesterOpen } from '../utils/semester'

export const ALL_OPTION = '全部'

export const jsDayToWeekday = (jsDay) => (jsDay === 0 ? 7 : jsDay)

export const toSlot = (weekday, period) => {
  if (!weekday || !period) return 0
  return (Number(weekday) - 1) * 5 + Number(period)
}

export const inferCurrentPeriod = (date = new Date()) => {
  const minutes = date.getHours() * 60 + date.getMinutes()
  const ranges = [
    { period: 1, end: 10 * 60 + 5 },
    { period: 2, end: 12 * 60 },
    { period: 3, end: 15 * 60 + 35 },
    { period: 4, end: 17 * 60 + 30 },
    { period: 5, end: 24 * 60 },
  ]
  return ranges.find((item) => minutes < item.end)?.period || 5
}

export const formatClassroomLine = (item) => {
  const campus = String(item?.campus || '').trim()
  const room = String(item?.classroom_name || item?.name || '').trim()
  if (campus && room) return `${campus} · ${room}`
  return room || campus || '未知教室'
}

export const isOfferingInWeek = (weekText, week) => {
  if (!week) return true
  const text = String(weekText || '').trim().replace(/[()（）]/g, '')
  if (!text) return true

  const ranges = text.split(/[,，]/)
  return ranges.some((raw) => {
    let rangeStr = raw.trim().replace(/[周]/g, '')
    if (!rangeStr) return false

    const oddOnly = rangeStr.includes('单')
    const evenOnly = rangeStr.includes('双')
    rangeStr = rangeStr.replace(/[单双]/g, '')

    if (oddOnly && week % 2 === 0) return false
    if (evenOnly && week % 2 === 1) return false

    if (rangeStr.includes('-')) {
      const [start, end] = rangeStr.split('-').map(Number)
      return week >= start && week <= end
    }

    return week === Number(rangeStr)
  })
}

export const formatOfferingTime = (item) => {
  const day = item?.weekday_name || WEEK_DAYS[(item?.weekday || 0) - 1] || ''
  const periodName = item?.period_name || (item?.period ? `第${item.period}节` : '')
  const clock = TIME_SLOTS[item?.period] || ''
  return [day, periodName, clock].filter(Boolean).join(' ')
}

export const groupClassrooms = (list = []) => {
  const groups = []
  const indexMap = {}

  list.forEach((room) => {
    const campus = room?.campus || '未知校区'
    const building = room?.building || '未知楼栋'
    const key = `${campus}|${building}`

    if (indexMap[key] == null) {
      indexMap[key] = groups.length
      groups.push({
        key,
        campus,
        building,
        rooms: [],
      })
    }

    groups[indexMap[key]].rooms.push(room)
  })

  return groups
}

export const parseRoomGroup = (name) => {
  const text = String(name || '').trim()
  const roomMatch = text.match(/^(.*?)[-－]?\s*([A-Za-z]?)([1-9])(\d{2})$/)
  if (roomMatch) {
    const floor = Number(roomMatch[3])
    return {
      floor,
      label: `${floor}层`,
    }
  }

  const prefixMatch = text.match(/^(.+?)[-－]?\s*[A-Za-z]?\d+$/)
  const prefix = (prefixMatch?.[1] || text).replace(/[-－\s]+$/g, '').trim() || text
  return {
    floor: 0,
    label: prefix,
  }
}

export const formatRoomShortName = (roomName, buildingName = '') => {
  const name = String(roomName || '').trim()
  if (!name) return ''
  const bName = String(buildingName || '').trim()

  let short = name
  if (bName && short.startsWith(bName)) {
    short = short.slice(bName.length).replace(/^[-－_·\s]+/, '').trim()
  }

  if (!short || short === name) {
    const match = name.match(/([A-Za-z]?\d{3,4}(?:[A-Za-z]|阶梯|教室|机房)?)$/)
    if (match && match[1]) {
      short = match[1]
    }
  }

  return short || name
}

export const mergeMultiPeriodRooms = (periodResults = []) => {
  if (!periodResults.length) return { list: [], emptyCount: 0, occupiedCount: 0 }
  if (periodResults.length === 1) {
    const res = periodResults[0]
    const list = Array.isArray(res?.list) ? res.list : []
    const emptyCount = Number(res?.total) || list.filter((r) => r.is_empty !== false).length
    const occupiedCount = Number(res?.occupied_count) || list.length - emptyCount
    return { list, emptyCount, occupiedCount }
  }

  const roomMap = new Map()

  periodResults.forEach((result) => {
    const p = Number(result?.period) || 0
    const list = Array.isArray(result?.list) ? result.list : []

    list.forEach((item) => {
      const key = item.id || `${item.campus}|${item.building}|${item.name}`
      let entry = roomMap.get(key)
      if (!entry) {
        entry = {
          ...item,
          is_empty: true,
          offerings: [],
          periodStatus: {},
        }
        roomMap.set(key, entry)
      }

      const itemEmpty = item.is_empty !== false
      if (!itemEmpty) {
        entry.is_empty = false
      }

      const roomOfferings = Array.isArray(item.offerings) ? item.offerings : []
      if (roomOfferings.length > 0) {
        entry.offerings.push(...roomOfferings.map((o) => ({ ...o, period: o.period || p })))
      }

      if (p > 0) {
        entry.periodStatus[p] = {
          period: p,
          isEmpty: itemEmpty,
          offerings: roomOfferings,
        }
      }
    })
  })

  const mergedList = Array.from(roomMap.values())
  const emptyCount = mergedList.filter((r) => r.is_empty).length
  const occupiedCount = mergedList.length - emptyCount

  return {
    list: mergedList,
    emptyCount,
    occupiedCount,
  }
}

export const roomIsEmpty = (room) => {
  if (typeof room?.is_empty === 'boolean') return room.is_empty
  return true
}

export const groupBuildingFloors = (list = []) => {
  const buildings = []
  const indexMap = {}
  const floorMap = {}

  list.forEach((room) => {
    const campus = room?.campus || '未知校区'
    const building = room?.building || '未知楼栋'
    const key = `${campus}|${building}`
    const empty = roomIsEmpty(room)

    if (indexMap[key] == null) {
      indexMap[key] = buildings.length
      buildings.push({
        key,
        campus,
        building,
        emptyCount: 0,
        occupiedCount: 0,
        floors: [],
      })
      floorMap[key] = {}
    }

    const group = buildings[indexMap[key]]
    if (empty) group.emptyCount += 1
    else group.occupiedCount += 1

    const parsed = parseRoomGroup(room.name)
    const floorKey = parsed.floor > 0 ? `floor:${parsed.floor}` : `prefix:${parsed.label}`
    let floorGroup = floorMap[key][floorKey]
    if (!floorGroup) {
      floorGroup = {
        key: floorKey,
        floor: parsed.floor,
        label: parsed.label,
        rooms: [],
        emptyRooms: [],
        emptyCount: 0,
        totalCount: 0,
      }
      floorMap[key][floorKey] = floorGroup
      group.floors.push(floorGroup)
    }

    const shortName = formatRoomShortName(room.name, building)
    const roomItem = {
      ...room,
      is_empty: empty,
      shortName,
    }
    floorGroup.rooms.push(roomItem)
    if (empty) {
      floorGroup.emptyRooms.push(roomItem)
    }
  })

  buildings.forEach((group) => {
    group.floors.sort((a, b) => {
      if (a.floor > 0 && b.floor > 0) return a.floor - b.floor
      if (a.floor > 0) return -1
      if (b.floor > 0) return 1
      return String(a.label).localeCompare(String(b.label), 'zh')
    })
    group.floors.forEach((floor) => {
      floor.rooms.sort((a, b) => String(a.name || '').localeCompare(String(b.name || ''), 'zh'))
      floor.emptyRooms.sort((a, b) => String(a.name || '').localeCompare(String(b.name || ''), 'zh'))
      floor.emptyCount = floor.emptyRooms.length
      floor.totalCount = floor.rooms.length
    })
  })

  return buildings
}

export async function fetchAllOfferings(request, params, { pageSize = 500, maxPages = 20, concurrency = 3, isStale } = {}) {
  if (isStale?.()) return null

  const firstResult = await request({
    ...params,
    page: 1,
    size: pageSize,
  })
  if (isStale?.()) return null

  const firstItems = Array.isArray(firstResult?.list) ? firstResult.list : []
  const total = Number(firstResult?.total) || firstItems.length
  const collected = [...firstItems]

  if (!firstItems.length || collected.length >= total || maxPages <= 1) {
    return collected
  }

  const totalPages = Math.min(maxPages, Math.ceil(total / pageSize))
  const remainingPages = []
  for (let p = 2; p <= totalPages; p += 1) {
    remainingPages.push(p)
  }

  for (let i = 0; i < remainingPages.length; i += concurrency) {
    if (isStale?.()) return null
    const batch = remainingPages.slice(i, i + concurrency)
    const batchResults = await Promise.all(
      batch.map((page) => request({ ...params, page, size: pageSize }))
    )
    if (isStale?.()) return null

    let shouldStop = false
    for (const res of batchResults) {
      const items = Array.isArray(res?.list) ? res.list : []
      if (!items.length) {
        shouldStop = true
        break
      }
      collected.push(...items)
    }
    if (shouldStop || collected.length >= total) break
  }

  return collected
}

export const copyText = (text, label = '') => {
  const value = String(text || '').trim()
  if (!value) {
    Taro.showToast({ title: '没有可复制的内容', icon: 'none' })
    return
  }

  Taro.setClipboardData({
    data: value,
    success: () => {
      Taro.showToast({
        title: label ? `已复制${label}` : '已复制',
        icon: 'success',
        duration: 1500,
      })
    },
    fail: () => {
      Taro.showToast({ title: '复制失败', icon: 'none' })
    },
  })
}

export function useScheduleIndex({ requireSlot = false } = {}) {
  const meta = ref(null)
  const metaLoading = ref(false)
  const metaError = ref('')

  const isSemesterOpen = ref(true)
  const semesterOpenChecked = ref(false)
  const currentSemesterInfo = ref(null)

  const checkSemesterStatus = async (date = new Date()) => {
    const result = await checkCurrentSemesterOpen({ date })
    isSemesterOpen.value = Boolean(result?.isOpen)
    currentSemesterInfo.value = result?.currentSemester || null
    semesterOpenChecked.value = true
    return result
  }

  const week = ref(0)
  const weekday = ref(0)
  const period = ref(0)
  const startPeriod = ref(0)
  const endPeriod = ref(0)
  const campus = ref('')
  const building = ref('')

  const semester = computed(() => meta.value?.semester || '')
  const weekCount = computed(() => Number(meta.value?.week_count) || 20)
  const currentWeek = computed(() => Number(meta.value?.current_week) || 0)
  const isHoliday = computed(() => currentWeek.value <= 0)
  const campuses = computed(() => meta.value?.campuses || [])
  const slot = computed(() => toSlot(weekday.value, period.value))

  const periods = computed(() => {
    const s = Math.min(Math.max(1, startPeriod.value || period.value || 1), 5)
    const e = Math.min(Math.max(s, endPeriod.value || s), 5)
    const list = []
    for (let i = s; i <= e; i += 1) {
      list.push(i)
    }
    return list
  })

  const setPeriodRange = (start, end = start) => {
    const s = Math.min(Math.max(1, Number(start) || 1), 5)
    const e = Math.min(Math.max(s, Number(end) || s), 5)
    startPeriod.value = s
    endPeriod.value = e
    period.value = s
  }

  const todayWeekday = () => jsDayToWeekday(new Date().getDay())

  const applyNow = () => {
    week.value = currentWeek.value > 0 ? currentWeek.value : 1
    weekday.value = todayWeekday()
    const currentP = inferCurrentPeriod()
    period.value = currentP
    startPeriod.value = currentP
    endPeriod.value = currentP
  }

  const applySearchDefaults = () => {
    week.value = currentWeek.value > 0 ? currentWeek.value : 0
    weekday.value = 0
    period.value = 0
    startPeriod.value = 0
    endPeriod.value = 0
    campus.value = ''
    building.value = ''
  }

  const loadMeta = async () => {
    metaLoading.value = true
    metaError.value = ''

    try {
      const result = await scheduleIndexAPI.getMeta()
      meta.value = result || null

      if (requireSlot) {
        applyNow()
      } else {
        applySearchDefaults()
      }

      return meta.value
    } catch (error) {
      metaError.value = error?.statusMessage || '课表信息加载失败'
      throw error
    } finally {
      metaLoading.value = false
    }
  }

  const weekLabels = computed(() => {
    const labels = []
    if (!requireSlot) labels.push(ALL_OPTION)
    for (let i = 1; i <= weekCount.value; i += 1) {
      labels.push(i === currentWeek.value ? `第${i}周(本周)` : `第${i}周`)
    }
    return labels
  })

  const weekdayLabels = computed(() => (
    requireSlot ? [...WEEK_DAYS] : [ALL_OPTION, ...WEEK_DAYS]
  ))

  const periodLabels = computed(() => {
    const labels = [1, 2, 3, 4, 5].map((item) => `第${item}节 ${TIME_SLOTS[item]}`)
    return requireSlot ? labels : [ALL_OPTION, ...labels]
  })

  const campusLabels = computed(() => [
    ALL_OPTION,
    ...campuses.value.map((item) => item.campus).filter(Boolean),
  ])

  const buildingLabels = computed(() => {
    const names = []
    const seen = new Set()
    const source = campus.value
      ? campuses.value.filter((item) => item.campus === campus.value)
      : campuses.value

    source.forEach((item) => {
      (item.buildings || []).forEach((name) => {
        if (!name || seen.has(name)) return
        seen.add(name)
        names.push(name)
      })
    })

    return [ALL_OPTION, ...names]
  })

  const weekDisplay = computed(() => {
    if (!week.value) return ALL_OPTION
    return week.value === currentWeek.value ? `第${week.value}周(本周)` : `第${week.value}周`
  })

  const weekdayDisplay = computed(() => {
    if (!weekday.value) return ALL_OPTION
    return WEEK_DAYS[weekday.value - 1] || ALL_OPTION
  })

  const periodDisplay = computed(() => {
    const s = startPeriod.value || period.value
    const e = endPeriod.value || s
    if (!s) return ALL_OPTION
    if (s === e) return `第${s}节`
    return `第${s}–${e}节`
  })

  const campusDisplay = computed(() => campus.value || ALL_OPTION)
  const buildingDisplay = computed(() => building.value || ALL_OPTION)

  const weekIndex = computed(() => {
    if (!requireSlot && week.value === 0) return 0
    return Math.max(0, week.value - 1 + (requireSlot ? 0 : 1))
  })

  const weekdayIndex = computed(() => {
    if (!requireSlot && weekday.value === 0) return 0
    return Math.max(0, weekday.value - 1 + (requireSlot ? 0 : 1))
  })

  const periodIndex = computed(() => {
    if (!requireSlot && period.value === 0) return 0
    return Math.max(0, period.value - 1 + (requireSlot ? 0 : 1))
  })

  const campusIndex = computed(() => {
    const index = campusLabels.value.indexOf(campus.value || ALL_OPTION)
    return index >= 0 ? index : 0
  })

  const buildingIndex = computed(() => {
    const index = buildingLabels.value.indexOf(building.value || ALL_OPTION)
    return index >= 0 ? index : 0
  })

  const timeSummary = computed(() => {
    const parts = []
    if (week.value) parts.push(`第${week.value}周`)
    if (weekday.value) parts.push(WEEK_DAYS[weekday.value - 1])
    const s = startPeriod.value || period.value
    const e = endPeriod.value || s
    if (s) {
      if (s === e) {
        parts.push(`第${s}节`)
        if (TIME_SLOTS[s]) parts.push(TIME_SLOTS[s])
      } else {
        parts.push(`第${s}–${e}节`)
        const startTime = TIME_SLOTS[s]?.split('-')[0]
        const endTime = TIME_SLOTS[e]?.split('-')[1]
        if (startTime && endTime) {
          parts.push(`${startTime}–${endTime}`)
        }
      }
    }
    return parts.join(' ')
  })

  const isAtNow = computed(() => {
    const expectedWeek = currentWeek.value > 0 ? currentWeek.value : 1
    const currentP = inferCurrentPeriod()
    const s = startPeriod.value || period.value
    const e = endPeriod.value || s
    return week.value === expectedWeek
      && weekday.value === todayWeekday()
      && s === currentP
      && e === currentP
  })

  const onWeekChange = (event) => {
    const index = Number(event?.detail?.value)
    if (!Number.isFinite(index) || index < 0) return
    if (!requireSlot && index === 0) {
      week.value = 0
      return
    }
    week.value = requireSlot ? index + 1 : index
  }

  const onWeekdayChange = (event) => {
    const index = Number(event?.detail?.value)
    if (!Number.isFinite(index) || index < 0) return
    if (!requireSlot && index === 0) {
      weekday.value = 0
      period.value = 0
      startPeriod.value = 0
      endPeriod.value = 0
      return
    }
    weekday.value = requireSlot ? index + 1 : index
    if (!requireSlot && !period.value) {
      const currentP = inferCurrentPeriod()
      period.value = currentP
      startPeriod.value = currentP
      endPeriod.value = currentP
    }
  }

  const onPeriodChange = (event) => {
    const index = Number(event?.detail?.value)
    if (!Number.isFinite(index) || index < 0) return
    if (!requireSlot && index === 0) {
      period.value = 0
      startPeriod.value = 0
      endPeriod.value = 0
      weekday.value = 0
      return
    }
    const val = requireSlot ? index + 1 : index
    period.value = val
    startPeriod.value = val
    endPeriod.value = val
    if (!requireSlot && !weekday.value) {
      weekday.value = todayWeekday()
    }
  }

  const onCampusChange = (event) => {
    const label = campusLabels.value[Number(event?.detail?.value)] || ALL_OPTION
    campus.value = label === ALL_OPTION ? '' : label
    building.value = ''
  }

  const onBuildingChange = (event) => {
    const label = buildingLabels.value[Number(event?.detail?.value)] || ALL_OPTION
    building.value = label === ALL_OPTION ? '' : label
  }

  const buildTimeParams = () => {
    const params = {}
    if (week.value) params.week = week.value
    if (slot.value) params.slot = slot.value
    if (campus.value) params.campus = campus.value
    if (building.value) params.building = building.value
    return params
  }

  return {
    meta,
    metaLoading,
    metaError,
    isSemesterOpen,
    semesterOpenChecked,
    currentSemesterInfo,
    checkSemesterStatus,
    semester,
    weekCount,
    currentWeek,
    isHoliday,
    campuses,
    week,
    weekday,
    period,
    startPeriod,
    endPeriod,
    periods,
    setPeriodRange,
    campus,
    building,
    slot,
    weekLabels,
    weekdayLabels,
    periodLabels,
    campusLabels,
    buildingLabels,
    weekDisplay,
    weekdayDisplay,
    periodDisplay,
    campusDisplay,
    buildingDisplay,
    weekIndex,
    weekdayIndex,
    periodIndex,
    campusIndex,
    buildingIndex,
    timeSummary,
    isAtNow,
    loadMeta,
    applyNow,
    applySearchDefaults,
    onWeekChange,
    onWeekdayChange,
    onPeriodChange,
    onCampusChange,
    onBuildingChange,
    buildTimeParams,
  }
}
