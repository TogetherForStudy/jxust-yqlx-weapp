export const formatFileSize = (bytes) => {
  if (bytes === null || bytes === undefined || Number.isNaN(Number(bytes))) return '未知大小'
  const num = Number(bytes)
  if (num < 1024) return `${num} B`
  if (num < 1024 * 1024) return `${(num / 1024).toFixed(2)} KB`
  if (num < 1024 * 1024 * 1024) return `${(num / (1024 * 1024)).toFixed(2)} MB`
  return `${(num / (1024 * 1024 * 1024)).toFixed(2)} GB`
}

export const getFileVisual = (fileName = '') => {
  const clean = String(fileName || '').trim()
  const dotIdx = clean.lastIndexOf('.')
  const ext = dotIdx > 0 ? clean.slice(dotIdx + 1).toLowerCase() : ''

  if (ext === 'pdf') {
    return {
      icon: 'i-lucide-file-text',
      boxClass: 'bg-danger-soft text-danger',
      badgeClass: 'bg-danger-soft text-danger',
      label: 'PDF',
    }
  }
  if (['doc', 'docx', 'wps'].includes(ext)) {
    return {
      icon: 'i-lucide-file-text',
      boxClass: 'bg-brand-soft text-brand',
      badgeClass: 'bg-brand-soft text-brand',
      label: 'WORD',
    }
  }
  if (['ppt', 'pptx'].includes(ext)) {
    return {
      icon: 'i-lucide-presentation',
      boxClass: 'bg-warning-soft text-warning',
      badgeClass: 'bg-warning-soft text-warning',
      label: 'PPT',
    }
  }
  if (['xls', 'xlsx', 'csv'].includes(ext)) {
    return {
      icon: 'i-lucide-file-spreadsheet',
      boxClass: 'bg-success-soft text-success',
      badgeClass: 'bg-success-soft text-success',
      label: '表格',
    }
  }
  if (['zip', 'rar', '7z', 'tar', 'gz'].includes(ext)) {
    return {
      icon: 'i-lucide-file-archive',
      boxClass: 'bg-warning-soft text-warning',
      badgeClass: 'bg-warning-soft text-warning',
      label: '压缩包',
    }
  }
  if (['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp', 'heic'].includes(ext)) {
    return {
      icon: 'i-lucide-image',
      boxClass: 'bg-success-soft text-success',
      badgeClass: 'bg-success-soft text-success',
      label: '图片',
    }
  }
  if (['mp4', 'mov', 'mkv', 'avi', 'flv', 'webm'].includes(ext)) {
    return {
      icon: 'i-lucide-video',
      boxClass: 'bg-danger-soft text-danger',
      badgeClass: 'bg-danger-soft text-danger',
      label: '视频',
    }
  }
  if (['txt', 'md', '2do'].includes(ext)) {
    return {
      icon: 'i-lucide-file-text',
      boxClass: 'bg-surface-muted text-fg-muted',
      badgeClass: 'bg-surface-muted text-fg-muted',
      label: '文档',
    }
  }
  return {
    icon: 'i-lucide-file',
    boxClass: 'bg-brand-soft text-brand',
    badgeClass: 'bg-surface-muted text-fg-muted',
    label: ext ? ext.toUpperCase().slice(0, 6) : '资料',
  }
}

export const splitMaterialTags = (tags) => {
  if (!tags) return []
  return String(tags)
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean)
}
