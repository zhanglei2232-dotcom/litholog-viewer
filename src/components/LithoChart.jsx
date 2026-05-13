import { useRef, useEffect, useState, useCallback } from 'react'
import { renderChart } from '../renderer/index.js'
import { getDepthRange } from '../renderer/utils/depthToY.js'
import HighlightOverlay from './HighlightOverlay.jsx'
import VisionChatPanel from './VisionChatPanel.jsx'
import { useI18n } from '../i18n.js'

export default function LithoChart({ wellData, theme }) {
  const canvasRef = useRef(null)
  const containerRef = useRef(null)
  const [ppm, setPpm] = useState(2)
  const [zoom, setZoom] = useState(1)
  const [highlightRegions, setHighlightRegions] = useState([])
  const [focusPoint, setFocusPoint] = useState(null)
  const colLayoutRef = useRef({})
  const paddingTopRef = useRef(0)
  const bgImgRef = useRef(null)
  const { t } = useI18n()
  const lang = useI18n(s => s.lang)

  const [bgLoaded, setBgLoaded] = useState(false)

  useEffect(() => {
    const img = new Image()
    img.src = './chart-bg.png'
    img.onload = () => { bgImgRef.current = img; setBgLoaded(true) }
  }, [])

  useEffect(() => {
    const handler = (e) => { if (e.key === 'Escape') { setHighlightRegions([]); setFocusPoint(null) } }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [])

  const handleFocus = useCallback((depth, colKey = 'porosity') => {
    if (!wellData || !canvasRef.current || !containerRef.current) return
    const { minDepth, maxDepth } = getDepthRange(wellData)
    if (!Number.isFinite(minDepth) || maxDepth <= minDepth) return
    const canvas = canvasRef.current
    const container = containerRef.current
    const ratio = (depth - minDepth) / (maxDepth - minDepth)
    const paddingTop = paddingTopRef.current
    const y = paddingTop + (depth - minDepth) * (ppm * zoom)
    const col = colLayoutRef.current[colKey]
    const x = col ? col.x + col.width / 2 : canvas.clientWidth / 2
    setFocusPoint({ x, y })
    container.scrollTo({ top: Math.max(0, y - container.clientHeight / 2), behavior: 'smooth' })
  }, [wellData])

  useEffect(() => {
    if (!wellData || !canvasRef.current || !containerRef.current) return
    const render = () => {
      const containerWidth = containerRef.current.clientWidth
      const result = renderChart(canvasRef.current, wellData, {
        pixelsPerMeter: ppm * zoom,
        containerWidth: containerWidth * zoom,
        paddingBottom: 0,
        bgImage: bgImgRef.current,
      })
      if (result?.colLayout) colLayoutRef.current = result.colLayout
      if (result?.paddingTop != null) paddingTopRef.current = result.paddingTop
    }
    render()
    const ro = new ResizeObserver(render)
    ro.observe(containerRef.current)
    return () => ro.disconnect()
  }, [wellData, ppm, zoom, lang, bgLoaded])

  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    let dragging = false, startX = 0, startY = 0, scrollX = 0, scrollY = 0
    const onDown = e => {
      if (e.button !== 0) return
      e.preventDefault()
      dragging = true
      startX = e.clientX; startY = e.clientY
      scrollX = el.scrollLeft; scrollY = el.scrollTop
      el.style.cursor = 'grabbing'
      el.setPointerCapture(e.pointerId)
    }
    const onMove = e => {
      if (!dragging) return
      el.scrollLeft = scrollX - (e.clientX - startX)
      el.scrollTop  = scrollY - (e.clientY - startY)
    }
    const onUp = () => { dragging = false; el.style.cursor = '' }
    el.addEventListener('pointerdown', onDown)
    el.addEventListener('pointermove', onMove)
    el.addEventListener('pointerup', onUp)
    el.addEventListener('pointercancel', onUp)
    return () => {
      el.removeEventListener('pointerdown', onDown)
      el.removeEventListener('pointermove', onMove)
      el.removeEventListener('pointerup', onUp)
      el.removeEventListener('pointercancel', onUp)
    }
  }, [])

  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    const onWheel = e => {
      if (!e.ctrlKey) return
      e.preventDefault()
      setZoom(z => Math.min(5, Math.max(0.2, z * (e.deltaY < 0 ? 1.1 : 0.9))))
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [])

  const exportPng = useCallback(() => {
    if (!canvasRef.current) return
    canvasRef.current.toBlob(blob => {
      const a = document.createElement('a')
      a.href = URL.createObjectURL(blob)
      a.download = 'litholog.png'
      a.click()
    })
  }, [])

  if (!wellData) return null

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', gap: '12px' }}>
      {/* 工具栏 */}
      <div style={{
        display: 'flex', gap: '6px', alignItems: 'center',
        background: 'var(--side-bg)', border: '1px solid var(--border)',
        borderRadius: '8px', padding: '8px 12px', flexShrink: 0,
      }}>
        <span style={{ fontSize: '14px', color: 'var(--sub)', marginRight: '4px', letterSpacing: '0.06em', textTransform: 'uppercase' }}>{t('depth')}</span>
        <button onClick={() => setPpm(p => Math.min(50, p + 2))} style={btnStyle}>+</button>
        <span style={{ fontSize: '14px', color: 'var(--sub)', minWidth: '52px', textAlign: 'center' }}>{ppm} px/m</span>
        <button onClick={() => setPpm(p => Math.max(2, p - 2))} style={btnStyle}>−</button>
        <div style={{ width: '1px', height: '18px', background: 'var(--border)', margin: '0 6px' }} />
        <span style={{ fontSize: '14px', color: 'var(--sub)', marginRight: '4px', letterSpacing: '0.06em', textTransform: 'uppercase' }}>{t('zoomLabel')}</span>
        <button onClick={() => setZoom(z => Math.min(5, +(z * 1.2).toFixed(2)))} style={btnStyle}>{t('zoomIn')}</button>
        <span style={{ fontSize: '14px', color: 'var(--sub)', minWidth: '40px', textAlign: 'center' }}>{Math.round(zoom * 100)}%</span>
        <button onClick={() => setZoom(z => Math.max(0.2, +(z / 1.2).toFixed(2)))} style={btnStyle}>{t('zoomOut')}</button>
        <button onClick={() => setZoom(1)} style={btnStyle}>{t('reset')}</button>
        <div style={{ flex: 1 }} />
        <button onClick={exportPng} style={exportBtnStyle}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v11m0 0l-4-4m4 4l4-4M5 21h14" />
          </svg>
          <span>{t('exportPngBtn')}</span>
        </button>
      </div>
      {/* 图表容器 */}
      <div ref={containerRef} onClick={() => { setHighlightRegions([]); setFocusPoint(null) }} style={{
        flex: 1, overflow: 'auto', position: 'relative',
        border: '1px solid #2d3748', borderRadius: '8px',
        background: bgLoaded ? `url('./chart-bg.png') repeat` : '#fff', userSelect: 'none', overscrollBehavior: 'contain',
      }}>
        <canvas ref={canvasRef} style={{ display: 'block' }} />
        <HighlightOverlay regions={highlightRegions} containerRef={containerRef} focusPoint={focusPoint} />
      </div>
      <VisionChatPanel
        chartContainerRef={containerRef}
        wellData={wellData}
        onHighlight={setHighlightRegions}
        onFocus={handleFocus}
        theme={theme}
      />
    </div>
  )
}

const btnStyle = {
  padding: '4px 10px', border: '1px solid var(--border)', borderRadius: '5px',
  background: 'var(--item-bg)', color: 'var(--sub)', cursor: 'pointer', fontSize: '14px',
  transition: 'all 0.15s',
}

const exportBtnStyle = {
  padding: '0 14px', border: '1px solid #1d4ed8', borderRadius: '5px',
  background: 'linear-gradient(135deg, #2563eb, #1d4ed8)', color: '#fff',
  cursor: 'pointer', fontSize: '14px', fontWeight: '500',
  display: 'inline-flex', alignItems: 'center', gap: '6px',
  height: '32px',
}
