const BASE_URL = 'http://192.168.30.249:8046'
const API_KEY = 'xxxx'
const MODEL = '/Qwen/Qwen3-6-27B-FP8'

function buildDataContext(wellData) {
  if (!wellData) return ''
  const lines = ['以下是当前加载的井数据摘要，请严格基于此数据回答，不要使用外部知识：']
  const skipKeys = new Set(['lithology', 'lithDesc', 'photoImages'])
  for (const [key, series] of Object.entries(wellData)) {
    if (skipKeys.has(key) || !Array.isArray(series) || !series.length) continue
    const vals = series.filter(p => Number.isFinite(p?.value))
    if (!vals.length) continue
    vals.sort((a, b) => b.value - a.value)
    const top = vals[0]
    const avg = (vals.reduce((s, p) => s + p.value, 0) / vals.length).toFixed(2)
    lines.push(`${key}：最高 ${top.value.toFixed(2)} (深度 ${top.depth.toFixed(2)}m)，平均 ${avg}，共 ${vals.length} 个测点`)
  }
  if (Array.isArray(wellData.lithology) && wellData.lithology.length) {
    const segs = wellData.lithology.filter(l => Number.isFinite(l?.depthFrom))
    if (segs.length) {
      const minD = Math.min(...segs.map(l => l.depthFrom))
      const maxD = Math.max(...segs.map(l => l.depthTo ?? l.depthFrom))
      lines.push(`深度范围：${minD.toFixed(2)}m ~ ${maxD.toFixed(2)}m`)
      lines.push('岩性分段：')
      for (const s of segs) {
        lines.push(`  ${s.depthFrom.toFixed(2)}m ~ ${(s.depthTo ?? s.depthFrom).toFixed(2)}m：${s.description || s.lithology || ''}`)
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

export async function streamLocalChat(question, wellData, onText, signal) {
  const dataCtx = buildDataContext(wellData)
  const systemPrompt = dataCtx
    ? `你是一个地质数据分析助手。${dataCtx}\n\n请只根据以上数据回答，不要使用外部知识，必须全程用中文回答，不得出现任何英文。\n\n重要：当你的回答涉及某个具体深度的最值点（如最高孔隙度、最大渗透率等），请在回答末尾附加一行标记，格式为：[FOCUS:深度值:指标英文key]，例如：[FOCUS:1234.56:porosity]。可用的key：porosity、permeability、dolomite、calcite、silica、clay。只在有明确最值点时才附加，不要在其他情况下附加。`
    : '你是一个地质数据分析助手，必须全程用中文回答，不得出现任何英文。当前没有上传数据。'

  const res = await fetch(`${BASE_URL}/v1/chat/completions`, {
    method: 'POST',
    signal,
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${API_KEY}`,
    },
    body: JSON.stringify({
      model: MODEL,
      stream: true,
      enable_thinking: false,
      chat_template_kwargs: { enable_thinking: false },
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: question },
      ],
    }),
  })

  if (!res.ok) throw new Error(await res.text())

  const reader = res.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  let full = ''
  let inThinking = false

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
        const delta = obj.choices?.[0]?.delta?.content
        if (delta) {
          full += delta
          // 过滤 <think>...</think> 块
          const filtered = full.replace(/<think>[\s\S]*?<\/think>/g, '').trimStart()
          if (!inThinking) {
            inThinking = full.includes('<think>') && !full.includes('</think>')
          } else {
            inThinking = !full.includes('</think>')
          }
          if (!inThinking) onText(filtered)
        }
      } catch { /* ignore */ }
    }
  }
  return full.replace(/<think>[\s\S]*?<\/think>/g, '').trimStart()
}
