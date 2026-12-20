import { useEffect, useMemo, useRef, useState, type RefObject } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { ContactShadows, Environment, Lightformer } from '@react-three/drei'
import * as THREE from 'three'
import { hexBody, threadedShank, washer } from './geometry'
import type { Coating } from '../types'

/* ================================================================
   Збірка DIN 933 М10 + шайба DIN 9021 + гайка М10. Уся геометрія процедурна
   (0 мережевих запитів). Гайка накручується по різьбі: кут = хід / крок × 2π.
   Режим «Розібрати» рознімає вузол уздовж осі й показує підписи.
   Продуктивність: dpr ≤ 1.5, рендер зупиняється поза екраном і у фоновій вкладці,
   геометрія та матеріали звільняються при розмонтуванні.
================================================================ */

export type Finish = Coating

const PITCH = 0.15
const LENGTH = 5
const HEAD_H = 0.64
const NUT_H = 0.8
const WASHER_T = 0.25
const NUT_TOP_LOOSE = -LENGTH + NUT_H + 0.35
const NUT_TOP_TIGHT = -2.05

const MATERIALS: Record<Finish, THREE.MeshPhysicalMaterialParameters> = {
  Цинк: { color: '#d6dce2', metalness: 0.95, roughness: 0.2, clearcoat: 0.2, clearcoatRoughness: 0.3 },
  'Жовтий цинк': { color: '#d8b44a', metalness: 0.92, roughness: 0.22, clearcoat: 0.55, clearcoatRoughness: 0.16, iridescence: 0.55, iridescenceIOR: 1.45, iridescenceThicknessRange: [180, 520] },
  Оксидоване: { color: '#2d3034', metalness: 0.82, roughness: 0.34, clearcoat: 0.7, clearcoatRoughness: 0.25 },
}

function useAssets() {
  const assets = useMemo(() => {
    const head = hexBody({ flat: 0.8, height: HEAD_H, chamferTop: true, chamferBottom: false })
    head.translate(0, HEAD_H / 2, 0)
    const shank = threadedShank({ rMajor: 0.5, pitch: PITCH, length: LENGTH, runout: 0.32 })
    const nut = hexBody({ flat: 0.8, height: NUT_H, holeR: 0.5, chamferTop: true, chamferBottom: true })
    nut.translate(0, -NUT_H / 2, 0)
    const wash = washer({ inner: 0.53, outer: 1.5, thickness: WASHER_T })
    const mats = {
      Цинк: new THREE.MeshPhysicalMaterial(MATERIALS.Цинк),
      'Жовтий цинк': new THREE.MeshPhysicalMaterial(MATERIALS['Жовтий цинк']),
      Оксидоване: new THREE.MeshPhysicalMaterial(MATERIALS.Оксидоване),
    } satisfies Record<Finish, THREE.MeshPhysicalMaterial>
    return { head, shank, nut, wash, mats }
  }, [])
  useEffect(
    () => () => {
      ;[assets.head, assets.shank, assets.nut, assets.wash].forEach((g) => g.dispose())
      Object.values(assets.mats).forEach((m) => m.dispose())
    },
    [assets],
  )
  return assets
}

interface DragState {
  yaw: number
  pitch: number
}

export type AnchorKey = 'head' | 'thread' | 'washer' | 'nut'
type Anchors = Partial<Record<AnchorKey, THREE.Object3D | null>>
type Labels = Partial<Record<AnchorKey, HTMLDivElement | null>>

export const CALLOUTS: { key: AnchorKey; side: 'left' | 'right'; title: string; text: string }[] = [
  { key: 'head', side: 'left', title: 'Головка', text: 'Під ключ 16 мм, DIN 933' },
  { key: 'thread', side: 'right', title: 'М10 × 1,5', text: 'Повна метрична різьба' },
  { key: 'washer', side: 'right', title: 'Шайба DIN 9021', text: 'Зовнішній діаметр ≈ 3d' },
  { key: 'nut', side: 'left', title: 'Гайка М10', text: 'Пара до болта за класом' },
]

/** Проєктує 3D-якорі в екранні координати й рухає DOM-підписи без ре-рендерів React */
function CalloutTracker({ anchors, labels, explode }: { anchors: RefObject<Anchors>; labels: RefObject<Labels>; explode: RefObject<number> }) {
  const v = useMemo(() => new THREE.Vector3(), [])
  // Ширина підписів читається один раз: без читання розмітки в кожному кадрі
  const widths = useMemo(() => new WeakMap<HTMLElement, number>(), [])
  useFrame(({ camera, size }) => {
    const e = explode.current ?? 0
    for (const c of CALLOUTS) {
      const obj = anchors.current?.[c.key]
      const el = labels.current?.[c.key]
      if (!obj || !el) continue
      obj.getWorldPosition(v).project(camera)
      // Підпис завжди лишається в межах панелі: ліві підписи ростуть ліворуч від точки, праві праворуч
      const pad = 16
      let w = widths.get(el) ?? 0
      if (!w) {
        w = el.firstElementChild instanceof HTMLElement ? el.firstElementChild.offsetWidth : 0
        if (w) widths.set(el, w)
      }
      w ||= 160
      const minX = c.side === 'left' ? w + pad : pad
      const maxX = c.side === 'left' ? size.width - pad : size.width - w - pad
      const x = THREE.MathUtils.clamp(((v.x + 1) / 2) * size.width, minX, Math.max(minX, maxX))
      const y = THREE.MathUtils.clamp(((1 - v.y) / 2) * size.height, 56, size.height - 28)
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`
      el.style.opacity = String(THREE.MathUtils.clamp((e - 0.55) / 0.4, 0, 1))
    }
  })
  return null
}

/** Зупиняє рендер, коли вкладка прихована */
function VisibilityPause() {
  const setFrameloop = useThree((s) => s.setFrameloop)
  useEffect(() => {
    const on = () => setFrameloop(document.hidden ? 'never' : 'always')
    document.addEventListener('visibilitychange', on)
    return () => document.removeEventListener('visibilitychange', on)
  }, [setFrameloop])
  return null
}

function Assembly({
  finish,
  drag,
  progress,
  reduced,
  anchors,
  explodeTarget,
  explode,
}: {
  finish: Finish
  drag: RefObject<DragState>
  progress: RefObject<number>
  reduced: boolean
  anchors: RefObject<Anchors>
  explodeTarget: boolean
  explode: RefObject<number>
}) {
  const root = useRef<THREE.Group>(null)
  const spin = useRef<THREE.Group>(null)
  const nutRef = useRef<THREE.Group>(null)
  const washRef = useRef<THREE.Mesh>(null)
  const headRef = useRef<THREE.Group>(null)
  const follow = useRef<THREE.Group>(null)
  const { head, shank, nut, wash, mats } = useAssets()
  const intro = useRef(reduced ? 1 : 0)
  // Плавна зміна кольору покриття: матеріал лерпиться, а не перемикається стрибком
  const live = useMemo(() => new THREE.MeshPhysicalMaterial({ ...MATERIALS[finish] }), [])
  useEffect(() => () => live.dispose(), [live])

  useFrame((_, delta) => {
    const g = root.current
    if (!g) return
    const dt = Math.min(delta, 0.1)
    const k = 1 - Math.pow(0.002, dt)
    const d = drag.current ?? { yaw: 0, pitch: 0 }
    g.rotation.y = THREE.MathUtils.lerp(g.rotation.y, 0.35 + d.yaw, k)
    g.rotation.x = THREE.MathUtils.lerp(g.rotation.x, 0.22 + d.pitch, k)

    // Розбирання: 0 → зібрано, 1 → рознято
    const e0 = explode.current ?? 0
    const e = THREE.MathUtils.lerp(e0, explodeTarget ? 1 : 0, reduced ? 1 : 1 - Math.pow(0.02, dt))
    explode.current = e

    if (spin.current && !reduced) spin.current.rotation.y += dt * (0.22 * (1 - e) + 0.05)

    // Матеріал тягнеться до обраного покриття
    const target = mats[finish]
    const t = reduced ? 1 : 1 - Math.pow(0.004, dt)
    live.color.lerp(target.color, t)
    live.metalness = THREE.MathUtils.lerp(live.metalness, target.metalness, t)
    live.roughness = THREE.MathUtils.lerp(live.roughness, target.roughness, t)
    live.clearcoat = THREE.MathUtils.lerp(live.clearcoat, target.clearcoat, t)
    live.iridescence = THREE.MathUtils.lerp(live.iridescence, target.iridescence, t)
    live.iridescenceIOR = target.iridescenceIOR
    live.iridescenceThicknessRange = target.iridescenceThicknessRange

    intro.current = Math.min(1, intro.current + dt / 2.2)
    const introEase = 1 - Math.pow(1 - intro.current, 3)
    const tight = Math.max(introEase * 0.45, progress.current ?? 0) * (1 - e)
    const n = nutRef.current
    if (n) {
      const assembled = THREE.MathUtils.lerp(NUT_TOP_LOOSE, NUT_TOP_TIGHT, tight)
      const targetY = THREE.MathUtils.lerp(assembled, -LENGTH - 1.35, e)
      n.position.y = THREE.MathUtils.lerp(n.position.y, targetY, k)
      n.rotation.y = -(n.position.y / PITCH) * Math.PI * 2
      if (follow.current) follow.current.position.y = n.position.y
    }
    if (washRef.current) washRef.current.position.y = THREE.MathUtils.lerp(0.002, 0.95, e)
    if (headRef.current) headRef.current.position.y = THREE.MathUtils.lerp(0, 0.35, e)
    g.position.y = THREE.MathUtils.lerp(0.35, 0.55, e)
    g.scale.setScalar(THREE.MathUtils.lerp(0.98, 0.74, e))
  })

  return (
    <group ref={root} position={[0, 0.35, 0]} rotation={[0.22, 0.35, -0.38]} scale={0.98}>
      <group position={[0, 2.3, 0]}>
        <group ref={spin}>
          <group ref={headRef}>
            <mesh geometry={head} material={live} />
            <mesh geometry={shank} material={live} />
          </group>
          <group ref={nutRef} position={[0, NUT_TOP_LOOSE, 0]}>
            <mesh geometry={nut} material={live} />
            <mesh ref={washRef} geometry={wash} material={live} position={[0, 0.002, 0]} />
          </group>
        </group>
        <object3D ref={(o) => void (anchors.current.head = o)} position={[-0.95, HEAD_H * 0.6 + 0.35, 0]} />
        <object3D ref={(o) => void (anchors.current.thread = o)} position={[0.55, -1.4, 0]} />
        <group ref={follow} position={[0, NUT_TOP_LOOSE, 0]}>
          <object3D ref={(o) => void (anchors.current.washer = o)} position={[1.5, 1.05, 0]} />
          <object3D ref={(o) => void (anchors.current.nut = o)} position={[-0.85, -NUT_H * 0.5, 0]} />
        </group>
      </group>
    </group>
  )
}

export default function HeroScene({ finish, reduced = false, exploded = false }: { finish: Finish; reduced?: boolean; exploded?: boolean }) {
  const wrap = useRef<HTMLDivElement>(null)
  const anchors = useRef<Anchors>({})
  const labels = useRef<Labels>({})
  const drag = useRef<DragState>({ yaw: 0, pitch: 0 })
  const progress = useRef(0)
  const explode = useRef(0)
  const [inView, setInView] = useState(true)
  const [grabbing, setGrabbing] = useState(false)

  // Прогрес скролу → затягування гайки. rAF-throttle, лише запис у ref (без setState)
  useEffect(() => {
    let raf = 0
    const read = () => {
      raf = 0
      const el = wrap.current
      if (!el) return
      const rect = el.getBoundingClientRect()
      progress.current = THREE.MathUtils.clamp(-rect.top / Math.max(1, rect.height * 0.7) + 0.45, 0, 1)
    }
    const on = () => {
      if (!raf) raf = requestAnimationFrame(read)
    }
    read()
    window.addEventListener('scroll', on, { passive: true })
    return () => {
      window.removeEventListener('scroll', on)
      cancelAnimationFrame(raf)
    }
  }, [])

  // Поза екраном — рендер зупинено
  useEffect(() => {
    const el = wrap.current
    if (!el) return
    const io = new IntersectionObserver(([entry]) => setInView(entry?.isIntersecting ?? true), { rootMargin: '120px' })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  // Обертання: Pointer Events + touch-action: pan-y, вертикальний скрол лишається за сторінкою
  useEffect(() => {
    const el = wrap.current
    if (!el) return
    let last: { x: number; y: number } | null = null
    const down = (e: PointerEvent) => {
      last = { x: e.clientX, y: e.clientY }
      el.setPointerCapture(e.pointerId)
      setGrabbing(true)
    }
    const move = (e: PointerEvent) => {
      if (!last) return
      const dx = e.clientX - last.x
      const dy = e.clientY - last.y
      last = { x: e.clientX, y: e.clientY }
      drag.current.yaw = THREE.MathUtils.clamp(drag.current.yaw + dx * 0.008, -1.4, 1.4)
      if (e.pointerType !== 'touch') drag.current.pitch = THREE.MathUtils.clamp(drag.current.pitch + dy * 0.005, -0.5, 0.6)
    }
    const up = () => {
      last = null
      setGrabbing(false)
    }
    el.addEventListener('pointerdown', down)
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerup', up)
    el.addEventListener('pointercancel', up)
    return () => {
      el.removeEventListener('pointerdown', down)
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerup', up)
      el.removeEventListener('pointercancel', up)
    }
  }, [])

  return (
    <div ref={wrap} className={`absolute inset-0 select-none ${grabbing ? 'cursor-grabbing' : 'cursor-grab'}`} style={{ touchAction: 'pan-y' }} aria-hidden="true">
      <Canvas
        dpr={[1, 1.5]}
        camera={{ position: [0, 0, 15.5], fov: 30 }}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
        frameloop={inView ? 'always' : 'never'}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping
          gl.toneMappingExposure = 1.05
        }}
      >
        <VisibilityPause />
        <Assembly finish={finish} drag={drag} progress={progress} reduced={reduced} anchors={anchors} explodeTarget={exploded} explode={explode} />
        <CalloutTracker anchors={anchors} labels={labels} explode={explode} />
        <ContactShadows position={[0, -3.7, 0]} opacity={0.38} scale={12} blur={2.8} far={5} resolution={512} color="#1a1d20" frames={reduced ? 1 : Infinity} />
        <Environment resolution={256} frames={1}>
          {/* Студійний софтбокс зверху, дві вертикальні смуги для чітких металевих відблисків */}
          <Lightformer form="rect" intensity={5} color="#ffffff" position={[0, 7, 2]} rotation-x={Math.PI / 2} scale={[16, 6, 1]} />
          <Lightformer form="rect" intensity={4} color="#ffffff" position={[-7, 1, 2]} rotation-y={Math.PI / 2} scale={[1.6, 14, 1]} />
          <Lightformer form="rect" intensity={2.6} color="#eef3ff" position={[7, 0, 1]} rotation-y={-Math.PI / 2} scale={[1, 14, 1]} />
          <Lightformer form="rect" intensity={1.4} color="#ffffff" position={[0, 0, 9]} scale={[12, 8, 1]} />
          <Lightformer form="ring" intensity={2.2} color="#ffffff" position={[3, 4, 7]} scale={2.5} target={[0, 0, 0]} />
          <Lightformer form="rect" intensity={0.9} color="#c9d3de" position={[0, -1, -8]} scale={[16, 8, 1]} />
          <Lightformer form="rect" intensity={0.5} color="#9aa3ab" position={[0, -7, 0]} rotation-x={-Math.PI / 2} scale={[14, 14, 1]} />
        </Environment>
      </Canvas>
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {CALLOUTS.map((c) => (
          <div key={c.key} ref={(el) => void (labels.current[c.key] = el)} className="absolute top-0 left-0 opacity-0 will-change-transform">
            <div className={`flex items-center -translate-y-1/2 ${c.side === 'left' ? '-translate-x-full flex-row-reverse' : ''}`}>
              <span className="size-2 shrink-0 rounded-full bg-bin ring-2 ring-white" />
              <span className="h-px w-6 shrink-0 bg-oxide/40 xl:w-10" />
              <span className="rounded-[6px] bg-white px-2.5 py-1.5 whitespace-nowrap" style={{ boxShadow: 'var(--lift-2)' }}>
                <span className="block font-display text-[13px] leading-tight font-semibold tracking-[-0.02em] text-oxide">{c.title}</span>
                <span className="block text-[12px] leading-tight text-zinc-600">{c.text}</span>
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
