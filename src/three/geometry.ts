import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

/* ================================================================
   Процедурна CAD-геометрія кріплення (одиниця = 10 мм, тобто d = 1 для М10).
   - Шестигранник із фасками 30° (класичні дуги фаски на гранях) — через
     перерахунок радіуса вершин циліндра на шестикутник і «конусне» обмеження.
   - Справжня гвинтова різьба: параметрична поверхня з трикутним профілем ISO
     (плоскі вершини і западини), збіг на виході різьби, фаска на кінці.
================================================================ */

const TAU = Math.PI * 2
const SEG_PER_FLAT = 16
const TAN60 = Math.sqrt(3)

/** Радіус шестикутника (під ключ `flat/2·2`) у напрямку кута θ */
export function hexRadius(theta: number, flat: number): number {
  const sector = Math.PI / 3
  const phi = ((theta % sector) + sector) % sector
  return flat / Math.cos(phi - Math.PI / 6)
}

interface ChamferOpts {
  top: number
  bottom: number
  /** Радіус кола фаски (≈ 0.95 × flat) */
  rc: number
  chamferTop: boolean
  chamferBottom: boolean
}

function chamferLimit(y: number, o: ChamferOpts): number {
  let lim = Infinity
  if (o.chamferTop) lim = Math.min(lim, o.rc + (o.top - y) * TAN60)
  if (o.chamferBottom) lim = Math.min(lim, o.rc + (y - o.bottom) * TAN60)
  return lim
}

function flip(geo: THREE.BufferGeometry): THREE.BufferGeometry {
  const idx = geo.index
  if (idx) {
    const a = idx.array as Uint16Array | Uint32Array
    for (let i = 0; i < a.length; i += 3) {
      const t = a[i + 1]!
      a[i + 1] = a[i + 2]!
      a[i + 2] = t
    }
    idx.needsUpdate = true
  }
  const n = geo.getAttribute('normal')
  for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i))
  return geo
}

/** Шестигранне тіло (головка болта або гайка) з фасками і, за потреби, отвором */
export function hexBody({
  flat,
  height,
  holeR = 0,
  chamferTop = true,
  chamferBottom = false,
}: {
  flat: number
  height: number
  holeR?: number
  chamferTop?: boolean
  chamferBottom?: boolean
}): THREE.BufferGeometry {
  const top = height / 2
  const bottom = -height / 2
  const opts: ChamferOpts = { top, bottom, rc: flat * 0.95, chamferTop, chamferBottom }
  const radial = 6 * SEG_PER_FLAT

  // Бічні грані
  const side = new THREE.CylinderGeometry(1, 1, height, radial, 36, true)
  const p = side.getAttribute('position')
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i)
    const y = p.getY(i)
    const z = p.getZ(i)
    const theta = Math.atan2(z, x)
    const r = Math.min(hexRadius(theta, flat), chamferLimit(y, opts))
    p.setXYZ(i, Math.cos(theta) * r, y, Math.sin(theta) * r)
  }
  side.computeVertexNormals()

  const cap = (y: number, up: boolean, chamfered: boolean) => {
    const inner = Math.max(holeR, 0.0005)
    const ring = new THREE.RingGeometry(inner, 1, radial, 4)
    ring.rotateX(up ? -Math.PI / 2 : Math.PI / 2)
    const rp = ring.getAttribute('position')
    for (let i = 0; i < rp.count; i++) {
      const x = rp.getX(i)
      const z = rp.getZ(i)
      const r = Math.hypot(x, z)
      const theta = Math.atan2(z, x)
      const outer = chamfered ? Math.min(hexRadius(theta, flat), opts.rc) : hexRadius(theta, flat)
      const t = (r - inner) / (1 - inner)
      const R = inner + t * (outer - inner)
      rp.setXYZ(i, Math.cos(theta) * R, y, Math.sin(theta) * R)
    }
    return ring
  }

  const parts: THREE.BufferGeometry[] = [side, cap(top, true, chamferTop), cap(bottom, false, chamferBottom)]
  if (holeR > 0) {
    const hole = flip(new THREE.CylinderGeometry(holeR, holeR, height, 64, 1, true))
    parts.push(hole)
  }
  const merged = mergeGeometries(parts.map((g) => g.toNonIndexed()), false)
  parts.forEach((g) => g.dispose())
  return merged ?? new THREE.BufferGeometry()
}

/**
 * Різьбовий стрижень: від y = 0 (під головкою) вниз на length.
 * Профіль ISO 60°: трикутна хвиля з плоскими вершинами та западинами.
 */
export function threadedShank({
  rMajor,
  pitch,
  length,
  runout = 0.3,
}: {
  rMajor: number
  pitch: number
  length: number
  runout?: number
}): THREE.BufferGeometry {
  const depth = 0.6134 * pitch
  const rMinor = rMajor - depth
  const C = 96
  const rows = Math.ceil((length / pitch) * 18)
  const pos = new Float32Array((rows + 1) * C * 3)
  const uv = new Float32Array((rows + 1) * C * 2)

  for (let j = 0; j <= rows; j++) {
    const dist = (j / rows) * length
    const y = -dist
    const w = THREE.MathUtils.smoothstep(dist, runout * 0.4, runout)
    const tipLimit = rMinor * 0.86 + (length - dist) * 1.0
    for (let i = 0; i < C; i++) {
      const theta = (i / C) * TAU
      const u = (((dist / pitch + theta / TAU) % 1) + 1) % 1
      const tri = 1 - Math.abs(2 * u - 1)
      const h = THREE.MathUtils.clamp((tri - 0.12) / 0.74, 0, 1)
      const rThread = rMinor + depth * h
      let r = THREE.MathUtils.lerp(rMajor - depth * 0.35, rThread, w)
      r = Math.min(r, tipLimit)
      const k = (j * C + i) * 3
      pos[k] = Math.cos(theta) * r
      pos[k + 1] = y
      pos[k + 2] = Math.sin(theta) * r
      const q = (j * C + i) * 2
      uv[q] = i / C
      uv[q + 1] = j / rows
    }
  }

  const index: number[] = []
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < C; i++) {
      const a = j * C + i
      const b = j * C + ((i + 1) % C)
      const c = (j + 1) * C + i
      const d = (j + 1) * C + ((i + 1) % C)
      index.push(a, b, c, b, d, c)
    }
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
  geo.setIndex(index)
  geo.computeVertexNormals()

  // Торець із фаскою
  const tipR = rMinor * 0.86
  const tip = new THREE.CircleGeometry(tipR, C)
  tip.rotateX(Math.PI / 2)
  tip.translate(0, -length, 0)

  const merged = mergeGeometries([geo.toNonIndexed(), tip.toNonIndexed()], false)
  geo.dispose()
  tip.dispose()
  return merged ?? new THREE.BufferGeometry()
}

/** Шайба з фасками по зовнішньому краю: окремі грані дають чіткі металеві відблиски */
export function washer({ inner, outer, thickness }: { inner: number; outer: number; thickness: number }): THREE.BufferGeometry {
  const c = thickness * 0.18
  const seg = 128
  const top = new THREE.RingGeometry(inner, outer - c, seg, 1)
  top.rotateX(-Math.PI / 2)
  top.translate(0, thickness, 0)
  const bottom = new THREE.RingGeometry(inner, outer - c, seg, 1)
  bottom.rotateX(Math.PI / 2)
  const rim = new THREE.CylinderGeometry(outer, outer, thickness - 2 * c, seg, 1, true)
  rim.translate(0, thickness / 2, 0)
  const chTop = new THREE.CylinderGeometry(outer - c, outer, c, seg, 1, true)
  chTop.translate(0, thickness - c / 2, 0)
  const chBottom = new THREE.CylinderGeometry(outer, outer - c, c, seg, 1, true)
  chBottom.translate(0, c / 2, 0)
  const bore = flip(new THREE.CylinderGeometry(inner, inner, thickness, 64, 1, true))
  bore.translate(0, thickness / 2, 0)
  const parts = [top, bottom, rim, chTop, chBottom, bore]
  const merged = mergeGeometries(parts.map((g) => g.toNonIndexed()), false)
  parts.forEach((g) => g.dispose())
  return merged ?? new THREE.BufferGeometry()
}
