// 只拆分显示用的门牌号，课表编辑和复制仍使用完整教室名。
export const splitClassroom = (value) => {
  const name = String(value || '').trim().replace(/^[@＠]+\s*/, '')
  const match = name.match(/((?:[A-Za-z0-9]+[-－])?[A-Za-z]*\d{2,}[A-Za-z]?)\s*(室|教室|阶梯教室|阶梯|机房|实验室)?\s*([（(][^()（）]*[）)])?$/)
  if (!match) return { building: name, number: '' }
  const [, room, type = '', note = ''] = match
  const suffix = type === '室' || type === '教室' ? '' : type
  const direction = note.replace(/^[（(]([东西南北])[）)]$/, '$1')
  return { building: name.slice(0, match.index).trim(), number: room + suffix + direction }
}
