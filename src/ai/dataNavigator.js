import { getDepthRange } from '../renderer/utils/depthToY.js'

const METRIC_CONFIG = [
  { key: 'porosity', name: '孔隙度', unit: '%', aliases: ['孔隙度', '孔隙'] },
  { key: 'permeability', name: '渗透率', unit: 'mD', aliases: ['渗透率', '渗透'] },
  { key: 'dolomite', name: '白云石', unit: '%', aliases: ['白云石'] },
  { key: 'calcite', name: '方解石', unit: '%', aliases: ['方解石'] },
  { key: 'silica', name: '硅质', unit: '%', aliases: ['硅质', '硅'] },
  { key: 'clay', name: '粘土', unit: '%', aliases: ['粘土', '黏土'] },
  { key: 'grainContent', name: '颗粒含量', unit: '%', aliases: ['颗粒含量', '颗粒'] },
  { key: 'algaeContent', name: '藻含量', unit: '%', aliases: ['藻含量', '藻'] },
  { key: 'terrigenous', name: '陆源碎屑', unit: '%', aliases: ['陆源碎屑', '陆源'] },
  { key: 'frameworkPore', name: '格架孔', unit: '%', aliases: ['格架孔'] },
  { key: 'vugPore', name: '溶孔', unit: '%', aliases: ['溶孔'] },
  { key: 'intercrystalPore', name: '晶间孔', unit: '%', aliases: ['晶间孔'] },
  { key: 'fracture', name: '裂缝', unit: '%', aliases: ['裂缝'] },
  { key: 'carbonIsotope', name: 'C同位素', unit: '', aliases: ['c同位素', '碳同位素'] },
  { key: 'oxygenIsotope', name: 'O同位素', unit: '', aliases: ['o同位素', '氧同位素'] },
]

const SNAPSHOT_METRICS = ['porosity', 'permeability', 'dolomite', 'calcite', 'silica', 'clay']

function pickMetric(query) {
  const lower = query.toLowerCase()
  return METRIC_CONFIG.find(m => m.aliases.some(alias => lower.includes(alias.toLowerCase())))
}

function isFiniteNumber(v) {
  return Number.isFinite(v)
}

function nearestPointAtDepth(series = [], depth) {
  if (!Array.isArray(series) || !series.length) return null
  let best = null
  for (const p of series) {
    if (!isFiniteNumber(p?.depth) || !isFiniteNumber(p?.value)) continue
    if (!best || Math.abs(p.depth - depth) < Math.abs(best.depth - depth)) best = p
  }
  return best
}

function intervalTextAtDepth(series = [], depth) {
  if (!Array.isArray(series) || !series.length) return ''
  for (const item of series) {
    if (!isFiniteNumber(item?.depthFrom) || !isFiniteNumber(item?.depthTo)) continue
    if (depth >= item.depthFrom && depth <= item.depthTo) return item.description || ''
  }
  return ''
}

function formatMetricValue(value, unit) {
  if (!isFiniteNumber(value)) return '无数据'
  const fixed = Math.abs(value) >= 100 ? value.toFixed(1) : value.toFixed(2)
  return `${fixed}${unit || ''}`
}

function buildDepthSnapshot(wellData, depth) {
  const lines = []
  const lithology = intervalTextAtDepth(wellData.lithology, depth)
  const lithDesc = intervalTextAtDepth(wellData.lithDesc, depth)
  if (lithology) lines.push(`岩性：${lithology}`)
  if (lithDesc) lines.push(`岩性描述：${lithDesc}`)

  const metricLines = []
  for (const key of SNAPSHOT_METRICS) {
    const cfg = METRIC_CONFIG.find(m => m.key === key)
    const nearest = nearestPointAtDepth(wellData[key], depth)
    if (!cfg || !nearest) continue
    metricLines.push(`${cfg.name}≈${formatMetricValue(nearest.value, cfg.unit)}(测点${nearest.depth.toFixed(2)}m)`)
  }
  if (metricLines.length) lines.push(`相关指标：${metricLines.join('；')}`)
  return lines
}

function queryDepth(query) {
  const m = query.match(/(\d+(?:\.\d+)?)\s*(m|米)?/i)
  return m ? Number(m[1]) : null
}

function topN(series = [], n = 3, order = 'desc') {
  const rows = series.filter(p => isFiniteNumber(p?.value) && isFiniteNumber(p?.depth))
  rows.sort((a, b) => (order === 'desc' ? b.value - a.value : a.value - b.value))
  return rows.slice(0, n)
}

export function answerByData(query, wellData) {
  if (!wellData) {
    return { found: false, text: '当前还没有可分析的数据，请先上传数据文件。' }
  }

  const q = (query || '').trim()
  if (!q) return { found: false, text: '请输入你想分析的问题。' }

  const depth = queryDepth(q)
  if (isFiniteNumber(depth) && /(这个深度|该深度|在.*m|米|深度)/.test(q)) {
    const { minDepth, maxDepth } = getDepthRange(wellData)
    if (depth < minDepth || depth > maxDepth) {
      return {
        found: false,
        text: `深度 ${depth}m 超出当前数据范围（${minDepth.toFixed(2)}m ~ ${maxDepth.toFixed(2)}m）。`,
      }
    }
    const snapshot = buildDepthSnapshot(wellData, depth)
    return {
      found: true,
      focusDepth: depth,
      text: [`深度 ${depth.toFixed(2)}m 的数据概况：`, ...(snapshot.length ? snapshot : ['该深度附近暂无可用指标数据。'])].join('\n'),
    }
  }

  const metric = pickMetric(q)
  if (!metric) {
    return {
      found: false,
      text: '我会基于上传数据回答。可试试：哪里孔隙度最高、渗透率最高在哪、3500m附近是什么岩性。',
    }
  }

  const series = wellData[metric.key]
  if (!Array.isArray(series) || !series.length) {
    return { found: false, text: `当前数据里没有“${metric.name}”列，无法分析。` }
  }

  const askMin = /最低|最小/.test(q)
  const askAvg = /平均|均值/.test(q)
  const op = askMin ? 'min' : askAvg ? 'avg' : 'max'

  if (op === 'avg') {
    const vals = series.filter(p => isFiniteNumber(p?.value)).map(p => p.value)
    if (!vals.length) return { found: false, text: `“${metric.name}”没有有效数值。` }
    const avg = vals.reduce((a, b) => a + b, 0) / vals.length
    return {
      found: true,
      text: `${metric.name}平均值约为 ${formatMetricValue(avg, metric.unit)}（样本数 ${vals.length}）。`,
    }
  }

  const order = op === 'min' ? 'asc' : 'desc'
  const picks = topN(series, 3, order)
  if (!picks.length) return { found: false, text: `“${metric.name}”没有有效数值。` }

  const best = picks[0]
  const snapshot = buildDepthSnapshot(wellData, best.depth)
  const rankLines = picks.map((p, i) => `${i + 1}. ${p.depth.toFixed(2)}m：${formatMetricValue(p.value, metric.unit)}`)
  const directionText = op === 'min' ? '最低' : '最高'

  return {
    found: true,
    focusDepth: best.depth,
    focusKey: metric.key,
    text: [
      `${metric.name}${directionText}在 ${best.depth.toFixed(2)}m，值为 ${formatMetricValue(best.value, metric.unit)}。`,
      `Top 3 深度：${rankLines.join('；')}`,
      ...(snapshot.length ? snapshot : []),
    ].join('\n'),
  }
}
