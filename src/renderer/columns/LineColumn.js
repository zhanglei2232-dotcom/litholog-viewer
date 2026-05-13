export function renderLineColumn(ctx, { data, x, columnWidth, depthToY, minValue = 0, maxValue = 100, lineColor = '#dc2626', fillColor = null, isLog = false, dotStyle = 'filled' }) {
  if (!data || !data.length) return

  ctx.save()

  const sorted = [...data].sort((a, b) => a.depth - b.depth)

  const transform = v => isLog ? Math.log10(Math.max(1e-10, v)) : v
  const vMin = transform(minValue)
  const vMax = transform(maxValue)
  const toX = v => x + Math.min(1, Math.max(0, (transform(v) - vMin) / (vMax - vMin))) * columnWidth

  const firstY = depthToY(sorted[0].depth)
  const lastY = depthToY(sorted[sorted.length - 1].depth)

  ctx.beginPath()
  sorted.forEach((item, i) => {
    const px = toX(item.value)
    const py = depthToY(item.depth)
    i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)
  })

  if (fillColor) {
    ctx.lineTo(x, lastY)
    ctx.lineTo(x, firstY)
    ctx.closePath()
    ctx.fillStyle = fillColor
    ctx.fill()
  }

  ctx.strokeStyle = lineColor
  ctx.lineWidth = 1
  ctx.stroke()

  // 数据点
  sorted.forEach(item => {
    const px = toX(item.value)
    const py = depthToY(item.depth)
    ctx.beginPath()
    ctx.arc(px, py, 3, 0, Math.PI * 2)
    if (dotStyle === 'open') {
      ctx.strokeStyle = lineColor
      ctx.lineWidth = 1
      ctx.stroke()
    } else {
      ctx.fillStyle = lineColor
      ctx.fill()
    }
  })

  // border
  ctx.strokeStyle = '#333333'
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(Math.round(x) + 0.5, firstY)
  ctx.lineTo(Math.round(x) + 0.5, lastY)
  ctx.moveTo(Math.round(x + columnWidth) + 0.5, firstY)
  ctx.lineTo(Math.round(x + columnWidth) + 0.5, lastY)
  ctx.stroke()

  ctx.restore()
}
