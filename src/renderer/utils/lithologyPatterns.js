// 标准地质岩性花纹绘制库（参考杨坝图行业标准）

function hLines(ctx, x, y, w, h, gap = 3, lw = 0.6) {
  ctx.save()
  ctx.strokeStyle = '#333'
  ctx.lineWidth = lw
  for (let cy = y + gap; cy < y + h; cy += gap) {
    ctx.beginPath(); ctx.moveTo(x, cy); ctx.lineTo(x + w, cy); ctx.stroke()
  }
  ctx.restore()
}

function diagLines(ctx, x, y, w, h, gap = 5, lw = 0.6) {
  ctx.save()
  ctx.strokeStyle = '#333'
  ctx.lineWidth = lw
  ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip()
  const span = w + h
  for (let i = -h; i < span; i += gap) {
    ctx.beginPath()
    ctx.moveTo(x + i, y + h)
    ctx.lineTo(x + i + h, y)
    ctx.stroke()
  }
  ctx.restore()
}

function dots(ctx, x, y, w, h, gapX = 5, gapY = 5, r = 1.2) {
  ctx.save()
  ctx.fillStyle = '#555'
  for (let cy = y + gapY; cy < y + h; cy += gapY)
    for (let cx = x + gapX / 2; cx < x + w; cx += gapX) {
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill()
    }
  ctx.restore()
}

function smallDots(ctx, x, y, w, h) { dots(ctx, x, y, w, h, 4, 4, 0.8) }

function archLines(ctx, x, y, w, h, gap = 7) {
  ctx.save()
  ctx.strokeStyle = '#333'
  ctx.lineWidth = 0.7
  ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip()
  for (let cy = y + gap; cy < y + h; cy += gap) {
    ctx.beginPath()
    for (let cx = x; cx < x + w; cx += 8) {
      ctx.moveTo(cx, cy)
      ctx.quadraticCurveTo(cx + 4, cy - 5, cx + 8, cy)
    }
    ctx.stroke()
  }
  ctx.restore()
}

function gravel(ctx, x, y, w, h) {
  ctx.save()
  ctx.strokeStyle = '#444'
  ctx.lineWidth = 0.8
  let s = 7
  const rnd = () => { s = (s * 1664525 + 1013904223) & 0xffffffff; return (s >>> 0) / 0xffffffff }
  for (let cy = y + 8; cy < y + h; cy += 10)
    for (let cx = x + 6; cx < x + w; cx += 11) {
      ctx.beginPath()
      ctx.ellipse(cx + rnd() * 3 - 1.5, cy + rnd() * 3 - 1.5, 3 + rnd() * 2, 2 + rnd() * 1.5, rnd() * Math.PI, 0, Math.PI * 2)
      ctx.stroke()
    }
  ctx.restore()
}

function diamonds(ctx, x, y, w, h, gapX = 8, gapY = 7) {
  ctx.save()
  ctx.strokeStyle = '#333'
  ctx.lineWidth = 0.6
  for (let cy = y + gapY; cy < y + h; cy += gapY)
    for (let cx = x + gapX / 2; cx < x + w; cx += gapX) {
      const s = 2.5
      ctx.beginPath()
      ctx.moveTo(cx, cy - s); ctx.lineTo(cx + s, cy)
      ctx.lineTo(cx, cy + s); ctx.lineTo(cx - s, cy)
      ctx.closePath(); ctx.stroke()
    }
  ctx.restore()
}

function siText(ctx, x, y, w, h) {
  ctx.save()
  ctx.fillStyle = '#333'
  ctx.font = `bold ${Math.min(9, w * 0.4)}px sans-serif`
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
  for (let cy = y + 9; cy < y + h; cy += 11)
    ctx.fillText('Si', x + w / 2, cy)
  ctx.restore()
}

function cText(ctx, x, y, w, h) {
  ctx.save()
  ctx.fillStyle = '#333'
  ctx.font = `${Math.min(8, w * 0.35)}px serif`
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
  for (let cy = y + 8; cy < y + h; cy += 10) {
    ctx.fillText('C', x + w * 0.3, cy)
    ctx.fillText('C', x + w * 0.7, cy)
  }
  ctx.restore()
}

function sText(ctx, x, y, w, h) {
  ctx.save()
  ctx.fillStyle = '#333'
  ctx.font = `italic ${Math.min(8, w * 0.35)}px serif`
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
  for (let cy = y + 8; cy < y + h; cy += 10)
    ctx.fillText('S', x + w / 2, cy)
  ctx.restore()
}

// ── 岩性花纹映射 ─────────────────────────────────────────

export const LITHOLOGY_PATTERNS = {

  // ── 页岩 / 泥岩类（密水平线）──
  '页岩':         (c,x,y,w,h) => hLines(c,x,y,w,h,3),
  '泥岩':         (c,x,y,w,h) => hLines(c,x,y,w,h,3),
  '碳质页岩':     (c,x,y,w,h) => { hLines(c,x,y,w,h,3); cText(c,x,y,w,h) },
  '泥灰岩':       (c,x,y,w,h) => hLines(c,x,y,w,h,3),
  '泥云岩':       (c,x,y,w,h) => { hLines(c,x,y,w,h,4); diagLines(c,x,y,w,h,8,0.4) },
  '云泥岩':       (c,x,y,w,h) => { hLines(c,x,y,w,h,4); diagLines(c,x,y,w,h,8,0.4) },
  '粉砂质泥岩':   (c,x,y,w,h) => { hLines(c,x,y,w,h,4); smallDots(c,x,y,w,h) },
  '砂质泥岩':     (c,x,y,w,h) => { hLines(c,x,y,w,h,4); dots(c,x,y,w,h,7,7,1) },

  // ── 白云岩类（密斜线）──
  '白云岩':           (c,x,y,w,h) => diagLines(c,x,y,w,h,5),
  '泥晶白云岩':       (c,x,y,w,h) => diagLines(c,x,y,w,h,5),
  '微晶白云岩':       (c,x,y,w,h) => diagLines(c,x,y,w,h,5),
  '粉晶白云岩':       (c,x,y,w,h) => diagLines(c,x,y,w,h,6),
  '细晶白云岩':       (c,x,y,w,h) => diagLines(c,x,y,w,h,7),
  '白云质砂屑灰岩':   (c,x,y,w,h) => { diagLines(c,x,y,w,h,5); smallDots(c,x,y,w,h) },
  '白云质砾岩':       (c,x,y,w,h) => { diagLines(c,x,y,w,h,5); gravel(c,x,y,w,h) },
  '砂质白云岩':       (c,x,y,w,h) => { diagLines(c,x,y,w,h,5); dots(c,x,y,w,h,7,7,1.2) },
  '砂屑白云岩':       (c,x,y,w,h) => { diagLines(c,x,y,w,h,5); dots(c,x,y,w,h,7,7,1.2) },
  '含砂屑白云岩':     (c,x,y,w,h) => { diagLines(c,x,y,w,h,5); dots(c,x,y,w,h,9,9,1) },
  '砾屑白云岩':       (c,x,y,w,h) => { diagLines(c,x,y,w,h,5); gravel(c,x,y,w,h) },
  '硅质白云岩':       (c,x,y,w,h) => { diagLines(c,x,y,w,h,5); siText(c,x,y,w,h) },
  '白云质砂层灰岩':   (c,x,y,w,h) => { hLines(c,x,y,w,h,4); diagLines(c,x,y,w,h,8,0.4) },
  '粉一细晶白云岩':   (c,x,y,w,h) => { diagLines(c,x,y,w,h,6); diamonds(c,x,y,w,h) },
  '微一粉晶白云岩':   (c,x,y,w,h) => diagLines(c,x,y,w,h,5),
  '葡萄状白云岩':     (c,x,y,w,h) => { diagLines(c,x,y,w,h,6); archLines(c,x,y,w,h,9) },
  '微晶葡萄状云岩':   (c,x,y,w,h) => { diagLines(c,x,y,w,h,5); archLines(c,x,y,w,h,9) },
  '砂屑砂质白云岩':   (c,x,y,w,h) => { diagLines(c,x,y,w,h,5); dots(c,x,y,w,h,6,6,1) },
  '砂层砂质白云岩':   (c,x,y,w,h) => { diagLines(c,x,y,w,h,5); dots(c,x,y,w,h,6,6,1) },

  // ── 藻云岩类（弧形 + 斜线）──
  '藻云岩':           (c,x,y,w,h) => { diagLines(c,x,y,w,h,5); archLines(c,x,y,w,h,7) },
  '微晶藻云岩':       (c,x,y,w,h) => { diagLines(c,x,y,w,h,5); archLines(c,x,y,w,h,7) },
  '藻纹层白云岩':     (c,x,y,w,h) => { hLines(c,x,y,w,h,3); archLines(c,x,y,w,h,7) },
  '纹层状藻云岩':     (c,x,y,w,h) => { hLines(c,x,y,w,h,3); archLines(c,x,y,w,h,7) },
  '藻纹层微晶白云岩': (c,x,y,w,h) => { diagLines(c,x,y,w,h,5); archLines(c,x,y,w,h,9) },
  '藻砾屑白云岩':     (c,x,y,w,h) => { archLines(c,x,y,w,h,7); gravel(c,x,y,w,h) },

  // ── 灰岩类（水平线）──
  '灰岩':         (c,x,y,w,h) => hLines(c,x,y,w,h,3),
  '泥晶灰岩':     (c,x,y,w,h) => hLines(c,x,y,w,h,3),
  '砂屑灰岩':     (c,x,y,w,h) => { hLines(c,x,y,w,h,3); smallDots(c,x,y,w,h) },

  // ── 砂岩类（点阵）──
  '砂岩':             (c,x,y,w,h) => dots(c,x,y,w,h,5,5,1.2),
  '细砂岩':           (c,x,y,w,h) => dots(c,x,y,w,h,4,4,1),
  '细(粒)砂岩':       (c,x,y,w,h) => dots(c,x,y,w,h,4,4,1),
  '粉砂岩':           (c,x,y,w,h) => smallDots(c,x,y,w,h),
  '泥质粉砂岩':       (c,x,y,w,h) => { hLines(c,x,y,w,h,5); smallDots(c,x,y,w,h) },
  '泥质细砂岩':       (c,x,y,w,h) => { hLines(c,x,y,w,h,5); dots(c,x,y,w,h,4,4,1) },
  '石英(细)砂岩':     (c,x,y,w,h) => dots(c,x,y,w,h,4,4,1),
  '石英细砂岩':       (c,x,y,w,h) => dots(c,x,y,w,h,4,4,1),
  '含砾细砂岩':       (c,x,y,w,h) => { dots(c,x,y,w,h,4,4,1); gravel(c,x,y,w,h) },
  '含砾砂岩':         (c,x,y,w,h) => { dots(c,x,y,w,h,5,5,1.2); gravel(c,x,y,w,h) },
  '砂质砾岩':         (c,x,y,w,h) => { dots(c,x,y,w,h,5,5,1.2); gravel(c,x,y,w,h) },
  '含黄铁矿石英砂岩': (c,x,y,w,h) => { dots(c,x,y,w,h,4,4,1); sText(c,x,y,w,h) },
  '(细粒)石英岩':     (c,x,y,w,h) => dots(c,x,y,w,h,4,4,1),

  // ── 硅质岩 ──
  '硅质岩':       (c,x,y,w,h) => { hLines(c,x,y,w,h,4); siText(c,x,y,w,h) },
  '硅质条带':     (c,x,y,w,h) => { diagLines(c,x,y,w,h,5); siText(c,x,y,w,h) },
}

export function getLithologyPattern(name) {
  if (!name) return null
  if (LITHOLOGY_PATTERNS[name]) return LITHOLOGY_PATTERNS[name]
  let best = null, bestLen = 0
  for (const key of Object.keys(LITHOLOGY_PATTERNS)) {
    if (name.includes(key) && key.length > bestLen) {
      best = LITHOLOGY_PATTERNS[key]; bestLen = key.length
    }
  }
  return best
}
