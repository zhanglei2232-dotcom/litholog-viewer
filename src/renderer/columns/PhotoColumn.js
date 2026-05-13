// 镜下照片 / 野外照片列渲染
// 绘制模拟占位图（偏光镜下 / 野外露头风格）

function drawPlaceholder(ctx, x, y, w, h, description, isMicro) {
  ctx.save()
  ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip()

  ctx.fillStyle = isMicro ? '#e8e0d8' : '#d8d0c8'
  ctx.fillRect(x, y, w, h)

  let s = Math.abs((description || '').charCodeAt(0) || 1) * 31 + 7
  const rnd = () => { s = (s * 1664525 + 1013904223) & 0xffffffff; return (s >>> 0) / 0xffffffff }

  if (isMicro) {
    // 偏光镜下：圆形视野 + 晶粒纹理
    const cx = x + w / 2, cy = y + h / 2, r = Math.min(w, h) / 2 - 1
    ctx.save()
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.clip()
    ctx.fillStyle = '#c8b89a'; ctx.fillRect(x, y, w, h)
    for (let i = 0; i < 12; i++) {
      const px2 = cx + (rnd() - 0.5) * r * 1.8
      const py2 = cy + (rnd() - 0.5) * r * 1.8
      const rs = 2 + rnd() * 5
      const g = Math.floor(140 + rnd() * 80)
      ctx.fillStyle = `rgba(${g},${g - 10},${g - 20},0.7)`
      ctx.beginPath(); ctx.arc(px2, py2, rs, 0, Math.PI * 2); ctx.fill()
    }
    ctx.strokeStyle = 'rgba(180,160,120,0.4)'; ctx.lineWidth = 0.5
    for (let i = -r; i < r * 2; i += 4) {
      ctx.beginPath(); ctx.moveTo(cx - r + i, cy - r); ctx.lineTo(cx - r + i + r, cy + r); ctx.stroke()
    }
    ctx.restore()
    ctx.strokeStyle = '#888'; ctx.lineWidth = 0.8
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke()
  } else {
    // 野外露头：不规则色块 + 裂缝
    for (let i = 0; i < 8; i++) {
      const bx = x + rnd() * w, by = y + rnd() * h
      const bw = 4 + rnd() * w * 0.4, bh = 3 + rnd() * h * 0.3
      const g = Math.floor(120 + rnd() * 80)
      ctx.fillStyle = `rgba(${g},${g - 5},${g - 15},0.5)`
      ctx.fillRect(bx, by, bw, bh)
    }
    ctx.strokeStyle = 'rgba(80,60,40,0.4)'; ctx.lineWidth = 0.5
    for (let i = 0; i < 2; i++) {
      ctx.beginPath()
      ctx.moveTo(x + rnd() * w, y); ctx.lineTo(x + rnd() * w, y + h); ctx.stroke()
    }
  }

  ctx.strokeStyle = '#aaa'; ctx.lineWidth = 0.5
  ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1)
  ctx.restore()
}

export function renderPhotoColumn(ctx, { data, x, columnWidth, depthToY, isMicro = false, photoImages = [] }) {
  // 渲染占位图
  if (data && data.length) {
    for (const item of data) {
      const y1 = depthToY(item.depthFrom)
      const h = Math.max(4, depthToY(item.depthTo) - y1)
      if (h >= 6) drawPlaceholder(ctx, x + 1, y1 + 1, columnWidth - 2, h - 2, item.description, isMicro)
    }
  }

  // 渲染真实图片（覆盖在占位图之上）
  const filtered = photoImages.filter(img =>
    img.loaded && (isMicro ? img.type === 'micro' : img.type === 'field')
  )
  for (const img of filtered) {
    const y = depthToY(img.depth)
    const h = Math.min(columnWidth * 1.5, 100)
    ctx.drawImage(img.image, x + 1, y - h / 2, columnWidth - 2, h)
    // 边框
    ctx.strokeStyle = '#aaa'; ctx.lineWidth = 0.5
    ctx.strokeRect(x + 1, y - h / 2, columnWidth - 2, h)
  }
}

