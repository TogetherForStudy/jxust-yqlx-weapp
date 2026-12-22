/**
 * Vite 插件：处理微信小程序真机（尤其 Android 端）不支持正则表达式 Unicode 属性转义（\p{L}、\p{N} 等）的问题
 * 微信小程序 Android 端 JS 引擎缺少完整 ICU 支持，遇到 /[\p{L}\p{N}]/u 等语法会直接抛出 SyntaxError 并导致应用崩溃白屏
 */

const PUNCT = '!\"#$%&\'()*+,\\-./:;<=>?@\\[\\]^_`{|}~\\u2000-\\u206F\\u2E00-\\u2E7F\\u3000-\\u303F\\uFF00-\\uFFEF'
const OPEN_QUOTE = '\"\'(\\[{<\\u2018\\u201C\\u3008\\u300A\\u300C\\u300E\\u3010\\uFF08\\uFF3B\\uFF5B'
const ALPHA_NUM = 'a-zA-Z0-9\\u4e00-\\u9fa5'

const REPLACEMENTS = [
  [/\/(?!\/)[^\/\n]*\\p\{L\}\\p\{N\}[^\/\n]*\/u/g, `/[${ALPHA_NUM}]/`],
  [/\/\(\?!~\)\[\\s\\p\{P\}\\p\{S\}\]\/u/g, `/(?!~)[\\s${PUNCT}]/`],
  [/\/\(\?!~\)\[\\p\{P\}\\p\{S\}\]\/u/g, `/(?!~)[${PUNCT}]/`],
  [/\/\(\?:\[\^\\s\\p\{P\}\\p\{S\}\]\|~\)\/u/g, `/(?:[^\\s${PUNCT}]|~)/`],
  [/\/\[\\s\\p\{P\}\\p\{S\}\]\/u/g, `/[\\s${PUNCT}]/`],
  [/\/\[\^\\s\\p\{P\}\\p\{S\}\]\/u/g, `/[^\\s${PUNCT}]/`],
  [/\/\[\\p\{P\}\\p\{S\}\]\/u/g, `/[${PUNCT}]/`],
  [/\/\[\\p\{Pi\}\\p\{Ps\}["'\\]+\/u/g, `/[${OPEN_QUOTE}]/`]
]

export function sanitizeUnicodeRegex(code) {
  if (!code || !code.includes('\\p{')) return code
  let res = code
  for (const [pattern, replacement] of REPLACEMENTS) {
    res = res.replace(pattern, replacement)
  }
  return res
}

export default function markedCompatPlugin() {
  return {
    name: 'vite-plugin-marked-compat',
    enforce: 'post',
    transform(code, id) {
      if (id && id.includes('marked')) {
        return sanitizeUnicodeRegex(code)
      }
    },
    renderChunk(code) {
      return sanitizeUnicodeRegex(code)
    },
    generateBundle(_, bundle) {
      for (const file of Object.values(bundle)) {
        if (file.type === 'chunk' && file.code && file.code.includes('\\p{')) {
          file.code = sanitizeUnicodeRegex(file.code)
        }
      }
    }
  }
}
