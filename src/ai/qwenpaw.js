const QWENPAW_BASE = 'http://192.168.30.245:8088'
const AGENT_ID = 'PcyX2W'

function getHeaders(json = true) {
  const headers = { 'X-Agent-Id': AGENT_ID }
  const token = localStorage.getItem('qwenpaw_auth_token')
  if (token) headers.Authorization = 'Bearer ' + token
  if (json) headers['Content-Type'] = 'application/json'
  return headers
}

function stripThinking(s) {
  if (!s) return ''
  return s
    .replace(/<think>[\s\S]*?<\/think>/gi, '')
    .replace(/<thinking>[\s\S]*?<\/thinking>/gi, '')
    .replace(/```thinking[\s\S]*?```/gi, '')
    // 过滤未闭合的 <think> 块（流式过程中）
    .replace(/<think>[\s\S]*/gi, '')
    .replace(/<thinking>[\s\S]*/gi, '')
    .trim()
}

function extractText(obj) {
  let out = ''
  function walk(x) {
    if (!x) return
    if (typeof x === 'string') return
    if (Array.isArray(x)) { x.forEach(walk); return }
    if (typeof x === 'object') {
      const type = String(x.type || x.name || x.event || '').toLowerCase()
      const role = String(x.role || '').toLowerCase()
      if (type.includes('thinking') || type.includes('reasoning') || type.includes('tool') ||
          type.includes('function') || role === 'thinking' || role === 'reasoning' ||
          role === 'tool' || role === 'system') return
      if (typeof x.text === 'string') out += x.text
      if (typeof x.content === 'string' && x.role !== 'user') out += x.content
      if (Array.isArray(x.content)) walk(x.content)
      if (x.delta) walk(x.delta)
      if (x.message) walk(x.message)
      if (x.output) walk(x.output)
      if (x.data) walk(x.data)
    }
  }
  walk(obj)
  return stripThinking(out)
}

function buildDataContext(wellData) {
  if (!wellData) return ''
  const lines = ['以下是当前加载的井数据摘要，请基于此数据回答：']
  const metrics = ['porosity', 'permeability', 'dolomite', 'calcite', 'silica', 'clay']
  const names = { porosity: '孔隙度', permeability: '渗透率', dolomite: '白云石', calcite: '方解石', silica: '硅质', clay: '粘土' }
  for (const key of metrics) {
    const series = wellData[key]
    if (!Array.isArray(series) || !series.length) continue
    const vals = series.filter(p => Number.isFinite(p?.value))
    if (!vals.length) continue
    vals.sort((a, b) => b.value - a.value)
    const top = vals[0]
    const avg = (vals.reduce((s, p) => s + p.value, 0) / vals.length).toFixed(2)
    lines.push(`${names[key]}：最高 ${top.value.toFixed(2)} (深度 ${top.depth.toFixed(2)}m)，平均 ${avg}，共 ${vals.length} 个测点`)
  }
  if (Array.isArray(wellData.lithology) && wellData.lithology.length) {
    const segs = wellData.lithology.filter(l => Number.isFinite(l?.depthFrom))
    if (segs.length) {
      const minD = Math.min(...segs.map(l => l.depthFrom))
      const maxD = Math.max(...segs.map(l => l.depthTo ?? l.depthFrom))
      lines.push(`深度范围：${minD.toFixed(2)}m ~ ${maxD.toFixed(2)}m`)
      lines.push('岩性分段数据：')
      for (const s of segs) {
        const desc = s.description || s.lithology || ''
        lines.push(`  ${s.depthFrom.toFixed(2)}m ~ ${(s.depthTo ?? s.depthFrom).toFixed(2)}m：${desc}`)
      }
    }
  }
  if (Array.isArray(wellData.lithDesc) && wellData.lithDesc.length) {
    lines.push('岩性描述：')
    for (const s of wellData.lithDesc.filter(l => Number.isFinite(l?.depthFrom))) {
      lines.push(`  ${s.depthFrom.toFixed(2)}m ~ ${(s.depthTo ?? s.depthFrom).toFixed(2)}m：${s.description || ''}`)
    }
  }
  return lines.join('\n')
}

export async function streamChat(question, sessionId, onText, signal) {
  const prompt = '/no_think\n【强制要求】必须全程使用中文回答，禁止出现任何英文单词或句子。不要输出 thinking、reasoning、思考过程、分析过程，不要输出 <think> 标签内容。只输出最终答案。\n\n' + question

  const res = await fetch(`${QWENPAW_BASE}/api/console/chat`, {
    method: 'POST',
    signal,
    headers: getHeaders(true),
    body: JSON.stringify({
      channel: 'console',
      user_id: 'litholog_user',
      session_id: sessionId,
      input: [{ role: 'user', content: [{ type: 'text', text: prompt }] }],
    }),
  })

  if (!res.ok) throw new Error(await res.text())

  const reader = res.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  let segments = [] // 收集所有独立文本段
  let current = ''  // 当前正在增长的段

  while (true) {
    const { value, done } = await reader.read()
    if (done) break
    buffer += decoder.decode(value, { stream: true })
    const events = buffer.split('\n\n')
    buffer = events.pop() || ''

    for (const eventText of events) {
      const line = eventText.split('\n').find(l => l.startsWith('data:'))
      if (!line) continue
      const raw = line.replace(/^data:\s*/, '')
      if (!raw || raw === '[DONE]') continue
      try {
        const obj = JSON.parse(raw)
        console.log('[qwenpaw SSE]', JSON.stringify(obj).slice(0, 200))
        if (obj.error) throw new Error(obj.error)
        const text = extractText(obj)
        if (!text) continue

        const cleaned = stripThinking(text)
        if (!cleaned) continue

        // 若新文本以当前段开头，说明是累计文本，更新当前段
        if (cleaned.startsWith(current) || current === '') {
          current = cleaned
        } else if (cleaned.length > current.length * 0.3 && !current.includes(cleaned)) {
          // 新段开始（长度超过当前段30%且不是子串），保存旧段，开始新段
          if (current) segments.push(current)
          current = cleaned
        }
        // 取所有段+当前段中最长的展示
        const best = [...segments, current].reduce((a, b) => b.length > a.length ? b : a, '')
        onText(best)
      } catch (err) {
        console.warn('SSE parse error:', err)
      }
    }
  }

  if (current) segments.push(current)
  // 返回最长的段作为最终答案
  return segments.reduce((a, b) => b.length > a.length ? b : a, '')
}
