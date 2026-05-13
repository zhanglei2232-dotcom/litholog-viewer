import { wrapText } from '../utils/wrapText.js'

const FACIES_COLORS = {
  '碳酸盐岩台地': '#e8f4f8',
  '陆表海':       '#f8e8e8',
  '混积台地':     '#f8f4e8',
  '滨岸':         '#e8f8e8',
  '陆棚':         '#f0e8f8',
}

export function renderFaciesColumn(ctx, { data, x, columnWidth, depthToY, minDepth, maxDepth }) {
  if (!data || !data.length) return

  // merge adjacent same-description
  const merged = []
  for (const item of data) {
    const prev = merged[merged.length - 1]
    if (prev && prev.description === item.description && Math.abs(prev.depthTo - item.depthFrom) < 0.01) {
      prev.depthTo = item.depthTo
    } else {
      merged.push({ ...item })
    }
  }

  ctx.font = '12px "Microsoft YaHei", "PingFang SC", Arial, sans-serif'

  for (const item of merged) {
    const y1 = depthToY(item.depthFrom)
    const y2 = depthToY(item.depthTo)
    const h = Math.max(1, y2 - y1)

    // background
    const bgColor = FACIES_COLORS[item.description]
    if (bgColor) {
      ctx.fillStyle = bgColor
      ctx.fillRect(x, y1, columnWidth, h)
    }

    ctx.strokeStyle = '#333333'
    ctx.lineWidth = 1
    ctx.strokeRect(Math.round(x) + 0.5, Math.round(y1) + 0.5, columnWidth, h)

    if (h > 8 && item.description) {
      ctx.save()
      ctx.beginPath()
      ctx.rect(x, y1, columnWidth, h)
      ctx.clip()
      ctx.fillStyle = '#000'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      const FONT = '"Microsoft YaHei", "PingFang SC", Arial, sans-serif'
      const fontSize = Math.min(12, columnWidth - 2)
      const chars = item.description.split('')
      ctx.font = `${fontSize}px ${FONT}`
      const m = ctx.measureText('中')
      const charH = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent
      const step = charH * 1.3
      const totalH = chars.length * step
      if (totalH <= h) {
        let startY = y1 + h / 2 - totalH / 2 + step / 2
        chars.forEach(ch => { ctx.fillText(ch, x + columnWidth / 2, startY); startY += step })
      } else {
        const hFontSize = Math.min(12, Math.max(6, h - 2))
        ctx.font = `${hFontSize}px ${FONT}`
        ctx.fillText(item.description, x + columnWidth / 2, y1 + h / 2)
      }
      ctx.restore()
    }
  }

  // outer border
  ctx.strokeStyle = '#333333'
  ctx.lineWidth = 1
  ctx.strokeRect(Math.round(x) + 0.5, Math.round(depthToY(minDepth)) + 0.5, columnWidth, depthToY(maxDepth) - depthToY(minDepth))
}
