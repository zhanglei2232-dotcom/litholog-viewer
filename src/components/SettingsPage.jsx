import { useState, useEffect } from 'react'

const DEFAULT_PROMPT = '你是一个地质数据分析助手，必须全程用中文回答，不得出现任何英文。请只根据提供的数据回答，不要使用外部知识。'

export function getSystemPrompt() {
  return localStorage.getItem('chat_system_prompt') || DEFAULT_PROMPT
}

export function saveQueryHistory(query) {
  const history = getQueryHistory()
  history.unshift({ text: query, time: new Date().toLocaleString() })
  localStorage.setItem('chat_query_history', JSON.stringify(history.slice(0, 100)))
}

export function getQueryHistory() {
  try { return JSON.parse(localStorage.getItem('chat_query_history') || '[]') } catch { return [] }
}

export default function SettingsPage({ onClose, theme, onThemeChange }) {
  const [prompt, setPrompt] = useState(getSystemPrompt())
  const [saved, setSaved] = useState(false)
  const [history, setHistory] = useState(getQueryHistory)

  const isDark = theme === 'dark'
  const bg = isDark ? 'rgba(0,0,0,0.6)' : 'rgba(0,0,0,0.4)'
  const cardBg = isDark ? '#161b27' : '#ffffff'
  const border = isDark ? '#2d3748' : '#e2e8f0'
  const text = isDark ? '#e2e8f0' : '#0f172a'
  const subText = isDark ? '#94a3b8' : '#475569'
  const inputBg = isDark ? '#0f1117' : '#f1f5f9'

  function savePrompt() {
    localStorage.setItem('chat_system_prompt', prompt)
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  return (
    <div onClick={onClose} style={{ position: 'fixed', inset: 0, zIndex: 300, background: bg, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
      <div onClick={e => e.stopPropagation()} style={{ background: cardBg, borderRadius: 12, border: `1px solid ${border}`, width: '100%', maxWidth: 700, maxHeight: '90vh', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        {/* 标题栏 */}
        <div style={{ padding: '16px 20px', borderBottom: `1px solid ${border}`, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span style={{ fontSize: 18, fontWeight: 700, color: text }}>设置</span>
          <button onClick={onClose} style={{ background: 'none', border: 'none', color: subText, cursor: 'pointer', fontSize: 24, lineHeight: 1, padding: 0 }}>×</button>
        </div>

        <div style={{ flex: 1, overflowY: 'auto', padding: 20, display: 'flex', flexDirection: 'column', gap: 20 }}>
          {/* 主题切换 */}
          <div>
            <div style={{ fontSize: 15, fontWeight: 600, marginBottom: 6, color: text }}>界面主题</div>
            <div style={{ fontSize: 14, color: subText, marginBottom: 16 }}>为整个应用界面选择深色或浅色主题。</div>
            <div style={{ display: 'flex', gap: 16 }}>
              {[['dark', '深色主题', '深色预览', '#0a0e1a', '#1e2535'],
                ['light', '浅色主题', '浅色预览', '#f8fafc', '#ffffff']].map(([val, label, preview, previewBg, previewCard]) => (
                <div key={val} onClick={() => onThemeChange(val)} style={{
                  flex: 1, borderRadius: 12, border: `2px solid ${theme === val ? '#3b82f6' : border}`,
                  cursor: 'pointer', overflow: 'hidden', background: cardBg,
                }}>
                  <div style={{ background: previewBg, height: 80, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <div style={{ background: previewCard, borderRadius: 8, width: '60%', height: 50, display: 'flex', alignItems: 'center', justifyContent: 'center', color: val === 'dark' ? '#e2e8f0' : '#1e293b', fontSize: 14 }}>{preview}</div>
                  </div>
                  <div style={{ padding: '10px 0', textAlign: 'center', fontWeight: 600, fontSize: 15, color: text }}>{label}</div>
                </div>
              ))}
            </div>
          </div>

          {/* 系统提示词 */}
          <div>
            <div style={{ fontSize: 15, fontWeight: 600, marginBottom: 6, color: text }}>聊天助手系统提示词</div>
            <div style={{ fontSize: 14, color: subText, marginBottom: 12 }}>自定义AI助手的行为和回答风格。</div>
            <textarea
              value={prompt}
              onChange={e => setPrompt(e.target.value)}
              style={{ width: '100%', minHeight: 140, background: inputBg, color: text, border: `1px solid ${border}`, borderRadius: 8, padding: 12, fontSize: 14, resize: 'vertical', outline: 'none', boxSizing: 'border-box', fontFamily: 'inherit' }}
            />
            <div style={{ display: 'flex', gap: 10, marginTop: 12 }}>
              <button onClick={savePrompt} style={{ ...btnStyle(cardBg, border, subText), background: '#2563eb', color: '#fff', border: 'none' }}>
                {saved ? '已保存' : '保存提示词'}
              </button>
              <button onClick={() => setPrompt(DEFAULT_PROMPT)} style={btnStyle(cardBg, border, subText)}>恢复默认</button>
            </div>
          </div>
          {/* 查询历史 */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
              <div style={{ fontSize: 15, fontWeight: 600, color: text }}>用户提问记录</div>
              {history.length > 0 && (
                <button onClick={() => { localStorage.removeItem('chat_query_history'); setHistory([]) }} style={btnStyle(cardBg, border, subText)}>清空</button>
              )}
            </div>
            <div style={{ fontSize: 14, color: subText, marginBottom: 12 }}>最近 100 条用户向 AI 助手提出的问题。</div>
            {history.length === 0
              ? <div style={{ fontSize: 14, color: subText }}>暂无记录</div>
              : <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 300, overflowY: 'auto' }}>
                  {history.map((item, i) => (
                    <div key={i} style={{ background: inputBg, borderRadius: 6, padding: '8px 12px', border: `1px solid ${border}` }}>
                      <div style={{ fontSize: 14, color: text }}>{item.text}</div>
                      <div style={{ fontSize: 12, color: subText, marginTop: 4 }}>{item.time}</div>
                    </div>
                  ))}
                </div>
            }
          </div>
        </div>
      </div>
    </div>
  )
}

function btnStyle(bg, border, color) {
  return { padding: '6px 14px', fontSize: 14, background: bg, border: `1px solid ${border}`, borderRadius: 6, color, cursor: 'pointer' }
}
