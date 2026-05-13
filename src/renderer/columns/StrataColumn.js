import { wrapText } from '../utils/wrapText.js'

const FONT = '"Microsoft YaHei", "PingFang SC", Arial, sans-serif'
const VERTICAL_KEYS = new Set(['system', 'epoch', 'group', 'section'])

export function renderStrataColumn(ctx, { data, x, columnWidth, depthToY, minDepth, maxDepth, colKey }) {
  if (!data || !data.length) return

  const merged = []
  for (const item of data) {
    const prev = merged[merged.length - 1]
    if (prev && prev.description === item.description && Math.abs(prev.depthTo - item.depthFrom) < 0.01) {
      prev.depthTo = item.depthTo
    } else {
      merged.push({ ...item })
    }
  }

  ctx.strokeStyle = '#333333'
  ctx.lineWidth = 1
  const vertical = VERTICAL_KEYS.has(colKey)

  for (const item of merged) {
    const y1 = depthToY(item.depthFrom)
    const y2 = depthToY(item.depthTo)
    const h = Math.max(1, y2 - y1)

    ctx.strokeRect(Math.round(x) + 0.5, Math.round(y1) + 0.5, columnWidth, h)

    if (h > 8 && item.description) {
      ctx.save()
      ctx.beginPath()
      ctx.rect(x, y1, columnWidth, h)
      ctx.clip()
      ctx.fillStyle = '#111'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      if (vertical) {
        const fontSize = Math.min(12, columnWidth - 2)
        const chars = item.description.split('')
        ctx.font = `${fontSize}px ${FONT}`
        const m = ctx.measureText('中')
        const charH = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent
        const step = charH * 1.3
        const totalH = chars.length * step
        if (totalH <= h) {
          // 竖排
          let startY = y1 + h / 2 - totalH / 2 + step / 2
          chars.forEach(ch => { ctx.fillText(ch, x + columnWidth / 2, startY); startY += step })
        } else {
          // 格子太小，改横排，字号自适应
          const hFontSize = Math.min(12, Math.max(6, h - 2))
          ctx.font = `${hFontSize}px ${FONT}`
          ctx.fillText(item.description, x + columnWidth / 2, y1 + h / 2)
        }
      } else {
        const lines = wrapText(ctx, item.description, columnWidth - 4)
        const maxFontSize = Math.min(12, Math.max(6, h / lines.length - 2))
        ctx.font = `${maxFontSize}px ${FONT}`
        const lineH = maxFontSize + 1
        lines.forEach((line, i) => {
          ctx.fillText(line, x + columnWidth / 2, y1 + h / 2 + (i - (lines.length - 1) / 2) * lineH)
        })
      }
      ctx.restore()
    }
  }

  const yTop = depthToY(minDepth)
  const yBottom = depthToY(maxDepth)
  ctx.strokeStyle = '#333333'
  ctx.lineWidth = 1
  ctx.strokeRect(Math.round(x) + 0.5, Math.round(yTop) + 0.5, columnWidth, yBottom - yTop)
}
