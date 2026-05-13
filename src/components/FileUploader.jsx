import { useState, useEffect } from 'react'
import JSZip from 'jszip'
import { parseAllFiles, parseAllFilesFromText } from '../parser/index.js'
import { decodeGBK } from '../parser/gbkDecoder.js'
import TextEditor from './TextEditor.jsx'
import { clearPhotos } from '../store/photoDB.js'
import { useI18n } from '../i18n.js'

const LS_FILES = 'well-file-list'
const LS_TEXTS = 'well-text-map'

// GBK 解码文件名（用于 JSZip decodeFileName）
function decodeZipFilename(bytes) {
  // 同时保留 GBK 和 UTF-8 解码结果，供后续匹配
  let gbk = '', utf8 = ''
  try { gbk = new TextDecoder('gbk').decode(bytes) } catch {}
  try { utf8 = new TextDecoder('utf-8').decode(bytes) } catch {}
  // 优先返回包含中文关键词的版本
  if (gbk.includes('镜下') || gbk.includes('野外')) return gbk
  if (utf8.includes('镜下') || utf8.includes('野外')) return utf8
  return gbk || utf8
}

export default function FileUploader({ onDataLoaded, onPhotosLoaded, onClear, theme }) {
  const { t } = useI18n()
  const [dragActive, setDragActive] = useState(false)
  const [status, setStatus] = useState('')
  const [fileList, setFileList] = useState(() => {
    try { return JSON.parse(localStorage.getItem(LS_FILES)) || [] } catch { return [] }
  })
  const [textMap, setTextMap] = useState(() => {
    try {
      const obj = JSON.parse(localStorage.getItem(LS_TEXTS))
      return obj ? new Map(Object.entries(obj)) : new Map()
    } catch { return new Map() }
  })
  const [editing, setEditing] = useState(null)

  // 刷新后用已保存的 textMap 重新解析数据
  useEffect(() => {
    if (textMap.size > 0) {
      try {
        onDataLoaded(parseAllFilesFromText(textMap))
      } catch {}
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const handleClear = async () => {
    localStorage.removeItem(LS_FILES)
    localStorage.removeItem(LS_TEXTS)
    await clearPhotos()
    setFileList([])
    setTextMap(new Map())
    setStatus('')
    onClear?.()
  }

  const parsePhotoFilename = (name, fullPath = '') => {
    const depthMatch = name.match(/(\d+(?:\.\d+)?)m/i)
    if (!depthMatch) return null
    const depth = parseFloat(depthMatch[1])
    console.log('[parsePhoto] name chars:', [...name].map(c => c + '(' + c.codePointAt(0) + ')').join(' '))
    const type = name.includes('野外') ? 'field' : 'micro'
    return { depth, type }
  }

  const processFiles = async (files) => {
    const bufferMap = new Map()
    const names = []
    const imgFiles = []

    for (const file of files) {
      if (file.name.endsWith('.zip')) {
        setStatus('解压 ZIP...')
        const zip = await JSZip.loadAsync(file, { decodeFileName: decodeZipFilename })
        for (const [path, entry] of Object.entries(zip.files)) {
          if (entry.dir) continue
          const name = path.split('/').pop()
          // JSZip 对非 UTF-8 zip 可能乱码，同时用 path 全路径匹配
          const fullPath = path
          if (name.endsWith('.txt')) {
            const buffer = await entry.async('arraybuffer')
            bufferMap.set(name, buffer)
            names.push(name)
          } else if (/\.(png|jpe?g|webp)$/i.test(name)) {
            const blob = await entry.async('blob')
            imgFiles.push({ name, blob, fullPath })
          }
        }
      } else if (file.name.endsWith('.txt')) {
        const buffer = await file.arrayBuffer()
        bufferMap.set(file.name, buffer)
        names.push(file.name)
      } else if (/\.(png|jpe?g|webp)$/i.test(file.name)) {
        imgFiles.push({ name: file.name, blob: file })
      }
    }

    // 处理图片
    if (imgFiles.length > 0 && onPhotosLoaded) {
      const photoImages = []
      await Promise.all(imgFiles.map(({ name, blob, fullPath }) => new Promise(resolve => {
        const meta = parsePhotoFilename(name, fullPath || name)
        if (!meta) return resolve()
        const url = URL.createObjectURL(blob)
        const img = new Image()
        img.onload = () => {
          photoImages.push({ ...meta, image: img, loaded: true, name })
          resolve()
        }
        img.onerror = resolve
        img.src = url
      })))
      if (photoImages.length > 0) {
        console.log('[PhotoLoader] loaded:', photoImages.map(p => `${p.name} depth=${p.depth} type=${p.type}`))
        onPhotosLoaded(photoImages)
      }
    }

    if (bufferMap.size === 0) {
      if (imgFiles.length > 0) setStatus(t('photosLoaded')(imgFiles.length))
      else setStatus(t('noTxt'))
      return
    }

    // decode and store text
    const newTextMap = new Map()
    for (const [name, buf] of bufferMap) {
      newTextMap.set(name, decodeGBK(buf))
    }

    setFileList(names)
    setTextMap(newTextMap)
    localStorage.setItem(LS_FILES, JSON.stringify(names))
    localStorage.setItem(LS_TEXTS, JSON.stringify(Object.fromEntries(newTextMap)))
    setStatus(t('parsing'))
    try {
      const wellData = parseAllFiles(bufferMap)
      setStatus(t('parseDone')(bufferMap.size))
      onDataLoaded(wellData)
    } catch (e) {
      setStatus(t('parseFail')(e.message))
    }
  }

  const handleSave = (filename, newText) => {
    const newTextMap = new Map(textMap)
    newTextMap.set(filename, newText)
    setTextMap(newTextMap)
    localStorage.setItem(LS_TEXTS, JSON.stringify(Object.fromEntries(newTextMap)))
    setEditing(null)
    try {
      const wellData = parseAllFilesFromText(newTextMap)
      setStatus(t('updated'))
      onDataLoaded(wellData)
    } catch (e) {
      setStatus(t('parseFail')(e.message))
    }
  }

  const handleDrag = (e) => {
    e.preventDefault(); e.stopPropagation()
    setDragActive(e.type === 'dragenter' || e.type === 'dragover')
  }

  const handleDrop = (e) => {
    e.preventDefault(); e.stopPropagation()
    setDragActive(false)
    processFiles(e.dataTransfer.files)
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', gap: '12px' }}>
      <div
        onDragEnter={handleDrag} onDragLeave={handleDrag}
        onDragOver={handleDrag} onDrop={handleDrop}
        style={{
          height: '120px', border: `1px dashed ${dragActive ? '#3b82f6' : 'var(--border)'}`,
          borderRadius: '8px', background: dragActive ? 'rgba(59,130,246,0.08)' : 'var(--item-bg)',
          display: 'flex', flexDirection: 'column', alignItems: 'center',
          justifyContent: 'center', gap: '4px', transition: 'all 0.2s', cursor: 'pointer',
        }}
      >
        <svg width="32" height="32" fill="none" stroke="#475569" strokeWidth="1.5" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
        </svg>
        <p style={{ margin: 0, color: '#475569', fontSize: '14px', textAlign: 'center' }}>{t('dropHere')}</p>
        <label style={{ minWidth: '130px', padding: '6px 16px', background: 'linear-gradient(135deg,#2563eb,#1d4ed8)', color: '#fff', borderRadius: '6px', cursor: 'pointer', fontSize: '14px', fontWeight: '600', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 16V5m0 0l-4 4m4-4l4 4M5 16v2a1 1 0 001 1h12a1 1 0 001-1v-2" />
          </svg>
          <span>{t('importData')}</span>
          <input type="file" style={{ display: 'none' }} multiple
            onChange={(e) => processFiles(e.target.files)} />
        </label>
      </div>

      {status && (
        <p style={{ margin: 0, fontSize: '14px', color: status.includes('error') || status.includes('失败') ? '#f87171' : '#34d399' }}>{status}</p>
      )}

      {fileList.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', flex: 1, minHeight: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ fontSize: '14px', color: 'var(--text)', fontWeight: 600, letterSpacing: '0.02em' }}>
              {t('fileList')}
            </div>
            <button
              onClick={handleClear}
              style={{
                background: 'none', border: 'none', color: 'var(--sub)',
                padding: '2px 4px', fontSize: '14px', cursor: 'pointer',
                display: 'flex', alignItems: 'center', gap: 4,
              }}
            >
              <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4a1 1 0 011-1h4a1 1 0 011 1v2"/>
              </svg>
              {t('clearData')}
            </button>
          </div>
          <ul className="file-list-scrollbar" style={{ margin: 0, padding: 0, listStyle: 'none', fontSize: '14px', color: 'var(--sub)', flex: 1, overflowY: 'auto', minHeight: 0 }}>
          {fileList.map(name => (
            <li key={name} style={{ display: 'flex', alignItems: 'center', gap: '4px', padding: '2px 4px', borderRadius: '4px', transition: 'background 0.15s' }}
              onMouseEnter={e => { e.currentTarget.style.background = 'var(--hover-bg, rgba(99,102,241,0.08))'; e.currentTarget.querySelector('.edit-btn').style.opacity = '1' }}
              onMouseLeave={e => { e.currentTarget.style.background = ''; e.currentTarget.querySelector('.edit-btn').style.opacity = '0' }}
            >
              <svg viewBox="0 0 1024 1024" width="14" height="14" style={{ flexShrink: 0, fill: '#9ca3af' }}>
                <path d="M909.3 269.3L658.8 18.8C646.7 6.7 630.5 0 613.5 0H144c-26.5 0-48 21.5-48 48v264c0 4.4-3.6 8-8 8H16c-8.8 0-16 7.2-16 16v544c0 8.8 7.2 16 16 16h80c0 35.3 14.3 67.3 37.5 90.5 23.2 23.2 55.2 37.5 90.5 37.5h656c26.5 0 48-21.5 48-48V314.5c0-17-6.7-33.2-18.7-45.2zM704 154.5l69.5 69.5H708c-2.2 0-4-1.8-4-4v-65.5zM188.5 527.1v-46.8h210.3v46.8h-76.6v221.5h-57.3V527.1h-76.4zM864 952c0 4.4-3.6 8-8 8H224c-35.3 0-64-28.7-64-64h400c8.8 0 16-7.2 16-16V336c0-8.8-7.2-16-16-16H168c-4.4 0-8-3.6-8-8V72c0-4.4 3.6-8 8-8h408c35.3 0 64 28.6 64 64v144c0 8.8 7.2 16 16 16h144c35.3 0 64 28.6 64 64v600z"/>
              </svg>
              <span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: 'var(--item-text)' }}>{name}</span>
              <button
                className="edit-btn"
                onClick={() => setEditing(name)}
                title={t('edit')}
                style={{
                  flexShrink: 0, background: 'none', border: 'none',
                  color: '#60a5fa', cursor: 'pointer', padding: '1px 4px',
                  fontSize: '14px', borderRadius: '3px',
                  opacity: 0, transition: 'opacity 0.15s',
                  display: 'flex', alignItems: 'center',
                }}
              >
                <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/>
                  <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/>
                </svg>
              </button>
            </li>
          ))}
          </ul>
        </div>
      )}

      {editing && (
        <TextEditor
          filename={editing}
          content={textMap.get(editing) || ''}
          onSave={(newText) => handleSave(editing, newText)}
          onClose={() => setEditing(null)}
          theme={theme}
        />
      )}
    </div>
  )
}
