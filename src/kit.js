import * as THREE from 'three'
// 1 个世界单位 = 网页上的 40px；网页往右是 +x，往下是 -y，朝着人（立体世界里的“上”）是 +z
export const U = 40, PW = 1200
export const $ = (id) => document.getElementById(id)
export const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x)
export const lerp = (a, b, t) => a + (b - a) * t
export const damp = (a, b, k, dt) => b + (a - b) * Math.exp(-k * dt)
export const io = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)
export const out = (t) => 1 - (1 - t) ** 3
export const back = (t) => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2
export const rnd = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a))
export const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
export const touch = matchMedia('(pointer: coarse)').matches
const V = (x, y) => new THREE.Vector2(x, y)
const area = (c) => THREE.ShapeUtils.area(c)
function inside(p, c) {
  let r = false
  for (let i = 0, j = c.length - 1; i < c.length; j = i++) if (c[i].y > p.y !== c[j].y > p.y && p.x < ((c[j].x - c[i].x) * (p.y - c[i].y)) / (c[j].y - c[i].y) + c[i].x) r = !r
  return r
}
// 把一组轮廓拉成有厚度的块：z 从 0 到 1，正面在 z=1。holes 按绕向自动归到包住它的外轮廓里
export function extrude(loops, back = false, outerSign = 1) {
  const outs = [], holes = []
  for (const l of loops) (Math.sign(area(l)) === outerSign ? outs : holes).push(l)
  const shapes = outs.map((c) => ({ c: area(c) < 0 ? c.slice().reverse() : c, h: [], a: Math.abs(area(c)) })).sort((a, b) => a.a - b.a)
  for (const h of holes) {
    const s = shapes.find((s) => s.a > Math.abs(area(h)) && inside(h[0], s.c)), hh = area(h) > 0 ? h.slice().reverse() : h
    if (s) s.h.push(hh); else shapes.push({ c: hh.slice().reverse(), h: [], a: 0 })
  }
  const P = [], N = [], I = []
  for (const s of shapes) {
    const all = s.c.concat(...s.h), f = THREE.ShapeUtils.triangulateShape(s.c, s.h)
    for (const z of back ? [1, 0] : [1]) {
      const o = P.length / 3
      for (const v of all) { P.push(v.x, v.y, z); N.push(0, 0, z ? 1 : -1) }
      for (const [a, b, c] of f) {
        const A = all[a], B = all[b], C = all[c], ccw = (B.x - A.x) * (C.y - A.y) - (B.y - A.y) * (C.x - A.x) > 0
        if (ccw === !!z) I.push(o + a, o + b, o + c); else I.push(o + a, o + c, o + b)
      }
    }
    for (const l of [s.c, ...s.h]) {
      const n = l.length, en = l.map((a, i) => { const b = l[(i + 1) % n], d = Math.hypot(b.x - a.x, b.y - a.y) || 1; return [(b.y - a.y) / d, (a.x - b.x) / d] })
      const mix = (i, j) => { const a = en[i], b = en[j]; if (a[0] * b[0] + a[1] * b[1] < 0.72) return a; const x = a[0] + b[0], y = a[1] + b[1], d = Math.hypot(x, y); return [x / d, y / d] }
      for (let i = 0; i < n; i++) {
        const a = l[i], b = l[(i + 1) % n], na = mix(i, (i + n - 1) % n), nb = mix(i, (i + 1) % n), o = P.length / 3
        P.push(a.x, a.y, 0, b.x, b.y, 0, b.x, b.y, 1, a.x, a.y, 1)
        N.push(na[0], na[1], 0, nb[0], nb[1], 0, nb[0], nb[1], 0, na[0], na[1], 0)
        I.push(o, o + 1, o + 2, o, o + 2, o + 3)
      }
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I)
  g.computeBoundingBox(); g.computeBoundingSphere()
  return g
}
// 圆角板，中心在原点；r 可以是一个数或 [左上, 右上, 右下, 左下]
export function plate(w, h, r = 0, back = false) {
  const R = (Array.isArray(r) ? r : [r, r, r, r]).map((x) => Math.min(x, w / 2, h / 2)), p = [], X = w / 2, Y = h / 2
  const arc = (cx, cy, rad, a0) => { if (rad < 0.004) return p.push(V(cx, cy)); const n = Math.max(3, Math.min(14, Math.ceil(rad * 18))); for (let i = 0; i <= n; i++) { const a = a0 + (i / n) * Math.PI / 2; p.push(V(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad)) } }
  arc(X - R[1], Y - R[1], R[1], 0); arc(-X + R[0], Y - R[0], R[0], Math.PI / 2); arc(-X + R[3], -Y + R[3], R[3], Math.PI); arc(X - R[2], -Y + R[2], R[2], Math.PI * 1.5)
  return extrude([p], back)
}
export const poly = (pts, back = false) => { const p = pts.map(([x, y]) => V(x, y)); return extrude([area(p) < 0 ? p.reverse() : p], back) }
export const disc = (r, back = false) => poly(Array.from({ length: 40 }, (_, i) => [Math.cos((i / 40) * Math.PI * 2) * r, Math.sin((i / 40) * Math.PI * 2) * r]), back)
export const mat = (color = '#fff', o = {}) => new THREE.MeshLambertMaterial({ color, ...o })
// 同色共用一份材质；glow 是夜里自己发光的程度
const mats = new Map()
export function M(color, glow = 0) { const k = color + glow; if (!mats.has(k)) { const m = mat(color); m.emissive.set(color); m.emissiveIntensity = 0; m.userData.glow = glow; mats.set(k, m) } return mats.get(k) }
// 立体字专用：侧面自带深一档的颜色，正面才看得清
const lts = new WeakMap()
export function letter(m) { if (!lts.has(m)) { const c = m.clone(); c.vertexColors = true; lts.set(m, c); if (m.userData.glow) mats.set('lt' + mats.size, c) } return lts.get(m) }
export const setGlow = (n) => { for (const m of mats.values()) if (m.userData.glow) m.emissiveIntensity = n * m.userData.glow }
export function mesh(geo, m, p, x = 0, y = 0, z = 0) { const o = new THREE.Mesh(geo, typeof m === 'string' ? M(m) : m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; p?.add(o); return o }
