import { useState, useEffect } from 'react'
import FileUploader from './components/FileUploader.jsx'
import LithoChart from './components/LithoChart.jsx'
import LoginPage from './components/LoginPage.jsx'
import SettingsPage from './components/SettingsPage.jsx'
import { useWellData } from './store/useWellData.js'
import { savePhotos, loadPhotos } from './store/photoDB.js'
import { useI18n } from './i18n.js'
import JSZip from 'jszip'
import { parseAllFiles } from './parser/index.js'
import { decodeGBK } from './parser/gbkDecoder.js'

function decodeZipFilename(bytes) {
  let gbk = '', utf8 = ''
  try { gbk = new TextDecoder('gbk').decode(bytes) } catch {}
  try { utf8 = new TextDecoder('utf-8').decode(bytes) } catch {}
  if (gbk.includes('镜下') || gbk.includes('野外')) return gbk
  if (utf8.includes('镜下') || utf8.includes('野外')) return utf8
  return gbk || utf8
}

async function loadZip(url) {
  const blob = await fetch(url).then(r => r.blob())
  return JSZip.loadAsync(blob, { decodeFileName: decodeZipFilename })
}

function App() {
  const storeWellData = useWellData(s => s.wellData)
  const setStoreWellData = useWellData(s => s.setWellData)
  const [wellData, setWellData] = useState(storeWellData)
  const { t, lang, toggleLang } = useI18n()
  const [loggedIn, setLoggedIn] = useState(() => !!sessionStorage.getItem('logged_in'))
  const [showSettings, setShowSettings] = useState(false)
  const [theme, setTheme] = useState(() => localStorage.getItem('app_theme') || 'light')

  function handleThemeChange(t) {
    setTheme(t)
    localStorage.setItem('app_theme', t)
  }

  useEffect(() => {
    document.body.setAttribute('data-theme', theme)
  }, [theme])

  const isDark = theme === 'dark'
  const bg = isDark ? '#0f1117' : '#f8fafc'
  const sideBg = isDark ? '#161b27' : '#ffffff'
  const border = isDark ? '#2d3748' : '#e2e8f0'
  const textColor = isDark ? '#e2e8f0' : '#0f172a'
  const subColor = isDark ? '#94a3b8' : '#475569'

  // 刷新后从 IndexedDB 恢复图片；首次访问时加载默认数据
  useEffect(() => {
    if (storeWellData) {
      loadPhotos().then(photoImages => {
        const next = photoImages.length > 0 ? { ...storeWellData, photoImages } : storeWellData
        setWellData(next)
        if (photoImages.length > 0) setStoreWellData(next)
      })
      return
    }
    // 首次：直接解析默认 ZIP
    async function loadDefaults() {
      try {
        // 1. 解析数据 ZIP
        const dataZip = await loadZip('./default-data.zip')
        const bufferMap = new Map()
        for (const [path, entry] of Object.entries(dataZip.files)) {
          if (entry.dir) continue
          const name = path.split('/').pop()
          if (name.endsWith('.txt')) bufferMap.set(name, await entry.async('arraybuffer'))
        }
        if (bufferMap.size === 0) return
        const parsed = parseAllFiles(bufferMap)
        // 保存 textMap 到 localStorage
        const textMap = new Map()
        for (const [name, buf] of bufferMap) textMap.set(name, decodeGBK(buf))
        localStorage.setItem('well-file-list', JSON.stringify([...bufferMap.keys()]))
        localStorage.setItem('well-text-map', JSON.stringify(Object.fromEntries(textMap)))

        // 2. 解析图片 ZIP
        const photoZip = await loadZip('./default-photos.zip')
        const photoImages = []
        await Promise.all(Object.entries(photoZip.files).map(async ([path, entry]) => {
          if (entry.dir) return
          const name = path.split('/').pop()
          if (!/\.(png|jpe?g|webp)$/i.test(name)) return
          const depthMatch = name.match(/(\d+(?:\.\d+)?)m/i)
          if (!depthMatch) return
          const depth = parseFloat(depthMatch[1])
          const type = name.includes('野外') ? 'field' : 'micro'
          const blob = await entry.async('blob')
          await new Promise(resolve => {
            const url = URL.createObjectURL(blob)
            const img = new Image()
            img.onload = () => { photoImages.push({ depth, type, image: img, loaded: true, name }); resolve() }
            img.onerror = resolve
            img.src = url
          })
        }))

        const next = photoImages.length > 0 ? { ...parsed, photoImages } : parsed
        if (photoImages.length > 0) await savePhotos(photoImages)
        setStoreWellData(next)
        setWellData(next)
      } catch (e) {
        console.warn('默认数据加载失败', e)
      }
    }
    loadDefaults()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  function handleDataLoaded(data) {
    setWellData(prev => {
      const next = prev?.photoImages ? { ...data, photoImages: prev.photoImages } : data
      setStoreWellData(next)
      return next
    })
  }

  function handlePhotosLoaded(photoImages) {
    savePhotos(photoImages)
    setWellData(prev => {
      if (!prev) return prev
      const next = { ...prev, photoImages }
      setStoreWellData(next)
      return next
    })
  }

  function handleClear() {
    setWellData(null)
    setStoreWellData(null)
  }

  if (!loggedIn) {
    return <LoginPage onLogin={() => { sessionStorage.setItem('logged_in', '1'); setLoggedIn(true) }} theme={theme} />
  }

  return (
    <>
    <div style={{
      display: 'flex', flexDirection: 'row', height: '100vh', width: '100%',
      background: bg, fontFamily: "'Segoe UI', system-ui, sans-serif",
      color: textColor,
      '--bg': bg, '--side-bg': sideBg, '--border': border,
      '--text': textColor, '--sub': subColor,
      '--input-bg': isDark ? '#0f1117' : '#f1f5f9',
      '--item-bg': isDark ? '#1a2035' : '#f1f5f9',
      '--item-text': isDark ? '#cbd5e1' : '#334155',
    }}>
      {/* 左侧面板 */}
      <div style={{
        width: '220px', flexShrink: 0,
        background: sideBg,
        borderRight: `1px solid ${border}`,
        padding: '16px 16px 24px',
        display: 'flex', flexDirection: 'column', gap: '20px',
      }}>
        <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', gap: '10px', marginTop: isDark ? '-4px' : '-10px' }}>
          <img src={isDark ? "./vertechs-logo-clean.png" : "./logo.png"} alt="VerTechs" style={{ height: isDark ? 32 : 40, width: 'auto', objectFit: 'contain', display: 'block', flexShrink: 0 }} />
          <span style={{ fontSize: '16px', fontWeight: '600', color: textColor, letterSpacing: '0.05em', whiteSpace: 'nowrap' }}>{t('appTitle')}</span>
        </div>
        <FileUploader onDataLoaded={handleDataLoaded} onPhotosLoaded={handlePhotosLoaded} onClear={handleClear} theme={theme} />
      </div>

      {/* 右侧主区域 */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', background: bg }}>
        {/* 顶部标题栏 */}
        <div style={{
          height: '52px', flexShrink: 0,
          background: sideBg,
          borderBottom: `1px solid ${border}`,
          display: 'flex', alignItems: 'center', padding: '0 24px', gap: '12px',
        }}>
          <div style={{ width: '4px', height: '18px', background: 'linear-gradient(180deg, #3b82f6, #1d4ed8)', borderRadius: '2px' }} />
          <span style={{ fontSize: '15px', fontWeight: '600', color: textColor, letterSpacing: '0.02em' }}>{t('chartTitle')}</span>
          {wellData && (
            <span style={{ marginLeft: '8px', fontSize: '14px', color: '#3b82f6', background: 'rgba(59,130,246,0.12)', padding: '2px 10px', borderRadius: '20px', border: '1px solid rgba(59,130,246,0.3)' }}>
              {t('loaded')}
            </span>
          )}
          <div style={{ flex: 1 }} />
          <button onClick={toggleLang} style={{ padding: '4px 12px', fontSize: '14px', background: sideBg, border: `1px solid ${border}`, borderRadius: '6px', color: subColor, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 5 }}>
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 010 20M12 2a15.3 15.3 0 000 20"/></svg>
            {lang === 'zh' ? 'EN' : '中文'}
          </button>
          <button onClick={() => setShowSettings(true)} style={{ padding: '4px 12px', fontSize: '14px', background: sideBg, border: `1px solid ${border}`, borderRadius: '6px', color: subColor, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 5 }}>
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z"/></svg>
            {lang === 'zh' ? '设置' : 'Settings'}
          </button>
          <button onClick={() => { sessionStorage.removeItem('logged_in'); setLoggedIn(false) }} style={{ padding: '4px 12px', fontSize: '14px', background: sideBg, border: `1px solid ${border}`, borderRadius: '6px', color: subColor, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 5 }}>
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
            {t('logout') ?? '退出登录'}
          </button>
        </div>

        {/* 图表区域 */}
        <div style={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column', padding: '16px' }}>
          {wellData ? (
            <LithoChart wellData={wellData} theme={theme} />
          ) : (
            <div style={{
              flex: 1, borderRadius: '8px',
              border: `1px dashed ${border}`,
              background: sideBg,
              display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: '12px',
            }}>
              <svg width="48" height="48" fill="none" stroke="#334155" strokeWidth="1.5" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
              <p style={{ margin: 0, color: subColor, fontSize: '14px' }}>{t('noData')}</p>
            </div>
          )}
        </div>
      </div>
    </div>
      {showSettings && <SettingsPage onClose={() => setShowSettings(false)} theme={theme} onThemeChange={handleThemeChange} />}
    </>
  )
}

export default App

