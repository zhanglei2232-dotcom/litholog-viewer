import { drawLithologyPattern, getLithologyBgColor } from '../utils/lithologyColor.js'
import { getLithologyPattern } from '../utils/lithologyPatterns.js'

export function renderLithologyColumn(ctx, { data, x, columnWidth, depthToY }) {
  if (!data || !data.length) return

  for (const item of data) {
    const y1 = depthToY(item.depthFrom)
    const y2 = depthToY(item.depthTo)
    const h = Math.max(1, y2 - y1)

    const patternFn = getLithologyPattern(item.description)
    if (patternFn) {
      ctx.fillStyle = getLithologyBgColor(item.description)
      ctx.fillRect(x, y1, columnWidth, h)
      ctx.save()
      ctx.beginPath()
      ctx.rect(x, y1, columnWidth, h)
      ctx.clip()
      patternFn(ctx, x, y1, columnWidth, h)
      ctx.restore()
    } else {
      drawLithologyPattern(ctx, x, y1, columnWidth, h, item.description)
    }

    ctx.strokeStyle = '#333333'
    ctx.lineWidth = 1
    ctx.strokeRect(Math.round(x) + 0.5, Math.round(y1) + 0.5, columnWidth, h)

    if (item.color) {
      ctx.fillStyle = item.color
      ctx.fillRect(x + columnWidth + 2, y1, 4, h)
    }
  }
}
