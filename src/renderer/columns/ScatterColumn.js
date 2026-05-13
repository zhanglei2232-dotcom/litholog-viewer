export function renderScatterColumn(ctx, { data, x, columnWidth, depthToY, minValue = 0, maxValue = 100, barColor = '#29b6f6', maxBarWidth }) {
  if (!data || !data.length) return

  const range = maxValue - minValue || 1
  const effectiveBarWidth = maxBarWidth ?? columnWidth

  for (const item of data) {
    if (item.value == null || !isFinite(item.value)) continue
    const y1 = depthToY(item.depthFrom ?? item.depth)
    const y2 = depthToY(item.depthTo ?? item.depth)
    const barH = Math.max(2, Math.abs(y2 - y1))
    const ratio = Math.min(1, Math.max(0, (item.value - minValue) / range))
    const barW = ratio > 0 ? Math.max(3, ratio * effectiveBarWidth) : 0

    ctx.fillStyle = barColor
    ctx.fillRect(x, Math.min(y1, y2), barW, barH)
  }

  ctx.strokeStyle = '#333333'
  ctx.lineWidth = 1
  ctx.setLineDash([])
  const yTop = depthToY(data[0].depthFrom ?? data[0].depth)
  const yBot = depthToY(data[data.length - 1].depthTo ?? data[data.length - 1].depth)
  ctx.beginPath()
  ctx.moveTo(Math.round(x) + 0.5, yTop)
  ctx.lineTo(Math.round(x) + 0.5, yBot)
  ctx.moveTo(Math.round(x + columnWidth) + 0.5, yTop)
  ctx.lineTo(Math.round(x + columnWidth) + 0.5, yBot)
  ctx.stroke()
}
