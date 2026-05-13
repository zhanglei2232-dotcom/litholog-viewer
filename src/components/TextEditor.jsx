import { useState, useEffect } from 'react'
import { useI18n } from '../i18n.js'

const INTERVAL_FILES = new Set(['亚相.txt','微相.txt','相.txt','岩性.txt','岩性_1.txt','层厚.txt','层号.txt','累计厚度.txt','段.txt','组.txt','统.txt','系.txt','层序.txt','体系域.txt','沉积旋回.txt','三级.txt','四级.txt','岩性描述.txt','岩性描述_1.txt','镜下照片.txt','野外照片.txt'])
const POINT_FILES = new Set(['白云石.txt','方解石.txt','硅质.txt','粘土.txt','颗粒含量.txt','藻含量.txt','陆源碎屑.txt','晶间孔.txt','溶孔.txt','格架孔.txt','裂缝.txt','孔隙度.txt','渗透率.txt','取样位置.txt','C同位素.txt','O同位素.txt'])

const INTERVAL_COLS = [
  { key: 'wellName', label: '井名', width: '18%' },
  { key: 'depthFrom', label: '开始深度(米)', width: '18%' },
  { key: 'depthTo', label: '结束深度(米)', width: '18%' },
  { key: 'description', label: '文本描述', width: '46%' },
]
const POINT_COLS = [
  { key: 'wellName', label: '井名', width: '22%' },
  { key: 'depth', label: '深度(米)', width: '22%' },
  { key: 'tvd', label: '垂深(米)', width: '22%' },
  { key: 'value', label: '数值', width: '34%' },
]

function parseRows(content, isInterval) {
  const lines = content.split('\n').filter(l => l.trim())
  return lines.slice(1).map(line => {
    const cols = line.trim().split(/\s+/)
    if (isInterval) return { wellName: cols[0]||'', depthFrom: cols[1]||'', depthTo: cols[2]||'', description: cols.slice(3).join(' ')||'' }
    return { wellName: cols[0]||'', depth: cols[1]||'', tvd: cols[2]||'', value: cols[3]||'' }
  })
}

function serializeRows(content, rows, isInterval) {
  const lines = content.split('\n')
  const header = lines[0] || ''
  const dataLines = rows.map(r => isInterval
    ? `${r.wellName}\t${r.depthFrom}\t${r.depthTo}\t${r.description}`
    : `${r.wellName}\t${r.depth}\t${r.tvd}\t${r.value}`
  )
  return [header, ...dataLines].join('\n')
}

const inputStyle = {
  width: '100%', boxSizing: 'border-box',
  background: '#0f1117', color: '#e2e8f0',
  border: '1px solid transparent', borderRadius: '3px',
  padding: '3px 6px', fontSize: '14px',
  fontFamily: "'Consolas','Courier New',monospace",
  outline: 'none',
}

export default function TextEditor({ filename, content, onSave, onClose, theme }) {
  const [text, setText] = useState(content)
  const [rows, setRows] = useState([])
  const { t } = useI18n()

  const isDark = theme !== 'light'
  const cardBg = isDark ? '#1a2035' : '#ffffff'
  const border = isDark ? '#2d3748' : '#e2e8f0'
  const headerBg = isDark ? '#111827' : '#f8fafc'
  const textColor = isDark ? '#e2e8f0' : '#0f172a'
  const subColor = isDark ? '#94a3b8' : '#475569'
  const rowBorder = isDark ? '#1e293b' : '#f1f5f9'
  const editorBg = isDark ? '#0f1117' : '#f8fafc'
  const cellInputStyle = {
    width: '100%', boxSizing: 'border-box',
    background: isDark ? '#0f1117' : '#ffffff', color: textColor,
    border: isDark ? '1px solid transparent' : '1px solid #e2e8f0', borderRadius: '3px',
    padding: '3px 6px', fontSize: '14px',
    fontFamily: "'Consolas','Courier New',monospace",
    outline: 'none',
  }

  const isInterval = INTERVAL_FILES.has(filename)
  const isPoint = POINT_FILES.has(filename)
  const isStructured = isInterval || isPoint
  const cols = isInterval ? INTERVAL_COLS : POINT_COLS

  useEffect(() => {
    setText(content)
    if (isInterval || isPoint) setRows(parseRows(content, isInterval))
  }, [content, isInterval, isPoint])

  function updateCell(rowIdx, key, val) {
    setRows(prev => prev.map((r, i) => i === rowIdx ? { ...r, [key]: val } : r))
  }

  function handleSave() {
    if (isStructured) onSave(serializeRows(content, rows, isInterval))
    else onSave(text)
  }

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 1000,
      background: 'rgba(0,0,0,0.7)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
    }} onClick={onClose}>
      <div style={{
        width: '760px', maxHeight: '80vh',
        background: cardBg, border: `1px solid ${border}`,
        borderRadius: '10px', display: 'flex', flexDirection: 'column',
        boxShadow: '0 20px 60px rgba(0,0,0,0.5)', overflowX: 'hidden',
      }} onClick={e => e.stopPropagation()}>

        {/* Header */}
        <div style={{
          padding: '12px 16px', borderBottom: `1px solid ${border}`,
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        }}>
          <span style={{ fontSize: '14px', fontWeight: '600', color: textColor }}>{filename}</span>
          <button onClick={onClose} style={{
            background: 'none', border: 'none', color: subColor,
            cursor: 'pointer', fontSize: '18px', lineHeight: 1, padding: '0 4px',
          }}>×</button>
        </div>

        {/* Editor */}
        {isStructured ? (
          <div className="file-list-scrollbar" style={{ flex: 1, overflowY: 'auto', padding: '0' }}>
            {/* Column headers */}
            <div style={{
              display: 'flex', background: headerBg,
              borderBottom: `1px solid ${border}`,
              padding: '6px 12px', position: 'sticky', top: 0, zIndex: 1,
            }}>
              {cols.map(c => (
                <div key={c.key} style={{
                  width: c.width, flexShrink: 0,
                  fontSize: '14px', fontWeight: '600',
                  color: subColor, padding: '0 6px',
                }}>{c.label}</div>
              ))}
            </div>
            {/* Rows */}
            <div style={{ padding: '4px 12px' }}>
              {rows.map((row, i) => (
                <div key={i} style={{
                  display: 'flex', alignItems: 'center',
                  borderBottom: `1px solid ${rowBorder}`,
                  padding: '3px 0',
                }}>
                  {cols.map(c => (
                    <div key={c.key} style={{ width: c.width, flexShrink: 0, padding: '0 4px' }}>
                      <input
                        value={row[c.key]}
                        onChange={e => updateCell(i, c.key, e.target.value)}
                        style={{ ...cellInputStyle, borderColor: 'transparent' }}
                        onFocus={e => e.target.style.borderColor = '#2563eb'}
                        onBlur={e => e.target.style.borderColor = 'transparent'}
                      />
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>
        ) : (
          <textarea
            value={text}
            onChange={e => setText(e.target.value)}
            spellCheck={false}
            className="file-list-scrollbar"
            style={{
              flex: 1, minHeight: '400px', resize: 'none',
              background: editorBg, color: textColor,
              border: 'none', outline: 'none',
              fontFamily: "'Consolas','Courier New',monospace",
              fontSize: '14px', lineHeight: '1.6',
              padding: '12px 16px',
            }}
          />
        )}

        {/* Footer */}
        <div style={{
          padding: '10px 16px', borderTop: `1px solid ${border}`,
          display: 'flex', justifyContent: 'flex-end', gap: '8px',
        }}>
          <button onClick={onClose} style={{
            padding: '0 16px', height: '32px', borderRadius: '6px',
            background: 'transparent', border: `1px solid ${border}`,
            color: subColor, cursor: 'pointer', fontSize: '14px',
          }}>{t('cancel')}</button>
          <button onClick={handleSave} style={{
            padding: '0 16px', height: '32px', borderRadius: '6px',
            background: 'linear-gradient(135deg,#2563eb,#1d4ed8)',
            border: 'none', color: '#fff', cursor: 'pointer',
            fontSize: '14px', fontWeight: '600',
          }}>{t('applyChanges')}</button>
        </div>
      </div>
    </div>
  )
}
