import * as THREE from 'three'
import G from './glyphs.json'
import { extrude, letter, U } from './kit.js'
export const metric = (w) => G['m' + w]
const cache = new Map()
// 单个字：x 从 0 到字宽，基线在 y=0，单位是 1em，厚度 0..1
export function glyph(w, ch, back = false) {
  const k = w + ch + back
  if (!cache.has(k)) {
    const d = G[w]?.[ch] || G['700'][ch] || G.d[ch] || G['400'][ch]
    if (!d) { if (import.meta.env.DEV) console.warn('缺字', ch); return null }
    const g = extrude(d[1].map((c) => { const p = []; for (let i = 0; i < c.length; i += 2) p.push(new THREE.Vector2(c[i] / 1000, c[i + 1] / 1000)); return p }), back, -1)
    g.userData.adv = d[0] / 1000; const n = g.attributes.normal, col = new Float32Array(n.count * 3); for (let i = 0; i < n.count; i++) col.set(Math.abs(n.getZ(i)) > 0.9 ? [1, 1, 1] : [0.7, 0.62, 0.8], i * 3); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); cache.set(k, g)
  }
  return cache.get(k)
}
const M = new THREE.Matrix4(), V = new THREE.Vector3()
// 一批字一次画完。每个字：{ch, w:'400'|'700', x, y(基线), fs} 都是网页像素
export class Text extends THREE.BatchedMesh {
  constructor(chars, material) {
    const ids = new Map(); let v = 0, n = 0
    for (const c of chars) { const g = glyph(c.w, c.ch); if (g && !ids.has(g)) { ids.set(g, -1); v += g.attributes.position.count; n += g.index.count } }
    super(chars.length, Math.max(3, v), Math.max(3, n), letter(material))
    for (const g of ids.keys()) ids.set(g, this.addGeometry(g))
    this.chars = chars; this.sortObjects = false; this.frustumCulled = false; this.castShadow = this.receiveShadow = true
    chars.forEach((c) => { const g = glyph(c.w, c.ch); c.id = g ? this.addInstance(ids.get(g)) : -1; this.put(c, 0, 0.1); this.tint(c, c.color || WHITE) })
  }
  // a：往上抬起来多少，抬起来以后斜着看也读得清
  put(c, z, d, x = c.x / U, y = -c.y / U, k = 1, a = 0) {
    if (c.id < 0) return
    const s = (c.fs / U) * k; if (a) M.makeRotationX(a).scale(V.set(s, s, d)); else M.makeScale(s, s, d); M.setPosition(x, y, z); this.setMatrixAt(c.id, M)
  }
  tint(c, color) { if (c.id >= 0) this.setColorAt(c.id, color) }
}
const WHITE = new THREE.Color('#fff')
// 单独一个字的网格，原点在墨迹中心，用来做会掉、会飞的字
export function solo(w, ch, fs, depth, material) {
  const g = glyph(w, ch, true), b = g.boundingBox, s = fs / U, o = new THREE.Group(), m = new THREE.Mesh(g, letter(material))
  const cx = (b.min.x + b.max.x) / 2, cy = (b.min.y + b.max.y) / 2
  m.scale.set(s, s, depth); m.position.set(-cx * s, -cy * s, -depth / 2); m.castShadow = m.receiveShadow = true; o.add(m)
  Object.assign(o.userData, { mesh: m, hx: ((b.max.x - b.min.x) / 2) * s, hy: ((b.max.y - b.min.y) / 2) * s, hz: depth / 2, cx: cx * s, cy: cy * s, ch, fs })
  return o
}
// 简单排版：一行字，返回每个字的位置（网页像素）
export function line(str, w, fs, x, y, color) { const r = []; for (const ch of str) { if (ch === ' ') { x += fs * 0.3; continue } const g = glyph(w, ch); r.push({ ch, w, fs, x, y, color }); x += (g ? g.userData.adv : 1) * fs } r.w = x; return r }
