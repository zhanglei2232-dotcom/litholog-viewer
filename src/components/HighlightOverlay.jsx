import { useRef, useEffect } from 'react'

function drawLabelBubble(ctx, text, x, y) {
  const padding = 6
  const fontSize = 11
  ctx.font = `${fontSize}px Arial`
  const textWidth = ctx.measureText(text).width
  const bw = textWidth + padding * 2
  const bh = fontSize + padding * 2

  ctx.fillStyle = 'rgba(0,0,0,0.75)'
  ctx.beginPath()
  ctx.roundRect(x, y, bw, bh, 4)
  ctx.fill()

  ctx.fillStyle = '#FFD700'
  ctx.textAlign = 'left'
  ctx.fillText(text, x + padding, y + padding + fontSize - 2)
}

export default function HighlightOverlay({ regions, containerRef, focusPoint }) {
  const overlayRef = useRef(null)
  const rafRef = useRef(null)
  const frameRef = useRef(0)

  // Ripple animation for focusPoint
  useEffect(() => {
    if (!overlayRef.current || !containerRef.current || !focusPoint) return
    const overlay = overlayRef.current
    const container = containerRef.current
    overlay.width = container.scrollWidth
    overlay.height = container.scrollHeight

    let start = null
    const DURATION = 1800
    const MAX_R = 48

    const draw = (ts) => {
      if (!start) start = ts
      const elapsed = (ts - start) % DURATION
      const ctx = overlay.getContext('2d')
      ctx.clearRect(0, 0, overlay.width, overlay.height)

      // draw 3 ripple rings offset in time
      for (let i = 0; i < 3; i++) {
        const t = ((elapsed - i * (DURATION / 3)) + DURATION) % DURATION
        const progress = t / DURATION
        const r = progress * MAX_R
        const alpha = (1 - progress) * 0.7
        ctx.beginPath()
        ctx.arc(focusPoint.x, focusPoint.y, r, 0, Math.PI * 2)
        ctx.strokeStyle = `rgba(255, 100, 0, ${alpha})`
        ctx.lineWidth = 2.5
        ctx.stroke()
      }

      // center dot
      ctx.beginPath()
      ctx.arc(focusPoint.x, focusPoint.y, 5, 0, Math.PI * 2)
      ctx.fillStyle = '#FF4500'
      ctx.fill()

      rafRef.current = requestAnimationFrame(draw)
    }

    rafRef.current = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(rafRef.current)
  }, [focusPoint, containerRef])

  useEffect(() => {
    if (!overlayRef.current || !containerRef.current) return
    if (!regions || regions.length === 0) {
      if (!focusPoint) {
        const ctx = overlayRef.current.getContext('2d')
        ctx.clearRect(0, 0, overlayRef.current.width, overlayRef.current.height)
      }
      return
    }

    const overlay = overlayRef.current
    const container = containerRef.current
    overlay.width = container.scrollWidth
    overlay.height = container.scrollHeight

    const draw = () => {
      const ctx = overlay.getContext('2d')
      ctx.clearRect(0, 0, overlay.width, overlay.height)

      regions.forEach((region, index) => {
        ctx.fillStyle = 'rgba(255, 200, 0, 0.15)'
        ctx.fillRect(region.x, region.y, region.width, region.height)

        ctx.strokeStyle = '#FF6B00'
        ctx.lineWidth = 2
        ctx.setLineDash([8, 4])
        ctx.lineDashOffset = -frameRef.current * 0.5
        ctx.strokeRect(region.x, region.y, region.width, region.height)
        ctx.setLineDash([])

        const cx = region.x + 12, cy = region.y + 12
        ctx.fillStyle = '#FF3300'
        ctx.beginPath()
        ctx.arc(cx, cy, 10, 0, Math.PI * 2)
        ctx.fill()
        ctx.fillStyle = 'white'
        ctx.font = 'bold 11px Arial'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText(index + 1, cx, cy)

        if (region.label) {
          drawLabelBubble(ctx, region.label, region.x + region.width + 8, region.y)
        }
      })

      frameRef.current++
      rafRef.current = requestAnimationFrame(draw)
    }

    rafRef.current = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(rafRef.current)
  }, [regions, containerRef])

  return (
    <canvas
      ref={overlayRef}
      style={{ position: 'absolute', top: 0, left: 0, pointerEvents: 'none', zIndex: 100 }}
    />
  )
}
