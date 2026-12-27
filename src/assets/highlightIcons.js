// 小程序里用两层 SVG 蒙版，颜色由页面主题和分区决定。
function mask(content) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="32" height="32">${content}</svg>`
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`
}

export function icon(mark, outline, strokeWidth = 1.8) {
  return {
    '--mark-mask': mask(`<g transform="translate(2 2)">${mark}</g>`),
    '--line-mask': mask(`<g fill="none" stroke="black" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round">${outline}</g>`),
  }
}

export const studyIcons = {
  calculator: icon(
    '<path d="M5 15H27V25.5Q27 29 23.5 29H8.5Q5 29 5 25.5Z"/>',
    '<rect x="5" y="3" width="22" height="26" rx="3.5"/>' +
    '<path d="M10 9H22 M22 16V23"/>' +
    '<circle cx="10" cy="16" r="0.48"/>' +
    '<circle cx="16" cy="16" r="0.48"/>' +
    '<circle cx="10" cy="23" r="0.48"/>' +
    '<circle cx="16" cy="23" r="0.48"/>',
  ),
  graduation: icon(
    '<path d="M6 13L16 17.5 25 13V23Q16 30 6 23Z"/>',
    '<path d="M2 11L16 4 30 11 16 18Z M7 14V23Q16 30 25 23V14 M29 12V21"/>',
  ),
  addCourse: icon(
    '<rect x="10" y="13" width="17" height="14" rx="3"/>',
    '<rect x="4" y="4" width="24" height="24" rx="5"/><path d="M10 16H22M16 10V22"/>',
    2.05,
  ),
  backup: icon(
    '<rect x="6" y="16" width="21" height="9" rx="4"/>',
    '<path d="M9 24a7 7 0 0 1-1-14 9 9 0 0 1 17 3 5.7 5.7 0 0 1-1 11H9Z M12 16l4-4 4 4M16 12v8"/>',
    2.05,
  ),
}
