import { useCallback, useEffect, useRef, useState } from 'react'

export const MIN_ZOOM = 1
export const MAX_ZOOM = 16

export function clampZoom(k) {
  if (!Number.isFinite(k)) return MIN_ZOOM
  return Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, k))
}

export function clampPan(tx, ty, k, width, height) {
  const minX = Math.min(0, width * (1 - k))
  const minY = Math.min(0, height * (1 - k))
  return {
    tx: Math.max(minX, Math.min(0, Number.isFinite(tx) ? tx : 0)),
    ty: Math.max(minY, Math.min(0, Number.isFinite(ty) ? ty : 0))
  }
}

/**
 * Anchored zoom: t' = p - (p - t) * (k'/k), followed by pan clamping.
 */
export function zoomAtPoint(state, nextK, anchorX, anchorY, width, height) {
  const k2 = clampZoom(nextK)
  const ratio = k2 / (state.k || 1)
  const rawTx = anchorX - (anchorX - state.tx) * ratio
  const rawTy = anchorY - (anchorY - state.ty) * ratio
  const clamped = clampPan(rawTx, rawTy, k2, width, height)
  return { k: k2, tx: clamped.tx, ty: clamped.ty }
}

export function panState(state, dxSvg, dySvg, width, height) {
  const clamped = clampPan(state.tx + dxSvg, state.ty + dySvg, state.k, width, height)
  return { k: state.k, tx: clamped.tx, ty: clamped.ty }
}

export function useMapZoom({ width, height, svgRef }) {
  const [transform, setTransform] = useState({ k: 1, tx: 0, ty: 0 })
  const pointersRef = useRef(new Map())
  const pinchStartRef = useRef(null)

  const clientToSvg = useCallback((clientX, clientY) => {
    const svg = svgRef.current
    if (!svg) return { x: width / 2, y: height / 2 }
    const rect = svg.getBoundingClientRect()
    if (!rect.width || !rect.height) return { x: width / 2, y: height / 2 }
    return {
      x: ((clientX - rect.left) / rect.width) * width,
      y: ((clientY - rect.top) / rect.height) * height
    }
  }, [svgRef, width, height])

  const zoomToPoint = useCallback((svgX, svgY, targetK) => {
    setTransform((prev) => zoomAtPoint(prev, targetK, svgX, svgY, width, height))
  }, [width, height])

  const zoomIn = useCallback(() => {
    setTransform((prev) => zoomAtPoint(prev, prev.k * 1.6, width / 2, height / 2, width, height))
  }, [width, height])

  const zoomOut = useCallback(() => {
    setTransform((prev) => zoomAtPoint(prev, prev.k / 1.6, width / 2, height / 2, width, height))
  }, [width, height])

  const resetZoom = useCallback(() => {
    setTransform({ k: 1, tx: 0, ty: 0 })
  }, [])

  const panBySvg = useCallback((dxSvg, dySvg) => {
    setTransform((prev) => panState(prev, dxSvg, dySvg, width, height))
  }, [width, height])

  useEffect(() => {
    const svg = svgRef.current
    if (!svg) return undefined

    const handleWheel = (e) => {
      e.preventDefault()
      const factor = e.deltaY < 0 ? 1.25 : 0.8
      const pt = clientToSvg(e.clientX, e.clientY)
      setTransform((prev) => zoomAtPoint(prev, prev.k * factor, pt.x, pt.y, width, height))
    }

    svg.addEventListener('wheel', handleWheel, { passive: false })
    return () => svg.removeEventListener('wheel', handleWheel)
  }, [svgRef, clientToSvg, width, height])

  const onPointerDown = useCallback((e) => {
    if (e.button !== undefined && e.button !== 0 && e.pointerType === 'mouse') return
    try {
      e.currentTarget.setPointerCapture?.(e.pointerId)
    } catch {
      // ignore synthetic pointer capture errors
    }
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (pointersRef.current.size === 2) {
      const pts = Array.from(pointersRef.current.values())
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y) || 1
      pinchStartRef.current = { dist }
    }
  }, [])

  const onPointerMove = useCallback((e) => {
    const prevPtr = pointersRef.current.get(e.pointerId)
    if (!prevPtr) return
    const nextPtr = { x: e.clientX, y: e.clientY }
    pointersRef.current.set(e.pointerId, nextPtr)

    const svg = svgRef.current
    if (!svg) return
    const rect = svg.getBoundingClientRect()
    if (!rect.width || !rect.height) return

    if (pointersRef.current.size === 2) {
      const pts = Array.from(pointersRef.current.values())
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y) || 1
      const midClientX = (pts[0].x + pts[1].x) / 2
      const midClientY = (pts[0].y + pts[1].y) / 2
      const anchor = clientToSvg(midClientX, midClientY)
      const prevDist = pinchStartRef.current?.dist || dist
      const ratio = dist / prevDist
      pinchStartRef.current = { dist }
      if (Math.abs(ratio - 1) > 0.002) {
        setTransform((prev) => zoomAtPoint(prev, prev.k * ratio, anchor.x, anchor.y, width, height))
      }
      return
    }

    if (pointersRef.current.size === 1) {
      const dxSvg = ((nextPtr.x - prevPtr.x) / rect.width) * width
      const dySvg = ((nextPtr.y - prevPtr.y) / rect.height) * height
      if (dxSvg !== 0 || dySvg !== 0) {
        setTransform((prev) => panState(prev, dxSvg, dySvg, width, height))
      }
    }
  }, [svgRef, clientToSvg, width, height])

  const onPointerUpOrCancel = useCallback((e) => {
    pointersRef.current.delete(e.pointerId)
    if (pointersRef.current.size < 2) {
      pinchStartRef.current = null
    }
  }, [])

  const onDoubleClick = useCallback((e) => {
    const pt = clientToSvg(e.clientX, e.clientY)
    setTransform((prev) => {
      if (prev.k >= MAX_ZOOM - 0.5) return { k: 1, tx: 0, ty: 0 }
      return zoomAtPoint(prev, prev.k * 2, pt.x, pt.y, width, height)
    })
  }, [clientToSvg, width, height])

  const onKeyDown = useCallback((e) => {
    const tag = e.target?.tagName
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return

    if (e.key === '+' || e.key === '=' || e.code === 'NumpadAdd') {
      e.preventDefault()
      zoomIn()
    } else if (e.key === '-' || e.key === '_' || e.code === 'NumpadSubtract') {
      e.preventDefault()
      zoomOut()
    } else if (e.key === '0' || e.code === 'Numpad0') {
      e.preventDefault()
      resetZoom()
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault()
      panBySvg(width * 0.12, 0)
    } else if (e.key === 'ArrowRight') {
      e.preventDefault()
      panBySvg(-width * 0.12, 0)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      panBySvg(0, height * 0.12)
    } else if (e.key === 'ArrowDown') {
      e.preventDefault()
      panBySvg(0, -height * 0.12)
    }
  }, [zoomIn, zoomOut, resetZoom, panBySvg, width, height])

  return {
    transform,
    zoomIn,
    zoomOut,
    resetZoom,
    zoomToPoint,
    handlers: {
      onPointerDown,
      onPointerMove,
      onPointerUp: onPointerUpOrCancel,
      onPointerCancel: onPointerUpOrCancel,
      onDoubleClick,
      onKeyDown
    }
  }
}
