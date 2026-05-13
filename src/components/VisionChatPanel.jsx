import { useState, useRef, useEffect } from 'react'
import { streamChat } from '../ai/qwenpaw.js'
import { streamLocalChat } from '../ai/localChat.js'
import { useI18n } from '../i18n.js'
import { saveQueryHistory } from './SettingsPage.jsx'

export default function VisionChatPanel({ wellData, chartContainerRef, onHighlight, onFocus, theme }) {
  const isDark = theme !== 'light'
  const panelBg = isDark ? '#161b27' : '#ffffff'
  const panelBorder = isDark ? '#2d3748' : '#e2e8f0'
  const titleColor = isDark ? '#e2e8f0' : '#0f172a'
  const aiBubbleBg = isDark ? '#1e2535' : '#f1f5f9'
  const aiBubbleColor = isDark ? '#cbd5e1' : '#334155'
  const inputBg = isDark ? '#0f1117' : '#f8fafc'
  const inputColor = isDark ? '#e2e8f0' : '#0f172a'
  const chipBg = isDark ? '#1e2535' : '#f1f5f9'
  const chipBorder = isDark ? '#2d3748' : '#e2e8f0'
  const chipColor = isDark ? '#94a3b8' : '#475569'
  const { t } = useI18n()
  const QUICK = [t('q1'), t('q2'), t('q3'), t('q4')]
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [useQwenpaw, setUseQwenpaw] = useState(false)
  const [fullscreen, setFullscreen] = useState(false)
  const abortRef = useRef(null)
  const bottomRef = useRef(null)
  const sessionId = useRef('litholog-session-' + Date.now())

  useEffect(() => {
    setMessages([{ role: 'ai', text: t('initMsg') }])
  }, [t('initMsg')]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading])

  function updateLastAi(text) {
    // 解析并去除 [FOCUS:depth:colKey] 标记
    const focusMatch = text.match(/\[FOCUS:([\d.]+):(\w+)\]/)
    const displayText = text.replace(/\[FOCUS:[\d.]+:\w+\]/g, '').trimEnd()
    setMessages(prev => {
      const last = prev[prev.length - 1]
      if (last?.role === 'ai') return [...prev.slice(0, -1), { role: 'ai', text: displayText }]
      return [...prev, { role: 'ai', text: displayText }]
    })
    if (focusMatch && onFocus) {
      onFocus(parseFloat(focusMatch[1]), focusMatch[2])
    }
  }

  async function handleSend(query) {
    query = (query || input).trim()
    if (!query || loading) return
    setInput('')
    setLoading(true)
    saveQueryHistory(query)
    const controller = new AbortController()
    abortRef.current = controller
    setMessages(prev => [...prev, { role: 'user', text: query }, { role: 'ai', text: t('analyzing') }])
    const timeout = setTimeout(() => {
      controller.abort()
      updateLastAi('⏱️ 请求超时（60秒），请检查网络连接或切换模式后重试。')
      setLoading(false)
    }, 60000)
    try {
      let result
      if (useQwenpaw) {
        result = await streamChat(query, sessionId.current, text => updateLastAi(text), controller.signal)
      } else {
        result = await streamLocalChat(query, wellData, text => updateLastAi(text), controller.signal)
      }
      if (result) updateLastAi(result)
      else updateLastAi('❌ 服务器无响应，请检查后端服务是否正常运行。')
    } catch (err) {
      if (err.name !== 'AbortError') {
        const errMsg = err.message || String(err)
        if (errMsg.includes('fetch') || errMsg.includes('network') || errMsg.includes('Failed to fetch')) {
          updateLastAi(`🔌 网络连接失败，请检查：\n1. 后端服务是否启动\n2. 服务器地址是否正确\n3. 网络连接是否正常\n\n错误详情：${errMsg}`)
        } else {
          updateLastAi(t('analyzeError')(errMsg))
        }
      }
    } finally {
      clearTimeout(timeout)
      abortRef.current = null
      setLoading(false)
    }
  }

  function handleAbort() {
    abortRef.current?.abort()
    updateLastAi('已中止。')
    setLoading(false)
  }

  return (
    <>
      {!open && (
        <button onClick={() => setOpen(true)} title={t('aiTitle')} style={{
          position: 'fixed', right: 40, bottom: 40, zIndex: 200,
          width: 48, height: 48, borderRadius: '50%',
          background: 'linear-gradient(135deg, #0ea5e9 0%, #2563eb 50%, #7c3aed 100%)',
          border: 'none', cursor: 'pointer', boxShadow: '0 4px 16px rgba(37,99,235,0.5)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <svg viewBox="0 0 1024 1024" width="26" height="26" fill="#fff" xmlns="http://www.w3.org/2000/svg">
            <path d="M568.32 183.978667q4.266667 0 8.362667-0.796445t7.964444-2.446222q3.925333-1.592889 7.395556-3.925333 3.527111-2.332444 6.485333-5.290667 2.958222-3.015111 5.290667-6.485333 2.332444-3.470222 3.982222-7.395556 1.592889-3.868444 2.389333-7.964444 0.853333-4.152889 0.853334-8.362667 0-4.152889-0.853334-8.305778-0.796444-4.096-2.389333-7.964444-1.649778-3.925333-3.982222-7.395556-2.275556-3.527111-5.290667-6.485333-2.958222-2.958222-6.485333-5.290667-3.470222-2.332444-7.395556-3.982222-3.868444-1.592889-7.964444-2.389333-4.096-0.853333-8.305778-0.853334H301.169778q-111.786667 0-190.862222 79.075556T31.288889 368.64v291.157333q0 111.843556 79.075555 190.919111t190.862223 79.075556h598.414222q28.672 0 48.981333-20.309333t20.309334-49.038223V489.244444q0-4.209778-0.853334-8.305777-0.796444-4.152889-2.389333-8.021334-1.649778-3.868444-3.982222-7.395555-2.275556-3.470222-5.290667-6.428445-2.958222-3.015111-6.485333-5.347555-3.413333-2.275556-7.395556-3.982222-3.811556-1.536-7.964444-2.389334-4.096-0.796444-8.305778-0.796444t-8.362667 0.796444q-4.096 0.853333-7.964444 2.446222-3.868444 1.592889-7.395556 3.982223-3.470222 2.275556-6.485333 5.290666-2.958222 2.958222-5.290667 6.428445-2.275556 3.527111-3.982222 7.395555-1.536 3.868444-2.389333 7.964445-0.796444 4.152889-0.796445 8.362666v355.157334H301.226667q-76.458667 0-130.56-54.044445-54.044444-54.044444-54.044445-130.56V368.64q0-76.515556 54.044445-130.56 54.101333-54.044444 130.56-54.044444h267.150222z"/>
            <path d="M300.999111 398.222222m51.2 0l0 0q51.2 0 51.2 51.2l0 125.155556q0 51.2-51.2 51.2l0 0q-51.2 0-51.2-51.2l0-125.155556q0-51.2 51.2-51.2Z"/>
            <path d="M585.443556 398.222222m51.2 0l0 0q51.2 0 51.2 51.2l0 125.155556q0 51.2-51.2 51.2l0 0q-51.2 0-51.2-51.2l0-125.155556q0-51.2 51.2-51.2Z"/>
            <path d="M682.723556 200.704c-16.156444 3.982222-16.156444 26.965333 0 30.947556l66.503111 16.384a91.022222 91.022222 0 0 1 66.56 66.56l16.384 66.503111c3.982222 16.156444 26.965333 16.156444 30.947555 0l16.384-66.503111a91.022222 91.022222 0 0 1 66.56-66.56l66.503111-16.384c16.156444-3.982222 16.156444-26.965333 0-30.947556l-66.503111-16.440889a91.022222 91.022222 0 0 1-66.56-66.56L863.118222 51.313778c-3.982222-16.156444-26.965333-16.156444-30.947555 0L815.786667 117.76a91.022222 91.022222 0 0 1-66.56 66.56L682.666667 200.647111z"/>
          </svg>
        </button>
      )}

      {open && (
        <div style={{
          position: 'fixed',
          ...(fullscreen
            ? { inset: 0, width: '100vw', height: '100vh', borderRadius: 0 }
            : { right: 16, bottom: 16, width: 380, height: 630, borderRadius: 12 }),
          zIndex: 200, background: panelBg, border: `1px solid ${panelBorder}`,
          boxShadow: isDark ? '0 8px 32px rgba(0,0,0,0.5)' : '0 8px 32px rgba(0,0,0,0.12)',
          display: 'flex', flexDirection: 'column', fontFamily: 'inherit', overflow: 'hidden',
        }}>
          {/* 标题栏 */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 14px', borderBottom: `1px solid ${panelBorder}` }}>
            <span style={{ color: '#34d399', fontSize: 15 }}>◈</span>
            <span style={{ color: titleColor, fontWeight: 600, fontSize: 16 }}>{t('aiTitle')}</span>
            <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 6 }}>
              <span style={{ color: titleColor, fontSize: 14 }}>剖面智能体</span>
              {/* 切换开关 */}
              <div
                onClick={() => setUseQwenpaw(v => !v)}
                title={useQwenpaw ? t('modeQwenpaw') : t('modeLocal')}
                style={{
                  width: 32, height: 18, borderRadius: 9, cursor: 'pointer',
                  background: useQwenpaw ? '#2563eb' : (isDark ? '#374151' : '#cbd5e1'),
                  position: 'relative', transition: 'background 0.2s', flexShrink: 0,
                }}
              >
                <div style={{
                  position: 'absolute', top: 2, left: useQwenpaw ? 16 : 2,
                  width: 14, height: 14, borderRadius: '50%', background: '#fff',
                  transition: 'left 0.2s',
                }} />
              </div>
            </div>
            <button onClick={() => setFullscreen(v => !v)} style={{ background: 'none', border: 'none', color: titleColor, cursor: 'pointer', fontSize: 18, lineHeight: 1, padding: '0 0 0 4px', display: 'flex', alignItems: 'center' }} title={fullscreen ? '退出全屏' : '全屏'}>
              {fullscreen ? (
                <svg viewBox="0 0 1024 1024" xmlns="http://www.w3.org/2000/svg" width="18" height="18" fill="currentColor">
                  <path d="M142.4 96.8l-44.8 44.8 173.6 174.4-68 68H384V203.2l-67.2 67.2zM752.8 316l173.6-174.4-44.8-44.8-174.4 173.6-67.2-67.2V384h180.8zM270.4 707.2l-169.6 170.4 44.8 49.6 170.4-174.4 68 68V640H203.2zM820.8 640H640v180.8l68-68 170.4 174.4 44.8-49.6-169.6-170.4z"/>
                </svg>
              ) : '⛶'}
            </button>
            <button onClick={() => setOpen(false)} style={{ background: 'none', border: 'none', color: titleColor, cursor: 'pointer', fontSize: 22, lineHeight: 1, padding: '0 0 0 4px' }}>×</button>
          </div>

          {/* 消息区 */}
          <div className="dark-scroll" style={{ flex: 1, overflowY: 'auto', padding: '10px 12px', display: 'flex', flexDirection: 'column', gap: 6, overscrollBehaviorY: 'contain' }}>
            {messages.map((msg, i) => (
              <div key={i} style={{ display: 'flex', justifyContent: msg.role === 'user' ? 'flex-end' : 'flex-start' }}>
                <div style={{
                  maxWidth: '85%', padding: '6px 10px', borderRadius: 8, fontSize: 14,
                  whiteSpace: 'pre-wrap', lineHeight: 1.5, wordBreak: 'break-word', overflowX: 'hidden',
                  background: msg.role === 'user' ? '#2563eb' : aiBubbleBg,
                  color: msg.role === 'user' ? '#fff' : aiBubbleColor,
                }}>{msg.text}</div>
              </div>
            ))}
            {loading && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#475569', fontSize: 12, paddingLeft: 12 }}>
                {[0, 150, 300].map(d => (
                  <span key={d} style={{ width: 6, height: 6, borderRadius: '50%', background: '#3b82f6', display: 'inline-block', animation: 'bounce 0.8s infinite', animationDelay: `${d}ms` }} />
                ))}
                {t('aiLoading')}
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {/* 快捷问题 */}
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, padding: '8px 12px', borderTop: `1px solid ${panelBorder}` }}>
            {QUICK.map(q => (
              <button key={q} onClick={() => handleSend(q)} style={{
                background: chipBg, border: `1px solid ${chipBorder}`, borderRadius: 4,
                color: chipColor, fontSize: 12, padding: '2px 8px', cursor: 'pointer',
              }}>{q}</button>
            ))}
          </div>

          {/* 输入区 */}
          <div style={{ display: 'flex', gap: 8, padding: '10px 12px', borderTop: `1px solid ${panelBorder}` }}>
            <input
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleSend()}
              placeholder={t('aiPlaceholder')}
              style={{ flex: 1, background: inputBg, color: inputColor, fontSize: 14, border: `1px solid ${panelBorder}`, borderRadius: 8, padding: '0 10px', outline: 'none', height: 40 }}
            />
            <button onClick={loading ? handleAbort : () => handleSend()} style={{...sendBtnStyle, background: '#2563eb', display: 'flex', alignItems: 'center', justifyContent: 'center', width: 40, flexShrink: 0}}>
              {loading ? (
                <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><rect x="3" y="3" width="18" height="18" rx="2"/></svg>
              ) : (
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>
              )}
            </button>
          </div>
        </div>
      )}
    </>
  )
}

const chipStyle = {
  background: '#1e2535', border: '1px solid #2d3748', borderRadius: 4,
  color: '#94a3b8', fontSize: 11, padding: '2px 8px', cursor: 'pointer',
}
const sendBtnStyle = {
  background: '#2563eb', border: 'none', borderRadius: 8,
  color: '#fff', fontSize: 14, padding: '0 12px', cursor: 'pointer', height: 40,
}
