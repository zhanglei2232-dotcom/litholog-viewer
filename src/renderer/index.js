import { getDepthRange, createDepthScale } from './utils/depthToY.js'
import { renderStrataColumn } from './columns/StrataColumn.js'
import { renderLithologyColumn } from './columns/LithologyColumn.js'
import { renderScatterColumn } from './columns/ScatterColumn.js'
import { renderLineColumn } from './columns/LineColumn.js'
import { renderCycleColumn } from './columns/CycleColumn.js'
import { renderFaciesColumn } from './columns/FaciesColumn.js'
import { renderPhotoColumn } from './columns/PhotoColumn.js'
import { t } from '../i18n.js'

const DEPTH_COL_WIDTH = 50
const HEADER_ROW1 = 24  // group header height
const HEADER_ROW2 = 24  // label row height
const HEADER_RANGE = 16 // range row height
const PADDING_TOP = HEADER_ROW1 + HEADER_ROW2 + HEADER_RANGE

// group: which group this column belongs to (for merged top header)
// range: sub-label shown below column label (e.g. "0  %100")
const COLUMN_CONFIG = [
  { key: 'system',           get label() { return t('col_system') },        width: 28,  type: 'strata',    get group() { return t('grp_strata') } },
  { key: 'epoch',            get label() { return t('col_epoch') },         width: 28,  type: 'strata',    get group() { return t('grp_strata') } },
  { key: 'group',            get label() { return t('col_group') },         width: 28,  type: 'strata',    get group() { return t('grp_strata') } },
  { key: 'section',          get label() { return t('col_section') },       width: 35,  type: 'strata',    get group() { return t('grp_strata') } },
  { key: '__depth__',        get label() { return t('col_depth') },         width: 50,  type: 'depth' },
  { key: 'layerNo',          get label() { return t('col_layerNo') },       width: 32,  type: 'strata' },
  { key: 'layerThick',       get label() { return t('col_layerThick') },    width: 32,  type: 'strata' },
  { key: 'cumThick',         get label() { return t('col_cumThick') },      width: 38,  type: 'strata' },
  { key: 'samplePos',        get label() { return t('col_samplePos') },     width: 35,  type: 'scatter' },
  { key: 'lithology',        get label() { return t('col_lithology') },     width: 55,  type: 'lithology' },
  { key: 'lithDesc',         get label() { return t('col_lithDesc') },      width: 110, type: 'strata' },
  { key: 'silica',           get label() { return t('col_silica') },        width: 45,  type: 'scatter',   get group() { return t('grp_minerals') }, range: '0  %100', barColor: '#f5a623' },
  { key: 'dolomite',         get label() { return t('col_dolomite') },      width: 45,  type: 'scatter',   get group() { return t('grp_minerals') }, range: '0  %100', barColor: '#00bcd4' },
  { key: 'calcite',          get label() { return t('col_calcite') },       width: 45,  type: 'scatter',   get group() { return t('grp_minerals') }, range: '0  %100', barColor: '#e91e8c' },
  { key: 'terrigenous',      get label() { return t('col_terrigenous') },   width: 45,  type: 'scatter',   get group() { return t('grp_minerals') }, range: '0  %100', barColor: '#1a237e' },
  { key: 'clay',             get label() { return t('col_clay') },          width: 45,  type: 'scatter',   get group() { return t('grp_minerals') }, range: '0  %100', barColor: '#795548' },
  { key: 'grainContent',     get label() { return t('col_grainContent') },  width: 45,  type: 'scatter',   get group() { return t('grp_minerals') }, range: '0  %90',  barColor: '#e53935' },
  { key: 'algaeContent',     get label() { return t('col_algaeContent') },  width: 45,  type: 'scatter',   get group() { return t('grp_minerals') }, range: '0  %100', barColor: '#283593' },
  { key: 'asphalt',          get label() { return t('col_asphalt') },       width: 35,  type: 'scatter',   get group() { return t('grp_minerals') }, range: '0  %30',  barColor: '#212121' },
  { key: 'fracture',         get label() { return t('col_fracture') },      width: 35,  type: 'scatter',   get group() { return t('grp_minerals') }, range: '0  %10',  barColor: '#c62828' },
  { key: 'microPhoto',       get label() { return t('col_microPhoto') },    width: 98,  type: 'photo', isMicro: true },
  { key: 'fieldPhoto',       get label() { return t('col_fieldPhoto') },    width: 98,  type: 'photo', isMicro: false },
  { key: 'frameworkPore',    get label() { return t('col_frameworkPore') }, width: 38,  type: 'scatter',   get group() { return t('grp_pores') }, range: '0  %5',  barColor: '#f5c518' },
  { key: 'vugPore',          get label() { return t('col_vugPore') },       width: 38,  type: 'scatter',   get group() { return t('grp_pores') }, range: '0  %5',  barColor: '#b71c1c' },
  { key: 'intercrystalPore', get label() { return t('col_intercrystalPore') }, width: 38, type: 'scatter', get group() { return t('grp_pores') }, range: '0  %5',  barColor: '#1565c0' },
  { key: 'porosity',         get label() { return t('col_porosity') },      width: 55,  type: 'scatter',   range: '0  %20',    barColor: '#f57c00', autoRange: true },
  { key: 'permeability',     get label() { return t('col_permeability') },  width: 55,  type: 'scatter',   range: '0.001 100', barColor: '#ce93d8', isLog: true, autoRange: true },
  { key: 'carbonIsotope',    get label() { return t('col_carbonIsotope') }, width: 50,  type: 'line',      range: '-2  8',     lineColor: '#f5a623', dotStyle: 'filled' },
  { key: 'oxygenIsotope',    get label() { return t('col_oxygenIsotope') }, width: 50,  type: 'line',      range: '-15  5',    lineColor: '#e91e8c', dotStyle: 'open' },
  { key: 'gr',               label: 'GR',                                   width: 50,  type: 'line',      range: '10  1500' },
  { key: 'sedCycle',         get label() { return t('col_sedCycle') },      width: 38,  type: 'cycle' },
  { key: 'sequence',         get label() { return t('col_sequence') },      width: 32,  type: 'strata' },
  { key: 'microfacies',      get label() { return t('col_microfacies') },   width: 38,  type: 'facies',    get group() { return t('grp_facies') } },
  { key: 'subFacies',        get label() { return t('col_subFacies') },     width: 38,  type: 'facies',    get group() { return t('grp_facies') } },
  { key: 'facies',           get label() { return t('col_facies') },        width: 38,  type: 'facies',    get group() { return t('grp_facies') } },
]

const FONT_BODY = '12px "Microsoft YaHei", "PingFang SC", Arial, sans-serif'
const FONT_SMALL = '11px "Microsoft YaHei", "PingFang SC", Arial, sans-serif'
const FONT_TINY = '10px "Microsoft YaHei", "PingFang SC", Arial, sans-serif'

// snap coordinate to nearest half-pixel for crisp lines
function px(v) { return Math.round(v) + 0.5 }

function getAutoRange(data, isLog = false) {
  if (!data || !data.length) return { min: 0, max: 100 }
  const vals = data.map(d => d.value).filter(v => isFinite(v) && v > (isLog ? 0 : -Infinity))
  if (!vals.length) return { min: 0, max: 100 }
  vals.sort((a, b) => a - b)
  const p5 = vals[Math.floor(vals.length * 0.05)]
  const p95 = vals[Math.floor(vals.length * 0.95)]
  const pad = (p95 - p5) * 0.2 || Math.abs(p95) * 0.2 || 1
  const min = isLog ? Math.max(p5 * 0.1, vals[0]) : p5 - pad
  const max = p95 + pad
  return { min, max: max > min ? max : min + 1 }
}

function parseRange(rangeStr) {
  if (!rangeStr) return null
  const parts = rangeStr.replace(/%/g, '').trim().split(/\s+/)
  if (parts.length < 2) return null
  const min = parseFloat(parts[0]), max = parseFloat(parts[parts.length - 1])
  return isFinite(min) && isFinite(max) ? { min, max } : null
}

export function renderChart(canvas, wellData, options = {}) {
  const { pixelsPerMeter = 10, paddingBottom = 40, containerWidth = 0, bgImage = null } = options
  const paddingTop = PADDING_TOP

  const depthRange = getDepthRange(wellData)
  if (!isFinite(depthRange.minDepth)) return

  const { minDepth, maxDepth } = depthRange
  const naturalWidth = COLUMN_CONFIG.reduce((s, c) => s + c.width, 0)
  const scale = containerWidth > naturalWidth ? containerWidth / naturalWidth : 1
  const scaledCols = COLUMN_CONFIG.map(c => ({ ...c, width: Math.floor(c.width * scale) }))

  // 根据标题文本宽度动态扩展列宽，防止英文标题被截断
  const tmpCtxH = canvas.getContext('2d')
  tmpCtxH.font = FONT_BODY
  for (const col of scaledCols) {
    const textW = Math.ceil(tmpCtxH.measureText(col.label).width) + 8
    if (textW > col.width) col.width = textW
  }

  // 动态调整岩性描述列宽
  const lithDescData = wellData['lithDesc']
  if (lithDescData && lithDescData.length) {
    const tmpCtx = canvas.getContext('2d')
    tmpCtx.font = '12px Arial'
    const maxTextW = Math.max(...lithDescData.map(d => d.description ? tmpCtx.measureText(d.description).width : 0))
    const col = scaledCols.find(c => c.key === 'lithDesc')
    if (col) col.width = Math.max(col.width, Math.min(Math.ceil(maxTextW) + 8, 300))
  }

  // 动态调整竖排列宽：当格子高度不足需横排时，确保列宽能容纳文字
  const VERTICAL_KEYS = new Set(['system', 'epoch', 'group', 'section'])
  const tmpCtx2 = canvas.getContext('2d')
  for (const col of scaledCols) {
    if (!VERTICAL_KEYS.has(col.key)) continue
    const colData = wellData[col.key]
    if (!colData || !colData.length) continue
    const merged = []
    for (const item of colData) {
      const prev = merged[merged.length - 1]
      if (prev && prev.description === item.description && Math.abs(prev.depthTo - item.depthFrom) < 0.01) {
        prev.depthTo = item.depthTo
      } else { merged.push({ ...item }) }
    }
    for (const item of merged) {
      if (!item.description) continue
      const h = Math.max(1, (item.depthTo - item.depthFrom) * pixelsPerMeter)
      const fontSize = Math.min(12, col.width - 2)
      const totalH = item.description.split('').length * fontSize
      if (totalH > h) {
        // 需要横排，用实际字号测量
        const hFontSize = Math.min(12, Math.max(6, h - 2))
        tmpCtx2.font = `${hFontSize}px "Microsoft YaHei", Arial, sans-serif`
        const textW = tmpCtx2.measureText(item.description).width + 6
        if (textW > col.width) col.width = Math.ceil(textW)
      }
    }
  }

  // 动态调整沉积相列宽
  const FACIES_KEYS = new Set(['microfacies', 'subFacies', 'facies'])
  for (const col of scaledCols) {
    if (!FACIES_KEYS.has(col.key)) continue
    const colData = wellData[col.key]
    if (!colData || !colData.length) continue
    const merged = []
    for (const item of colData) {
      const prev = merged[merged.length - 1]
      if (prev && prev.description === item.description && Math.abs(prev.depthTo - item.depthFrom) < 0.01) {
        prev.depthTo = item.depthTo
      } else { merged.push({ ...item }) }
    }
    for (const item of merged) {
      if (!item.description) continue
      const h = Math.max(1, (item.depthTo - item.depthFrom) * pixelsPerMeter)
      const fontSize = Math.min(12, col.width - 2)
      const totalH = item.description.split('').length * fontSize
      if (totalH > h) {
        const hFontSize = Math.min(12, Math.max(6, h - 2))
        tmpCtx2.font = `${hFontSize}px "Microsoft YaHei", Arial, sans-serif`
        const textW = tmpCtx2.measureText(item.description).width + 6
        if (textW > col.width) col.width = Math.ceil(textW)
      }
    }
  }

  const totalColWidth = scaledCols.reduce((s, c) => s + c.width, 0)
  const canvasWidth = Math.max(totalColWidth, containerWidth)
  const canvasHeight = (maxDepth - minDepth) * pixelsPerMeter + paddingTop + paddingBottom

  // 强制至少 2x 像素比，提升文字和线条清晰度
  const dpr = Math.max(window.devicePixelRatio || 1, 2)
  canvas.width = canvasWidth * dpr
  canvas.height = canvasHeight * dpr
  canvas.style.width = canvasWidth + 'px'
  canvas.style.height = canvasHeight + 'px'

  const ctx = canvas.getContext('2d')
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  ctx.imageSmoothingEnabled = true

  // a. background (tiled texture or white fallback)
  if (bgImage) {
    const pattern = ctx.createPattern(bgImage, 'repeat')
    ctx.fillStyle = pattern || '#fff'
  } else {
    ctx.fillStyle = '#fff'
  }
  ctx.fillRect(0, 0, canvasWidth, canvasHeight)

  const { depthToY } = createDepthScale({ minDepth, maxDepth, canvasHeight, paddingTop, paddingBottom })

  // b. column contents
  let colX = 0
  const baseConfig = { depthToY, minDepth, maxDepth }

  for (const col of scaledCols) {
    const data = wellData[col.key]
    if (col.type === 'depth') {
      ctx.fillStyle = '#333'
      ctx.font = FONT_TINY
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      const startD = Math.ceil(minDepth / 10) * 10
      for (let d = startD; d <= maxDepth; d += 10) {
        const y = px(depthToY(d))
        const isMajor = d % 50 === 0
        ctx.strokeStyle = '#333333'
        ctx.lineWidth = 1
        ctx.beginPath()
        ctx.moveTo(colX + col.width - (isMajor ? 8 : 4), y)
        ctx.lineTo(colX + col.width, y)
        ctx.stroke()
        if (isMajor && d !== 0) {
          ctx.fillStyle = '#333'
          ctx.fillText(d, colX + col.width / 2, depthToY(d))
        }
      }
    } else if (col.type === 'photo') {
      // photo 列特殊处理：即使没有 txt 数据也要渲染（可能有图片）
      const cfg = { ...baseConfig, data: data || [], x: colX, columnWidth: col.width }
      renderPhotoColumn(ctx, { ...cfg, isMicro: col.isMicro, photoImages: wellData.photoImages || [] })
    } else if (data && data.length) {
      const cfg = { ...baseConfig, data, x: colX, columnWidth: col.width }
      switch (col.type) {
        case 'lithology': renderLithologyColumn(ctx, cfg); break
        case 'strata':    renderStrataColumn(ctx, { ...cfg, colKey: col.key }); break
        case 'scatter': {
          if (col.key === 'samplePos') {
            // 取样位置：画醒目横线
            ctx.save()
            ctx.strokeStyle = '#e53935'
            ctx.lineWidth = 1
            const lineW = col.width / 2
            for (const item of data) {
              if (item.depth == null) continue
              const y = depthToY(item.depth)
              ctx.beginPath()
              ctx.moveTo(colX, y)
              ctx.lineTo(colX + lineW, y)
              ctx.stroke()
            }
            // 列边框
            ctx.strokeStyle = '#333'
            ctx.lineWidth = 0.5
            if (data.length) {
              const yTop = depthToY(data[0].depth)
              const yBot = depthToY(data[data.length - 1].depth)
              ctx.strokeRect(colX, yTop, col.width, yBot - yTop)
            }
            ctx.restore()
          } else {
            const r = col.autoRange ? getAutoRange(data, col.isLog || false) : (parseRange(col.range) || getAutoRange(data, col.isLog || false))
            renderScatterColumn(ctx, { ...cfg, minValue: r.min, maxValue: r.max, barColor: col.barColor })
          }
          break
        }
        case 'line': {
          const r = parseRange(col.range) || getAutoRange(data, col.isLog || false)
          renderLineColumn(ctx, { ...cfg, minValue: r.min, maxValue: r.max, isLog: col.isLog || false, lineColor: col.lineColor || '#dc2626', fillColor: col.fillColor || null, dotStyle: col.dotStyle || 'filled' })
          break
        }
        case 'cycle':  renderCycleColumn(ctx, cfg); break
        case 'facies': renderFaciesColumn(ctx, cfg); break
      }
    }
    colX += col.width
  }

  // c. column separator lines
  ctx.strokeStyle = '#333333'
  ctx.lineWidth = 1
  colX = 0
  for (const col of scaledCols) {
    ctx.beginPath()
    ctx.moveTo(px(colX), paddingTop)
    ctx.lineTo(px(colX), canvasHeight - paddingBottom)
    ctx.stroke()
    colX += col.width
  }
  ctx.beginPath()
  ctx.moveTo(px(colX), paddingTop)
  ctx.lineTo(px(colX), canvasHeight - paddingBottom)
  ctx.stroke()

  // d. header background
  ctx.fillStyle = '#F5F5F5'
  ctx.fillRect(0, 0, canvasWidth, paddingTop)

  // draw header cell: bg + border + text
  function drawHeaderCell(x, y, w, h, text, subText, colConfig = null) {
    ctx.save()
    ctx.strokeStyle = '#333333'
    ctx.lineWidth = 1
    ctx.strokeRect(Math.round(x) + 0.5, Math.round(y) + 0.5, w, h)
    // 不使用 clip，让文本可以溢出格子边界
    ctx.fillStyle = '#111'
    ctx.font = FONT_BODY
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(text, x + w / 2, y + (subText ? h * 0.38 : h / 2))
    if (subText) {
      const parts = subText.trim().split(/\s+/).filter(Boolean)
      const normalizeLabel = (value) => {
        if (!value) return ''
        return value.startsWith('%') ? `${value.slice(1)}%` : value
      }
      const minLabel = normalizeLabel(parts[0] || '')
      const maxLabel = normalizeLabel(parts[parts.length - 1] || '')
      const rangeColor = colConfig?.barColor || colConfig?.lineColor || '#2e7d32'
      const barLeft = x + 4
      const barRight = x + w - 4
      const barWidth = Math.max(2, barRight - barLeft)
      const barY = y + h * 0.55

      // 横向范围柱条（类似图例），显示该列数值范围
      ctx.lineWidth = 1
      ctx.strokeStyle = '#9ca3af'
      ctx.beginPath()
      ctx.moveTo(barLeft, barY)
      ctx.lineTo(barRight, barY)
      ctx.stroke()
      ctx.fillStyle = rangeColor
      ctx.fillRect(barLeft, barY - 0.5, barWidth, 1)

      ctx.font = FONT_TINY
      ctx.fillStyle = '#555'
      ctx.textAlign = 'left'
      ctx.fillText(minLabel, barLeft, y + h * 0.83)
      ctx.textAlign = 'right'
      ctx.fillText(maxLabel, barRight, y + h * 0.83)
    }
    ctx.restore()
  }


  // compute group spans
  const groupSpans = []
  let cx2 = 0
  for (const col of scaledCols) {
    if (col.group) {
      const last = groupSpans[groupSpans.length - 1]
      if (last && last.label === col.group) {
        last.width += col.width
      } else {
        groupSpans.push({ label: col.group, x: cx2, width: col.width })
      }
    } else {
      groupSpans.push({ label: null, x: cx2, width: col.width })
    }
    cx2 += col.width
  }

  for (const gs of groupSpans) {
    if (gs.label) {
      drawHeaderCell(gs.x, 0, gs.width, HEADER_ROW1, gs.label)
    }
  }

  // row2+3: column labels + range
  let colX2 = 0
  for (const col of scaledCols) {
    const rowY = col.group ? HEADER_ROW1 : 0
    const rowH = col.group ? HEADER_ROW2 + HEADER_RANGE : paddingTop
    drawHeaderCell(colX2, rowY, col.width, rowH, col.label, col.range || null, col)
    colX2 += col.width
  }

  // global border
  ctx.strokeStyle = '#1e3a5f'
  ctx.lineWidth = 0.5
  ctx.strokeRect(0, paddingTop, totalColWidth, canvasHeight - paddingTop - paddingBottom)

  // return column layout for external use (CSS pixels)
  const colLayout = {}
  let lx = 0
  for (const col of scaledCols) {
    colLayout[col.key] = { x: lx, width: col.width }
    lx += col.width
  }
  return { colLayout, paddingTop, canvasHeight }
}
