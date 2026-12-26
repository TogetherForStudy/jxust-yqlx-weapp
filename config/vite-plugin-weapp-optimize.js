import { createRequire } from 'node:module'
import { dirname } from 'node:path'

const require = createRequire(import.meta.url)

const ICON_COMMON_DECLS = new Set([
  'display:inline-block',
  'width:1em',
  'height:1em',
  'background-color:currentColor',
  '-webkit-mask-image:var(--svg)',
  'mask-image:var(--svg)',
  '-webkit-mask-repeat:no-repeat',
  'mask-repeat:no-repeat',
  '-webkit-mask-size:100% 100%',
  'mask-size:100% 100%',
])

const ICON_COMMON_BLOCK = [
  'display:inline-block',
  'width:1em',
  'height:1em',
  'background-color:currentColor',
  '-webkit-mask-image:var(--svg)',
  'mask-image:var(--svg)',
  '-webkit-mask-repeat:no-repeat',
  'mask-repeat:no-repeat',
  '-webkit-mask-size:100% 100%',
  'mask-size:100% 100%',
].join(';')

const ICON_RULE_RE = /\.(i-lucide-[a-zA-Z0-9_-]+)\s*\{([^{}]+)\}/g
const MARKED_MODULE_RE = /node_modules[\\/]marked[\\/]/
const SELECTOR_GROUP_SIZE = 40

function normalizeDecl(decl) {
  const colonIdx = decl.indexOf(':')
  if (colonIdx === -1) return ''
  const prop = decl.slice(0, colonIdx).trim().toLowerCase()
  const val = decl.slice(colonIdx + 1).trim().replace(/\s+/g, ' ')
  if (!prop || !val) return ''
  if (prop === 'background-color' && val.toLowerCase() === 'currentcolor') {
    return 'background-color:currentColor'
  }
  return `${prop}:${val}`
}

function splitDeclarations(body) {
  const decls = []
  let current = ''
  let quote = ''
  let parenDepth = 0

  for (let i = 0; i < body.length; i += 1) {
    const ch = body[i]
    if (quote) {
      current += ch
      if (ch === '\\' && i + 1 < body.length) {
        current += body[i + 1]
        i += 1
      } else if (ch === quote) {
        quote = ''
      }
      continue
    }
    if (ch === '"' || ch === "'") {
      quote = ch
      current += ch
      continue
    }
    if (ch === '(') {
      parenDepth += 1
      current += ch
      continue
    }
    if (ch === ')') {
      parenDepth = Math.max(0, parenDepth - 1)
      current += ch
      continue
    }
    if (ch === ';' && parenDepth === 0) {
      if (current.trim()) decls.push(current.trim())
      current = ''
      continue
    }
    current += ch
  }

  if (current.trim()) decls.push(current.trim())
  return decls
}

function deduplicateLucideIcons(css) {
  if (!css || !css.includes('.i-lucide-')) return css

  const matchedSelectors = []
  const seenSelectors = new Set()

  const rewritten = css.replace(ICON_RULE_RE, (fullMatch, className, body) => {
    const decls = splitDeclarations(body)
    if (decls.length !== ICON_COMMON_DECLS.size + 1) return fullMatch

    let svgDecl = ''
    let commonCount = 0

    for (const rawDecl of decls) {
      const normalized = normalizeDecl(rawDecl)
      if (!normalized) return fullMatch
      if (normalized.startsWith('--svg:')) {
        if (svgDecl) return fullMatch
        svgDecl = rawDecl.trim()
      } else if (ICON_COMMON_DECLS.has(normalized)) {
        commonCount += 1
      } else {
        return fullMatch
      }
    }

    if (commonCount !== ICON_COMMON_DECLS.size || !svgDecl) return fullMatch

    const selector = `.${className}`
    if (!seenSelectors.has(selector)) {
      seenSelectors.add(selector)
      matchedSelectors.push(selector)
    }

    return `${selector}{${svgDecl}}`
  })

  if (matchedSelectors.length === 0) return css

  const groupedRules = []
  for (let i = 0; i < matchedSelectors.length; i += SELECTOR_GROUP_SIZE) {
    const group = matchedSelectors.slice(i, i + SELECTOR_GROUP_SIZE)
    groupedRules.push(`${group.join(',')}{${ICON_COMMON_BLOCK}}`)
  }

  return `${groupedRules.join('\n')}\n${rewritten}`
}

let cachedEsbuild = undefined
function loadEsbuild() {
  if (cachedEsbuild !== undefined) return cachedEsbuild
  try {
    const vitePkgPath = require.resolve('vite/package.json')
    const viteDir = dirname(vitePkgPath)
    const esbuildPath = require.resolve('esbuild', { paths: [viteDir] })
    cachedEsbuild = require(esbuildPath)
  } catch (err) {
    console.warn('[vite-plugin-weapp-optimize] Failed to resolve esbuild, skipping WXSS minification:', err?.message || err)
    cachedEsbuild = null
  }
  return cachedEsbuild
}

function minifyWxss(css, fileName) {
  const esbuild = loadEsbuild()
  if (!esbuild) return css
  try {
    const result = esbuild.transformSync(css, { loader: 'css', minify: true })
    if (result.warnings && result.warnings.length > 0) {
      console.warn(`[vite-plugin-weapp-optimize] CSS warnings in ${fileName}:`, result.warnings.length)
    }
    return result.code
  } catch (err) {
    console.warn(`[vite-plugin-weapp-optimize] Failed to minify ${fileName}:`, err?.message || err)
    return css
  }
}

export default function weappOptimizePlugin() {
  return {
    name: 'vite-plugin-weapp-optimize',
    enforce: 'post',
    config(userConfig) {
      const output = userConfig?.build?.rollupOptions?.output
      if (!output || Array.isArray(output)) return

      const origManualChunks = output.manualChunks
      if (typeof origManualChunks !== 'function') return

      return {
        build: {
          rollupOptions: {
            output: {
              manualChunks(id, meta) {
                if (MARKED_MODULE_RE.test(id)) {
                  return undefined
                }
                return origManualChunks(id, meta)
              },
            },
          },
        },
      }
    },
    generateBundle: {
      order: 'post',
      handler(_, bundle) {
        const isProd = process.env.NODE_ENV !== 'development'

        for (const fileName of Object.keys(bundle)) {
          if (!fileName.endsWith('.wxss')) continue
          const chunk = bundle[fileName]
          if (!chunk || chunk.type !== 'asset') continue

          const rawSource = typeof chunk.source === 'string'
            ? chunk.source
            : Buffer.from(chunk.source).toString('utf8')

          let nextSource = deduplicateLucideIcons(rawSource)
          // 还原用于跳过 pxtransform / px2rpx 的大写 PX 为标准小写 px，确保各端 WXSS 解析一致
          nextSource = nextSource.replace(/(\d+(?:\.\d+)?)PX\b/g, '$1px')
          if (isProd) {
            nextSource = minifyWxss(nextSource, fileName)
          }

          chunk.source = nextSource
        }
      },
    },
  }
}
