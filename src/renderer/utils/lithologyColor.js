// 岩性背景色（参考行业标准配色）
export const LITHOLOGY_BG_COLORS = {
  // 泥岩/页岩类 — 紫灰色
  '页岩':       '#c8b4d2', '泥岩':       '#c8b4d2', '碳质页岩':   '#8a7a8a',
  '泥灰岩':     '#c8b4d2', '粉砂质泥岩': '#c8a882', '砂质泥岩':   '#c8a882',
  '泥云岩':     '#b8a8c8', '云泥岩':     '#b8a8c8',

  // 白云岩类 — 灰色/浅灰
  '白云岩':         '#c8c8c8', '泥晶白云岩':   '#b0c4de', '微晶白云岩':   '#b8c8d8',
  '粉晶白云岩':     '#c0c8d0', '细晶白云岩':   '#c8d0d8', '砂质白云岩':   '#d0c8b0',
  '砂屑白云岩':     '#d0c8b0', '含砂屑白云岩': '#ffe4b5', '砾屑白云岩':   '#d4a058',
  '硅质白云岩':     '#d8d0c0', '白云质砾岩':   '#d4a058', '葡萄状白云岩': '#c0d0c0',
  '微晶葡萄状云岩': '#c0d0c0', '粉一细晶白云岩':'#c8d0d8', '微一粉晶白云岩':'#b8c8d8',
  '白云质砂屑灰岩': '#c8c8c8', '白云质砂层灰岩':'#c8c8c8',
  '砂屑砂质白云岩': '#d0c8b0', '砂层砂质白云岩':'#d0c8b0',

  // 藻云岩类 — 浅绿
  '藻云岩':           '#a8d8a8', '微晶藻云岩':       '#90c890',
  '藻纹层白云岩':     '#90ee90', '纹层状藻云岩':     '#f5deb3',
  '藻纹层微晶白云岩': '#a0d0a0', '藻砾屑白云岩':     '#a0c890',

  // 灰岩类 — 深灰/绿灰
  '灰岩':     '#a8d8a8', '泥晶灰岩': '#a8d8a8', '砂屑灰岩': '#b0c8a0',

  // 砂岩类 — 黄色
  '砂岩':         '#f5e090', '细砂岩':       '#f0dc80', '细(粒)砂岩':   '#f0dc80',
  '粉砂岩':       '#f8eeaa', '泥质粉砂岩':   '#e8d890', '泥质细砂岩':   '#e8d890',
  '石英细砂岩':   '#f0dc80', '石英(细)砂岩': '#f0dc80', '含砾细砂岩':   '#e8c860',
  '含砾砂岩':     '#e8c860', '砂质砾岩':     '#d4a058', '(细粒)石英岩': '#f0dc80',
  '含黄铁矿石英砂岩': '#e8d060',

  // 硅质岩 — 浅棕
  '硅质岩': '#d8c8a0', '硅质条带': '#d8c8a0',
}

export function getLithologyBgColor(name) {
  if (!name) return '#ffffff'
  if (LITHOLOGY_BG_COLORS[name]) return LITHOLOGY_BG_COLORS[name]
  let best = null, bestLen = 0
  for (const key of Object.keys(LITHOLOGY_BG_COLORS)) {
    if (name.includes(key) && key.length > bestLen) {
      best = LITHOLOGY_BG_COLORS[key]; bestLen = key.length
    }
  }
  return best || '#ffffff'
}

export const LITHOLOGY_STYLES = {
  '泥晶灰岩':     { fillColor: '#a8d8a8', pattern: 'solid' },
  '纹层状藻云岩': { fillColor: '#f5deb3', pattern: 'wavy' },
  '粉砂质泥岩':   { fillColor: '#c8a882', pattern: 'dotted' },
  '白云质砾岩':   { fillColor: '#d4a058', pattern: 'gravel' },
  '藻纹层白云岩': { fillColor: '#90ee90', pattern: 'laminated' },
  '含砂屑白云岩': { fillColor: '#ffe4b5', pattern: 'sandy' },
  '泥晶白云岩':   { fillColor: '#b0c4de', pattern: 'solid' },
  default:        { fillColor: '#e8e8e8', pattern: 'solid' },
}

export function hexToRgb(hex) {
  const r = parseInt(hex.slice(1, 3), 16)
  const g = parseInt(hex.slice(3, 5), 16)
  const b = parseInt(hex.slice(5, 7), 16)
  return { r, g, b }
}

export function drawLithologyPattern(ctx, x, y, width, height, lithologyName) {
  const style = LITHOLOGY_STYLES[lithologyName] || LITHOLOGY_STYLES.default

  // 填充背景
  ctx.fillStyle = style.fillColor
  ctx.fillRect(x, y, width, height)

  ctx.save()
  ctx.beginPath()
  ctx.rect(x, y, width, height)
  ctx.clip()

  const { r, g, b } = hexToRgb(style.fillColor)
  const dark = `rgba(${Math.max(0,r-60)},${Math.max(0,g-60)},${Math.max(0,b-60)},0.6)`

  switch (style.pattern) {
    case 'wavy':
      ctx.strokeStyle = dark
      ctx.lineWidth = 0.8
      for (let cy = y + 4; cy < y + height; cy += 4) {
        ctx.beginPath()
        for (let cx = x; cx < x + width; cx += 8) {
          ctx.moveTo(cx, cy)
          ctx.bezierCurveTo(cx + 2, cy - 2, cx + 6, cy + 2, cx + 8, cy)
        }
        ctx.stroke()
      }
      break

    case 'dotted':
      ctx.fillStyle = dark
      for (let cy = y + 6; cy < y + height; cy += 6)
        for (let cx = x + 6; cx < x + width; cx += 6) {
          ctx.beginPath()
          ctx.arc(cx, cy, 1, 0, Math.PI * 2)
          ctx.fill()
        }
      break

    case 'gravel': {
      ctx.strokeStyle = dark
      ctx.lineWidth = 0.8
      // deterministic pseudo-random gravel shapes
      let seed = 0
      const rnd = () => { seed = (seed * 1664525 + 1013904223) & 0xffffffff; return (seed >>> 0) / 0xffffffff }
      for (let cy = y + 8; cy < y + height; cy += 10)
        for (let cx = x + 8; cx < x + width; cx += 12) {
          const rx = 3 + rnd() * 3, ry = 2 + rnd() * 2
          ctx.beginPath()
          ctx.ellipse(cx + rnd() * 4 - 2, cy + rnd() * 4 - 2, rx, ry, rnd() * Math.PI, 0, Math.PI * 2)
          ctx.stroke()
        }
      break
    }

    case 'laminated':
      ctx.strokeStyle = dark
      ctx.lineWidth = 0.5
      for (let cy = y + 3; cy < y + height; cy += 3) {
        ctx.beginPath()
        ctx.moveTo(x, cy)
        ctx.lineTo(x + width, cy)
        ctx.stroke()
      }
      break

    case 'sandy': {
      ctx.fillStyle = dark
      let seed2 = 42
      const rnd2 = () => { seed2 = (seed2 * 1664525 + 1013904223) & 0xffffffff; return (seed2 >>> 0) / 0xffffffff }
      const count = Math.floor(width * height / 20)
      for (let i = 0; i < count; i++) {
        ctx.beginPath()
        ctx.arc(x + rnd2() * width, y + rnd2() * height, 0.8, 0, Math.PI * 2)
        ctx.fill()
      }
      break
    }

    default: break
  }

  ctx.restore()
}
