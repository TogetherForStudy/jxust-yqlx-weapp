const aliases = new Map([
  ['数模', '数学建模'],
  ['教资', '教师资格'],
])

const normalize = value => String(value ?? '').toLowerCase().replace(/[\s（）()【】\[\]、，,：:·—-]+/g, '')

export const createKeywordMatcher = (keyword) => {
  const query = normalize(keyword)
  let expanded = query
  for (const [alias, fullName] of aliases) {
    expanded = expanded.split(alias).join(fullName)
  }
  return (value) => {
    const text = normalize(value)
    return text.includes(query) || (expanded !== query && text.includes(expanded))
  }
}

// 常见学生口语简称 -> 教务课程关键词映射（仅原词 0 结果时触发回退）
const COURSE_ALIAS_MAP = {
  高数: '高等数学',
  大物: '大学物理',
  线代: '线性代数',
  概统: '概率统计',
  概率论: '概率',
  模电: '模拟电子',
  数电: '数字电子',
  马原: '马克思主义基本原理',
  毛概: '毛泽东思想',
  近代史: '中国近现代史',
  史纲: '中国近现代史',
  思修: '思想道德',
  习概: '习近平新时代中国特色社会主义思想',
  微原: '微机原理',
  计组: '计算机组成',
  计网: '计算机网络',
  大英: '大学英语',
  工图: '工程制图',
  c语言: 'C语言'
}

export const extractCleanCourseKeyword = (name = '') => {
  return String(name)
    .replace(/[（(][^）)]*[）)]/g, '')
    .trim() || String(name).trim()
}

export const buildCourseFallbackKeywords = (raw) => {
  const trimmed = raw.trim()
  const candidates = new Set()
  const compact = trimmed.replace(/\s+/g, '')
  const base = extractCleanCourseKeyword(compact)
  // 课程简称只匹配完整课程名，保留（一）、(A) 等分册信息。
  const alias = COURSE_ALIAS_MAP[base.toLowerCase()]
  const expanded = typeof alias === 'string' ? compact.replace(base, alias) : compact
  candidates.add(compact)
  candidates.add(expanded)
  for (const name of new Set([trimmed, expanded])) {
    candidates.add(name.replace(/（/g, '(').replace(/）/g, ')'))
    candidates.add(name.replace(/\(/g, '（').replace(/\)/g, '）'))
  }
  candidates.add(extractCleanCourseKeyword(trimmed))
  candidates.add(extractCleanCourseKeyword(expanded))
  candidates.delete(trimmed)
  candidates.delete('')
  return [...candidates]
}
