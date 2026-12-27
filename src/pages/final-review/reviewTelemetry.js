// 与答题卡共用判分规则，尚未自评的主观题不参与正确率。
export const practiceOutcome = (entry) => {
  if (!entry?.hasSubmitted) return null
  if (entry.resultStatus === 'correct' || entry.essayMastered === true) return true
  if (entry.resultStatus === 'incorrect' || entry.resultStatus === 'partial' || entry.essayMastered === false) return false
  return null
}

// 续答基线只保存在本机进度里。按题去重，避免回看或重做时重复计算上一段的答题量。
export function reviewSegment(questionIds, answers, mode, elapsedSec, completed, previous) {
  if (previous?.completed || previous?.disabled) return null
  const counted = new Set(Array.isArray(previous?.counted) ? previous.counted : [])
  let answered = 0
  let correct = 0
  for (const id of questionIds) {
    if (counted.has(id)) continue
    const entry = answers[id]
    if (mode === 'practice') {
      const outcome = practiceOutcome(entry)
      if (outcome === null) continue
      if (outcome) correct++
    } else if (!entry?.viewed) {
      continue
    }
    counted.add(id)
    answered++
  }
  if (!completed && !answered) return null
  // 只发送近 30 天内的相对天数，服务端把完卷数和分母归到同一天。
  const day = Math.floor((Date.now() + 8 * 3600000) / 86400000)
  const age = day - (previous?.day ?? day)
  const continued = Boolean(previous) && age >= 0 && age < 30
  return {
    checkpoint: {
      counted: [...counted], elapsedSec, completed,
      day: continued ? day - age : day,
      sample: previous?.sample ?? Math.random(),
    },
    props: {
      mode,
      continued,
      days_ago: continued ? age : 0,
      answered,
      correct,
      duration_sec: Math.max(0, elapsedSec - (previous?.elapsedSec || 0)),
      completed,
    },
  }
}
