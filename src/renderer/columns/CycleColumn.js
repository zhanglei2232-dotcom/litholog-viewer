export function renderCycleColumn(ctx, { data, x, columnWidth, depthToY }) {
  if (!data || !data.length) return

  for (const item of data) {
    const y1 = depthToY(item.depthFrom)
    const y2 = depthToY(item.depthTo)
    const cx = x + columnWidth / 2
    const isNormal = item.description === '正旋回'

    // 渐变：正旋回绿色（宽头顶部深，尖底部浅），反旋回红色（尖顶部浅，宽头底部深）
    const grad = ctx.createLinearGradient(0, y1, 0, y2)
    if (isNormal) {
      grad.addColorStop(0, '#00c853')
      grad.addColorStop(1, '#ccf5e0')
    } else {
      grad.addColorStop(0, '#ffcdd2')
      grad.addColorStop(1, '#e53935')
    }

    ctx.beginPath()
    if (isNormal) {
      // 宽头在上(y1)，尖在下(y2)
      ctx.moveTo(x + 2, y1)
      ctx.lineTo(x + columnWidth - 2, y1)
      ctx.lineTo(cx, y2)
    } else {
      // 尖在上(y1)，宽头在下(y2)
      ctx.moveTo(cx, y1)
      ctx.lineTo(x + 2, y2)
      ctx.lineTo(x + columnWidth - 2, y2)
    }
    ctx.closePath()

    ctx.fillStyle = grad
    ctx.fill()
    ctx.strokeStyle = isNormal ? '#00a040' : '#c62828'
    ctx.lineWidth = 1
    ctx.stroke()
  }
}
