/* global API_BASE_URL */
import { marked } from 'marked'
import { extractLocalImageUris, isLocalImageUri, normalizeLocalImageUri } from './image.js'

marked.setOptions({ gfm: true, breaks: true })

/**
 * Border 主题色板（改编自 Obsidian Border 主题 / baguwen Web 端）
 */
const PALETTE = {
  light: {
    red: '#dd2c38',
    orange: '#de7417',
    yellow: '#c09c0c',
    green: '#1da51d',
    blue: '#1775d9',
    purple: '#8f47e1',
    cyan: '#16a6ab',
    pink: '#dd1399',
    accent: '#4b63fb',
    text: '#27272a',
    quoteBg: '#fafafa',
    quoteBorder: '#4b63fb',
    tableHeader: '#fafafa',
    tableZebra: '#fafafa',
    codeBorder: '1px dashed rgba(75, 99, 251, 0.2)',
    codeBg: 'rgba(221, 19, 153, 0.06)',
    hrGradient: 'rgba(127, 142, 226, 0.5)',
    markBg: 'rgba(75, 99, 251, 0.25)',
    checkboxBorder: '#8d90a5',
    taskDoneColor: '#8d90a5',
    imgOpacity: '1'
  },
  dark: {
    red: 'rgb(255, 120, 129)',
    orange: 'rgb(251, 187, 131)',
    yellow: 'rgb(255, 232, 139)',
    green: 'rgb(124, 211, 124)',
    blue: 'rgb(137, 189, 244)',
    purple: 'rgb(203, 158, 255)',
    cyan: 'rgb(134, 223, 226)',
    pink: 'rgb(242, 182, 222)',
    accent: '#6b7fd6',
    text: '#e4e4e7',
    quoteBg: '#252528',
    quoteBorder: '#6b7fd6',
    tableHeader: '#252528',
    tableZebra: '#252528',
    codeBorder: '1px dashed rgba(107, 127, 214, 0.2)',
    codeBg: 'rgba(242, 182, 222, 0.10)',
    hrGradient: 'rgba(137, 144, 179, 0.5)',
    markBg: 'rgba(107, 127, 214, 0.35)',
    checkboxBorder: '#9ba1b6',
    taskDoneColor: '#9ba1b6',
    imgOpacity: '0.75'
  }
}

const HEADING_SPEC = {
  1: { size: '1.3em', weight: 700, lh: 1.3, mt: '0.9em', mb: '0.45em', color: 'red' },
  2: { size: '1.24em', weight: 675, lh: 1.3, mt: '0.85em', mb: '0.4em', color: 'orange' },
  3: { size: '1.18em', weight: 650, lh: 1.35, mt: '0.8em', mb: '0.35em', color: 'yellow' },
  4: { size: '1.12em', weight: 625, lh: 1.35, mt: '0.75em', mb: '0.3em', color: 'green' },
  5: { size: '1.06em', weight: 600, lh: 1.4, mt: '0.7em', mb: '0.3em', color: 'blue' },
  6: { size: '1.02em', weight: 575, lh: 1.4, mt: '0.7em', mb: '0.3em', color: 'purple' }
}

function getPalette(isDark) {
  return isDark ? PALETTE.dark : PALETTE.light
}

function escapeHtml(text) {
  return String(text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function flattenParagraphs(html) {
  return String(html || '').replace(/<\/?p>/g, '')
}

function getCalloutColor(type, palette) {
  const t = String(type || '').toLowerCase()
  if (t === 'tip' || t === 'success') return palette.green
  if (t === 'warning' || t === 'caution') return palette.orange
  if (t === 'danger' || t === 'error') return palette.red
  if (t === 'important' || t === 'purple') return palette.purple
  if (t === 'info' || t === 'cyan') return palette.cyan
  return palette.accent
}

function unwrapCodeArg(tokenOrText, lang) {
  if (tokenOrText && typeof tokenOrText === 'object') {
    return { text: tokenOrText.text || '', lang: tokenOrText.lang || '' }
  }
  return { text: tokenOrText || '', lang: lang || '' }
}

function renderCodeBlock(code, palette) {
  const body = escapeHtml(code)
  return `<pre style="margin: 1.25em 0; padding: 1em; background: transparent; border: ${palette.codeBorder}; border-radius: 4px; overflow-x: auto; -webkit-overflow-scrolling: touch; white-space: pre; font-size: 13px; font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; line-height: 1.6; color: inherit;"><code style="background: none; padding: 0; color: inherit; font-size: inherit; white-space: pre;">${body}</code></pre>`
}

function renderHeading(depth, html, palette) {
  const spec = HEADING_SPEC[depth] || HEADING_SPEC[6]
  const bar = palette[spec.color] || palette.accent
  return `<h${depth} style="position: relative; padding-left: 14px; font-size: ${spec.size}; font-weight: ${spec.weight}; line-height: ${spec.lh}; margin: ${spec.mt} 0 ${spec.mb}; color: inherit;"><span style="position: absolute; left: 0; top: 3px; bottom: 3px; width: 3.5px; border-radius: 3px; background-color: ${bar}; font-size: 0; line-height: 0; overflow: hidden;">&nbsp;</span>${html}</h${depth}>`
}

export function resolveImageUrl(rawHref, urlMap = {}) {
  if (!rawHref) return ''
  const href = String(rawHref).trim()
  const resolved = urlMap[href] || urlMap[normalizeLocalImageUri(href)]
  if (resolved) {
    return resolved
  }
  if (href.startsWith('/images/')) {
    const base = (typeof API_BASE_URL !== 'undefined' ? API_BASE_URL : '').replace(/\/+$/, '')
    if (base) {
      return `${base}${href}`
    }
  }
  return href
}

function rewriteHtmlImageSources(html, urlMap, options = {}) {
  if (!html || !urlMap) return html || ''
  return html.replace(/<img\b([^>]*?\s)(src|data-local-image)\s*=\s*(["'])([^"']+)\3([^>]*?)>/gi, (match, before, attr, quote, src, after) => {
    // 行内图片和表格中的图片也要等签名完成，避免 rich-text 提前请求原始地址。
    if ((attr === 'data-local-image' || options.deferUnsignedLocalImages) && isLocalImageUri(src)) {
      const key = normalizeLocalImageUri(src)
      options.imageUris?.add(key)
      const signed = urlMap[key]
      const name = signed ? 'src' : 'data-local-image'
      return `<img${before}${name}=${quote}${signed || key}${quote}${after}>`
    }
    const resolved = resolveImageUrl(src, urlMap)
    return `<img${before}src=${quote}${resolved}${quote}${after}>`
  })
}

const RE_CONTAINER = /^(:::+)\s*(\w+)\s*(.*?)\n([\s\S]*?)^\1\s*$/gm

/**
 * 预处理容器语法（::: tip [title] -> > [!tip] title）及 ==高亮==
 */
function preprocessMarkdownSyntax(md, palette) {
  if (!md) return ''
  let out = md.replace(RE_CONTAINER, (_, _fence, type, title, content) => {
    const header = `> [!${type}] ${(title || '').trim()}`
    const body = content.trim().split('\n').map((line) => `> ${line}`).join('\n')
    return `${header}\n${body}\n\n`
  })
  // 转换 Obsidian / Markdown 高亮 ==文本== 为带底色的 span
  out = out.replace(/==([^=\n]+)==/g, `<span style="background-color: ${palette.markBg}; border-radius: 2px; padding: 0 2px;">$1</span>`)
  return out
}

function createRichTextRenderer(palette, urlMap = {}) {
  const renderer = new marked.Renderer()

  renderer.code = function (token, lang) {
    const { text } = unwrapCodeArg(token, lang)
    return renderCodeBlock(text, palette)
  }

  renderer.heading = function (token, level, raw) {
    let depth = 1
    let html = ''
    if (token && typeof token === 'object' && Array.isArray(token.tokens)) {
      depth = token.depth || 1
      html = this.parser.parseInline(token.tokens)
    } else {
      depth = level || 1
      html = typeof token === 'string' ? token : raw || ''
    }
    return renderHeading(depth, html, palette)
  }

  renderer.image = function (token, title, text) {
    let rawHref = (token && typeof token === 'object' ? token.href : token) || ''
    const alt = (token && typeof token === 'object' ? (token.text || token.title) : (text || title)) || '图片'
    const href = resolveImageUrl(rawHref, urlMap)

    return `<img src="${href}" alt="${escapeHtml(alt)}" style="display: block; max-width: 100%; height: auto; margin: 10px auto; border-radius: 8px; opacity: ${palette.imgOpacity};" />`
  }

  renderer.link = function (token, title, text) {
    let href = ''
    let content = ''
    let titleAttr = ''
    if (token && typeof token === 'object' && Array.isArray(token.tokens)) {
      href = token.href || ''
      content = this.parser.parseInline(token.tokens)
      titleAttr = token.title ? ` title="${escapeHtml(token.title)}"` : ''
    } else {
      href = token || ''
      content = text || href
      titleAttr = title ? ` title="${escapeHtml(title)}"` : ''
    }
    return `<a href="${href}"${titleAttr} style="color: ${palette.blue}; text-decoration: underline; text-underline-offset: 4px; font-weight: 500; word-break: break-all;">${content}</a>`
  }

  renderer.codespan = function (token) {
    const text = token && typeof token === 'object' ? token.text : token
    return `<code style="color: ${palette.pink}; background-color: ${palette.codeBg}; border-radius: 4px; padding: 2px 6px; font-size: 0.875em; font-weight: 500; font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;">${escapeHtml(text)}</code>`
  }

  renderer.strong = function (token) {
    const html = token && typeof token === 'object' && Array.isArray(token.tokens)
      ? this.parser.parseInline(token.tokens)
      : token
    return `<strong style="font-weight: 650; color: inherit;">${html}</strong>`
  }

  renderer.em = function (token) {
    const html = token && typeof token === 'object' && Array.isArray(token.tokens)
      ? this.parser.parseInline(token.tokens)
      : token
    return `<em style="color: ${palette.orange}; font-style: italic;">${html}</em>`
  }

  renderer.blockquote = function (token) {
    let body = token && typeof token === 'object' && Array.isArray(token.tokens)
      ? this.parser.parse(token.tokens)
      : String(token || '')

    // 检测 Callout 格式: > [!tip] 标题
    const match = body.match(/^\s*<p>\[!(\w+)\]\s*([^\n<]*)(?:<br\s*\/?>|\n|<\/p>)?/i)
    if (match) {
      const type = match[1].toLowerCase()
      const title = match[2].trim() || type.toUpperCase()
      const barColor = getCalloutColor(type, palette)
      body = body.replace(/^\s*<p>\[!\w+\]\s*[^\n<]*(?:<br\s*\/?>|\n)?/, '<p>')
      body = body.replace(/^<p>\s*<\/p>/, '')
      return `<blockquote style="position: relative; background-color: ${palette.quoteBg}; border-radius: 6px; padding: 10px 14px 10px 27px; margin: 1.25em 0; color: inherit; font-style: normal;"><span style="position: absolute; left: 8px; top: 10px; bottom: 10px; width: 3px; border-radius: 3px; background-color: ${barColor}; font-size: 0; line-height: 0; overflow: hidden;">&nbsp;</span><p style="font-weight: 650; margin: 0 0 6px; color: ${barColor};">${title}</p>${body}</blockquote>`
    }

    return `<blockquote style="position: relative; background-color: ${palette.quoteBg}; border-radius: 6px; padding: 10px 14px 10px 27px; margin: 1.25em 0; color: inherit; font-style: normal;"><span style="position: absolute; left: 8px; top: 10px; bottom: 10px; width: 3px; border-radius: 3px; background-color: ${palette.quoteBorder}; font-size: 0; line-height: 0; overflow: hidden;">&nbsp;</span>${body}</blockquote>`
  }

  renderer.hr = function () {
    return `<p style="margin: 24px 0; height: 1px; background: linear-gradient(to right, transparent, ${palette.hrGradient}, transparent); border: none; padding: 0; line-height: 0; font-size: 0;">&nbsp;</p>`
  }

  renderer.checkbox = function (token) {
    const checked = Boolean(token && typeof token === 'object' ? token.checked : token)
    if (checked) {
      return `<span style="display: inline-block; width: 16px; height: 16px; line-height: 16px; text-align: center; background-color: ${palette.green}; border-radius: 4px; vertical-align: middle; margin-right: 8px; color: #ffffff; font-size: 11px; font-weight: 900; box-sizing: border-box; text-decoration: none; flex-shrink: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">✓</span>`
    }
    return `<span style="display: inline-block; width: 16px; height: 16px; border: 1.5px solid ${palette.checkboxBorder}; border-radius: 4px; vertical-align: middle; margin-right: 8px; box-sizing: border-box; background: transparent; text-decoration: none; flex-shrink: 0;"></span>`
  }

  renderer.listitem = function (item) {
    const isTask = Boolean(item && item.task)
    const checked = Boolean(item && item.checked)

    if (isTask) {
      const checkboxToken = item.tokens ? item.tokens.find((t) => t.type === 'checkbox') : null
      const textTokens = item.tokens ? item.tokens.filter((t) => t.type !== 'checkbox') : []
      const chkHtml = checkboxToken ? this.checkbox(checkboxToken) : ''
      const textHtml = flattenParagraphs(this.parser.parse(textTokens))
      const textColor = checked ? palette.taskDoneColor : 'inherit'
      const textDecor = checked ? 'text-decoration: line-through;' : ''

      return `<div style="margin: 6px 0; line-height: 1.6; color: ${textColor}; ${textDecor}"><span style="vertical-align: middle;">${chkHtml}</span><span style="vertical-align: middle;">${textHtml}</span></div>`
    }
    const body = item && Array.isArray(item.tokens)
      ? this.parser.parse(item.tokens)
      : String(item || '')
    return `<li style="margin-bottom: 4px;">${body}</li>`
  }

  renderer.list = function (token) {
    const items = (token && token.items) || []
    const anyTask = items.some((item) => item.task)
    if (anyTask) {
      const body = items.map((item) => {
        return flattenParagraphs(this.listitem(item))
      }).join('')
      return `<div style="margin: 8px 0;">${body}</div>`
    }
    const tag = token && token.ordered ? 'ol' : 'ul'
    const body = items.map((item) => this.listitem(item)).join('')
    return `<${tag} style="padding-left: 1.5em; margin: 8px 0;">${body}</${tag}>`
  }

  renderer.table = function (token) {
    let headerCells = ''
    if (Array.isArray(token.header)) {
      for (const cell of token.header) {
        const content = this.parser.parseInline(cell.tokens)
        const align = cell.align ? `text-align: ${cell.align};` : 'text-align: left;'
        headerCells += `<th style="font-weight: 650; padding: 10px 14px; ${align} white-space: nowrap; word-break: keep-all; border: none;">${content}</th>`
      }
    }
    const headerHtml = `<thead style="background-color: ${palette.tableHeader};"><tr>${headerCells}</tr></thead>`

    let bodyHtml = ''
    if (Array.isArray(token.rows)) {
      for (let r = 0; r < token.rows.length; r++) {
        const row = token.rows[r]
        let rowCells = ''
        for (const cell of row) {
          const content = this.parser.parseInline(cell.tokens)
          const align = cell.align ? `text-align: ${cell.align};` : 'text-align: left;'
          rowCells += `<td style="padding: 10px 14px; ${align} white-space: nowrap; word-break: keep-all; border: none;">${content}</td>`
        }
        const rowBg = r % 2 === 1 ? `background-color: ${palette.tableZebra};` : ''
        bodyHtml += `<tr style="${rowBg}">${rowCells}</tr>`
      }
    }

    return `<table style="width: max-content; min-width: 100%; border-collapse: collapse; font-size: 13px; margin: 0; border: none; border-radius: 4px; overflow: hidden;">${headerHtml}<tbody>${bodyHtml}</tbody></table>`
  }

  return renderer
}

function isImageOnlyParagraph(token) {
  if (token.type !== 'paragraph' || !Array.isArray(token.tokens)) return false
  const meaningful = token.tokens.filter((item) => {
    if (item.type === 'image') return true
    if (item.type === 'text' || item.type === 'space') {
      return String(item.text || '').trim().length > 0
    }
    return true
  })
  return meaningful.length > 0 && meaningful.every((item) => item.type === 'image')
}

/**
 * 将 Markdown 切解为富文本块与原生图片块（完美融合高颜值排版与小程序原生 widthFix 图片展示）
 * - 自动合并相邻的 html block，减少小程序 <rich-text> 实例数量
 * - 支持 deferUnsignedLocalImages：未签发完成的本地图片先留空，避免发出 403 请求
 */
export function markdownToBlocks(markdown, urlMap = {}, options = {}) {
  if (!markdown) return []
  const isDark = Boolean(options.isDark)
  const deferUnsigned = Boolean(options.deferUnsignedLocalImages)
  const palette = getPalette(isDark)
  const preprocessed = preprocessMarkdownSyntax(markdown || '', palette)
  const tokens = marked.lexer(preprocessed)
  const renderer = createRichTextRenderer(palette, urlMap)

  const resolveBlockImage = (rawHref) => {
    const href = String(rawHref || '').trim()
    if (deferUnsigned && isLocalImageUri(href)) {
      const key = normalizeLocalImageUri(href)
      options.imageUris?.add(key)
      return urlMap[href] || urlMap[key] || ''
    }
    return resolveImageUrl(href, urlMap)
  }

  const rawBlocks = tokens.map((token) => {
    if (isImageOnlyParagraph(token)) {
      const images = token.tokens
        .filter((t) => t.type === 'image')
        .map((imgToken) => ({
          rawHref: imgToken.href,
          src: resolveBlockImage(imgToken.href),
          alt: imgToken.text || imgToken.title || '图片'
        }))
      return { type: 'images', images }
    }

    const rawHtml = marked.parser([token], { renderer })
    const html = rewriteHtmlImageSources(String(rawHtml), urlMap, options)
    if (token.type === 'table') {
      return { type: 'table', html }
    }
    if (token.type === 'hr') {
      return { type: 'hr' }
    }
    return { type: 'html', html }
  }).filter((block) => {
    if (block.type === 'images') return block.images.length > 0
    if (block.type === 'hr') return true
    const html = block.html || ''
    return html.replace(/<[^>]+>/g, '').trim().length > 0 || /<img /i.test(html) || /<table/i.test(html)
  })

  // 合并相邻的 html 块，大幅减少 <rich-text> 组件数量
  const merged = []
  for (const block of rawBlocks) {
    const prev = merged[merged.length - 1]
    if (block.type === 'html' && prev && prev.type === 'html') {
      prev.html += block.html
    } else {
      merged.push(block)
    }
  }
  return merged
}

/**
 * 仅对已解析的 blocks 注入签名图片 URL，避免重跑 marked.lexer / marked.parser
 */
export function applyImageUrlMapToBlocks(blocks, urlMap = {}) {
  if (!Array.isArray(blocks) || blocks.length === 0) return []
  if (!urlMap || Object.keys(urlMap).length === 0) return blocks

  return blocks.map((block) => {
    if (block.type === 'images') {
      const images = block.images.map((img) => {
        const key = img.rawHref || img.src
        const resolved = urlMap[key] || urlMap[normalizeLocalImageUri(key)]
        return resolved ? { ...img, src: resolved } : img
      })
      return { ...block, images }
    }
    if ((block.type === 'html' || block.type === 'table') && block.html && /<img\b/i.test(block.html)) {
      return { ...block, html: rewriteHtmlImageSources(block.html, urlMap) }
    }
    return block
  })
}

/**
 * 将 Markdown 内容解析为带完整内嵌样式的小程序可用 HTML
 */
export function renderMarkdownToHtml(markdown, urlMap = {}, options = {}) {
  const isDark = Boolean(options.isDark)
  const palette = getPalette(isDark)
  const preprocessed = preprocessMarkdownSyntax(markdown || '', palette)
  const renderer = createRichTextRenderer(palette, urlMap)
  const rawHtml = marked.parse(preprocessed, { renderer, async: false })
  return rewriteHtmlImageSources(String(rawHtml), urlMap)
}

export function collectMarkdownImageUris(markdown) {
  return extractLocalImageUris(markdown)
}
