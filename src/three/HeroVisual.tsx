import { Component, Suspense, lazy, useEffect, useState, type ReactNode } from 'react'
import { usePrefersReducedMotion } from '../hooks/useMediaQuery'
import { StaticBolt } from './StaticBolt'
import type { Finish } from './HeroScene'

const HeroScene = lazy(() => import('./HeroScene'))

function canRun3D(): boolean {
  try {
    const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } }
    if (nav.connection?.saveData) return false
    if (typeof nav.deviceMemory === 'number' && nav.deviceMemory < 2) return false
    if ((nav.hardwareConcurrency ?? 4) < 2) return false
    const c = document.createElement('canvas')
    const gl = c.getContext('webgl2') ?? c.getContext('webgl')
    return Boolean(gl)
  } catch {
    return false
  }
}

class SceneBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  override state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  override render() {
    return this.state.failed ? this.props.fallback : this.props.children
  }
}

/**
 * Hero-візуал: 3D завантажується ліниво після першого рендера (не блокує LCP).
 * Fallback — статичний SVG-болт для слабких пристроїв, Save-Data,
 * відсутнього WebGL або prefers-reduced-motion.
 */
export function HeroVisual({ finish, exploded }: { finish: Finish; exploded: boolean }) {
  const reduced = usePrefersReducedMotion()
  const [mode, setMode] = useState<'pending' | '3d' | 'static'>('pending')

  useEffect(() => {
    if (reduced || !canRun3D()) {
      setMode('static')
      return
    }
    const idle = (cb: () => void) =>
      typeof window.requestIdleCallback === 'function'
        ? window.requestIdleCallback(cb, { timeout: 1200 })
        : window.setTimeout(cb, 300)
    idle(() => setMode('3d'))
  }, [reduced])

  const fallback = <StaticBolt />

  if (mode !== '3d') return <div className="absolute inset-0">{mode === 'static' ? fallback : null}</div>

  return (
    <SceneBoundary fallback={fallback}>
      <Suspense fallback={null}>
        <HeroScene reduced={reduced} finish={finish} exploded={exploded} />
      </Suspense>
    </SceneBoundary>
  )
}
