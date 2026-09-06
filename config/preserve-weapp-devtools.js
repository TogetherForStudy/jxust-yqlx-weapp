const fs = require('fs')
const path = require('path')

const KEEP_FILES = [
  'app.json',
  'project.config.json',
  'project.private.config.json'
]

const readJson = (file) => {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'))
  } catch {
    return null
  }
}

const writeJson = (file, data) => {
  fs.writeFileSync(file, `${JSON.stringify(data, null, 2)}\n`)
}

const patchEmptyDirectory = (original, handler) => {
  for (const entry of Object.values(require.cache)) {
    const exported = entry && entry.exports
    if (!exported || typeof exported !== 'object') continue
    const descriptor = Object.getOwnPropertyDescriptor(exported, 'emptyDirectory')
    if (descriptor && descriptor.writable && descriptor.value === original) {
      exported.emptyDirectory = handler
      return true
    }
  }
  return false
}

module.exports = (ctx) => {
  const distDir = path.join(ctx.paths.appPath, (ctx.initialConfig && ctx.initialConfig.outputRoot) || 'dist')
  let prevProjectConfig = readJson(path.join(distDir, 'project.config.json'))
  const originalEmpty = ctx.helper.emptyDirectory.bind(ctx.helper)

  patchEmptyDirectory(ctx.helper.emptyDirectory, (dirPath, opts = { excludes: [] }) => {
    const outputPath = ctx.paths.outputPath
    const isOutputRoot = outputPath && path.resolve(dirPath) === path.resolve(outputPath)
    const backups = new Map()

    if (isOutputRoot) {
      prevProjectConfig = readJson(path.join(dirPath, 'project.config.json')) || prevProjectConfig
      KEEP_FILES.forEach((name) => {
        const file = path.join(dirPath, name)
        if (fs.existsSync(file) && fs.statSync(file).isFile()) {
          backups.set(name, fs.readFileSync(file))
        }
      })
    }

    originalEmpty(dirPath, opts)

    backups.forEach((content, name) => {
      fs.writeFileSync(path.join(dirPath, name), content)
    })
  })

  ctx.modifyRunnerOpts(({ opts }) => {
    opts.output = Object.assign({}, opts.output, { clean: false })
  })

  ctx.onBuildComplete(() => {
    const distConfigPath = path.join(ctx.paths.outputPath, 'project.config.json')
    const generated = readJson(distConfigPath)
    if (generated && prevProjectConfig) {
      const appid = generated.appid && generated.appid !== 'touristappid'
        ? generated.appid
        : prevProjectConfig.appid || generated.appid

      writeJson(distConfigPath, {
        ...prevProjectConfig,
        ...generated,
        appid,
        setting: {
          ...(prevProjectConfig.setting || {}),
          ...(generated.setting || {})
        }
      })
    }

    const distPrivate = path.join(ctx.paths.outputPath, 'project.private.config.json')
    const rootPrivate = path.join(ctx.paths.appPath, 'project.private.config.json')
    if (!fs.existsSync(distPrivate) && fs.existsSync(rootPrivate)) {
      fs.copyFileSync(rootPrivate, distPrivate)
    }
  })
}
