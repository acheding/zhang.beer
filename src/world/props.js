import * as THREE from 'three'
import { M, mesh, plate, disc, poly, rnd, clamp, damp } from '../kit.js'
const cache = new Map(), geo = (k, f) => { if (!cache.has(k)) cache.set(k, f()); return cache.get(k) }
// three 自带的几何体是 y 朝上，这里统一转成 z 朝上
const zup = (g) => g.rotateX(Math.PI / 2)
export const cyl = (a, b, h, n = 20) => geo(`c${a},${b},${h},${n}`, () => zup(new THREE.CylinderGeometry(a, b, h, n)).translate(0, 0, h / 2))
export const ball = (r = 1, n = 24) => geo(`b${r},${n}`, () => new THREE.SphereGeometry(r, n, Math.round(n * 0.7)))
export const box = (w, h, d) => geo(`x${w},${h},${d}`, () => new THREE.BoxGeometry(w, h, d).translate(0, 0, d / 2))
export const pl = (w, h, r, d) => { const g = geo(`p${w},${h},${r},${d}`, () => plate(w, h, r, true).scale(1, 1, d)); return g }
const G = () => new THREE.Group()
const CANDY = ['#ff5fa0', '#ffc21f', '#27c9a0', '#4aa3ff', '#9c6bff', '#ff8a4c']
export const candy = (i) => CANDY[((i % 6) + 6) % 6]

// 风车：2021 年那段 CSS 里的三座，立起来了
export function mill(s = 1, c = 0) {
  const g = G(); mesh(cyl(0.34, 0.62, 4.6, 24), '#ffffff', g); mesh(cyl(0.36, 0.42, 0.5, 24), candy(c), g, 0, 0, 3.7); mesh(cyl(0.63, 0.7, 0.45, 24), candy(c), g)
  const cap = mesh(ball(0.46), candy(c), g, 0, 0, 4.6); cap.scale.set(1, 1.15, 0.9)
  const door = mesh(geo('door', () => plate(0.5, 0.95, [0.25, 0.25, 0, 0], true).scale(1, 1, 0.1).rotateX(Math.PI / 2)), '#35245c', g, 0, -0.52, 0.5); door.rotation.x = -0.06
  const fan = G(); fan.position.set(0, -0.62, 4.6); mesh(ball(0.24), '#ffd23f', fan, 0, -0.08, 0)
  const blade = geo('blade', () => plate(2.7, 0.62, [0.1, 0.31, 0.31, 0.1], true).scale(1, 1, 0.09).translate(1.55, 0.06, 0).rotateX(Math.PI / 2)), slat = geo('slat', () => plate(1.9, 0.13, 0.06, true).scale(1, 1, 0.11).translate(1.65, 0.06, 0).rotateX(Math.PI / 2))
  for (let i = 0; i < 3; i++) { const b = G(); b.rotation.y = (i / 3) * Math.PI * 2; mesh(blade, '#ffffff', b); mesh(slat, candy(c + i + 1), b); fan.add(b) }
  g.add(fan); g.fan = fan; g.scale.setScalar(s); return g
}
export function mountain(r, h, c, snow = true) {
  const g = G(), n = 7, top = [], A = [], N = 5
  for (let j = 0; j <= N; j++) { const k = j / N, row = []; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + j * 0.3, q = r * (1 - k) ** 0.85 * (j === N ? 0 : 0.88 + ((Math.sin(i * 12.9 + j * 4.1 + r * 7) * 43758.5) % 1) * 0.12); row.push([Math.cos(a) * q, Math.sin(a) * q, h * k]) } A.push(row) }
  const tri = (from, to) => { const P = []; for (let j = from; j < to; j++) for (let i = 0; i < n; i++) { const a = A[j][i], b = A[j][(i + 1) % n], c2 = A[j + 1][i], d = A[j + 1][(i + 1) % n]; P.push(...a, ...b, ...d, ...a, ...d, ...c2) } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.computeVertexNormals(); return q }
  mesh(tri(0, snow ? 3 : 5), c, g); if (snow) mesh(tri(3, 5), '#ffffff', g)
  return g
}
export function lolly(s = 1, c = 0) {
  const g = G(); mesh(cyl(0.07, 0.09, 1.3, 10), '#ffffff', g)
  if (c % 3 === 0) { const h = G(); h.position.z = 1.75; const d = mesh(geo('lp', () => new THREE.CylinderGeometry(0.72, 0.72, 0.3, 32)), candy(c), h), spi = geo('spi', () => { const p = []; for (let i = 0; i <= 60; i++) { const a = i * 0.26, r = 0.06 + i * 0.0095; p.push(new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r)) } return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), 90, 0.045, 6) }); mesh(spi, '#ffffff', h, 0, -0.16, 0); mesh(spi, '#ffffff', h, 0, 0.16, 0); d.castShadow = true; g.add(h) }
  else if (c % 3 === 1) { mesh(ball(0.72), candy(c), g, 0, 0, 1.75); mesh(ball(0.42), candy(c), g, 0.42, -0.2, 1.4); mesh(ball(0.4), candy(c + 5), g, -0.4, -0.15, 1.5) }
  else for (let i = 0; i < 3; i++) mesh(geo(`cone${i}`, () => zup(new THREE.ConeGeometry(0.8 - i * 0.18, 0.95, 20))), i % 2 ? '#ffffff' : candy(c), g, 0, 0, 1.15 + i * 0.52)
  g.scale.setScalar(s); return g
}
export function flower(c = 0) { const g = G(); mesh(cyl(0.03, 0.03, 0.5, 6), '#27c9a0', g); for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; const p = mesh(ball(0.13, 12), candy(c), g, Math.cos(a) * 0.15, Math.sin(a) * 0.15, 0.52); p.scale.z = 0.5 } mesh(ball(0.1, 12), '#fff2a8', g, 0, 0, 0.56); return g }
export function cloud(s = 1, c = '#ffffff') { const g = G(); for (const [x, y, z, r] of [[0, 0, 0.1, 1], [1.05, 0.1, -0.05, 0.75], [-1.05, -0.05, -0.05, 0.8], [0.4, -0.3, 0.45, 0.72], [-0.45, 0.2, 0.5, 0.66], [1.75, 0, -0.2, 0.46], [-1.75, 0, -0.2, 0.5]]) mesh(ball(1, 20), c, g, x, y, z).scale.setScalar(r); g.scale.setScalar(s); return g }
export function lamp(c = 0) { const g = G(); mesh(cyl(0.07, 0.1, 1.9, 10), '#35245c', g); mesh(ball(0.3), M(candy(c), 1.1), g, 0, 0, 2.05); mesh(cyl(0.2, 0.26, 0.16, 14), '#35245c', g); return g }
export function balloon(c = 0) { const g = G(), b = mesh(ball(0.62), candy(c), g, 0, 0, 2.9); b.scale.z = 1.18; mesh(geo('knot', () => zup(new THREE.ConeGeometry(0.12, 0.16, 10))), candy(c), g, 0, 0, 2.12); mesh(cyl(0.012, 0.012, 2.05, 4), '#ffffff', g); return g }
export function whale() {
  const g = G(), b = mesh(ball(1, 32), '#4aa3ff', g); b.scale.set(1.25, 2.6, 1.15); const u = mesh(ball(1, 32), '#ffffff', g, 0, 0.25, -0.22); u.scale.set(1.12, 2.35, 1.02)
  for (const s of [-1, 1]) { mesh(ball(0.13), '#2a1c49', g, s * 1.1, 1.35, 0.15); mesh(ball(0.2), '#ff8fbc', g, s * 1.08, 1.05, -0.15).scale.set(0.5, 1, 0.7); const f = mesh(ball(1, 16), '#2f86e8', g, s * 1.45, 0.4, -0.5); f.scale.set(0.8, 0.42, 0.12); f.rotation.y = s * 0.5; const t = mesh(ball(1, 16), '#2f86e8', g, s * 0.62, -3, 0.35); t.scale.set(0.85, 0.45, 0.12); t.rotation.z = s * 0.5 }
  const q = mesh(ball(1, 16), '#4aa3ff', g, 0, -2.35, 0.15); q.scale.set(0.42, 0.95, 0.42); return g
}
export function rocket() { const g = G(); mesh(geo('rk', () => zup(new THREE.LatheGeometry([[0, 0], [0.5, 0], [0.72, 0.7], [0.72, 1.7], [0.45, 2.6], [0, 3.2]].map(([a, b]) => new THREE.Vector2(a, b)), 28))), '#ffffff', g, 0, 0, 0.4); mesh(geo('rn', () => zup(new THREE.LatheGeometry([[0.47, 2.55], [0.45, 2.6], [0.24, 2.95], [0, 3.25]].map(([a, b]) => new THREE.Vector2(a * 1.03, b)), 28))), '#ff5fa0', g, 0, 0, 0.4); mesh(ball(0.3), '#4aa3ff', g, 0, -0.62, 1.8).scale.y = 0.5; for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2 + 0.5, f = mesh(pl(0.9, 0.9, 0.2, 0.12), '#ff5fa0', g, Math.cos(a) * 0.85, Math.sin(a) * 0.85, 0.7); f.rotation.set(Math.PI / 2, a, 0) } return g }
export function car(c = 0) { const g = G(); mesh(pl(1.15, 2.2, 0.35, 0.55), candy(c), g, 0, 0, 0.25); mesh(pl(1, 1.1, 0.3, 0.5), '#ffffff', g, 0, -0.1, 0.8); for (const x of [-1, 1]) for (const y of [-0.65, 0.65]) { const w = mesh(geo('wh', () => new THREE.CylinderGeometry(0.27, 0.27, 0.2, 18).rotateZ(Math.PI / 2)), '#35245c', g, x * 0.58, y, 0.27); w.castShadow = true } return g }
export function house(c = 0) { const g = G(); mesh(pl(2.2, 2, 0.15, 1.7), '#ffffff', g); mesh(geo('roof', () => zup(new THREE.ConeGeometry(1.9, 1.3, 4).rotateY(Math.PI / 4))), candy(c), g, 0, 0, 2.3); mesh(pl(0.55, 0.1, 0.02, 1), candy(c + 2), g, 0, -1.02, 0); for (const x of [-0.7, 0.7]) mesh(pl(0.4, 0.1, 0.02, 0.4), M('#ffd23f', 1), g, x, -1.02, 0.8); return g }
export function cat() { const g = G(), c = '#fff3e2'; const b = mesh(ball(0.4), c, g, 0, 0, 0.4); b.scale.set(0.9, 1.25, 0.85); mesh(ball(0.34), c, g, 0, -0.42, 0.78); for (const s of [-1, 1]) { mesh(geo('ear', () => zup(new THREE.ConeGeometry(0.13, 0.26, 4))), c, g, s * 0.2, -0.4, 1.1); mesh(ball(0.05, 10), '#2a1c49', g, s * 0.13, -0.72, 0.84) } mesh(ball(0.045, 10), '#ff5fa0', g, 0, -0.76, 0.76); const t = G(); t.position.set(0, 0.45, 0.5); mesh(geo('tail', () => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, 0, 0], [0, 0.35, 0.1], [0, 0.5, 0.5], [0, 0.35, 0.8]].map((p) => new THREE.Vector3(...p))), 16, 0.07, 8)), c, t); g.add(t); g.tail = t; return g }

// 麻将牌：绿背白身，牌面画在贴图上
let atlas
const FACE = ['中', '發', '1p', '3p', '2s', '3s', '5p', '北', '東']
function faces() {
  if (atlas) return atlas
  const c = document.createElement('canvas'); c.width = c.height = 768; const x = c.getContext('2d')
  const dot = (X, Y, r, k) => { for (const [q, l] of [[1, k], [0.72, '#fff'], [0.45, k]]) { x.fillStyle = l; x.beginPath(); x.arc(X, Y, r * q, 0, 7); x.fill() } }, bam = (X, Y, h, k) => { x.fillStyle = k; for (const d of [-1, 1]) { x.beginPath(); x.roundRect(X - 13, Y + (d * h) / 4 - h / 4 + 3, 26, h / 2 - 6, 12); x.fill() } }
  FACE.forEach((f, i) => {
    x.save(); x.translate((i % 3) * 256, Math.floor(i / 3) * 256); x.fillStyle = '#fffdf4'; x.fillRect(0, 0, 256, 256); x.scale(1.36, 1); x.translate(-34, 0)
    if (f === '1p') { dot(128, 128, 74, '#27a382'); dot(128, 128, 30, '#ff4f93') } else if (f === '3p') { dot(76, 62, 34, '#4aa3ff'); dot(128, 128, 34, '#ff4f93'); dot(180, 194, 34, '#27a382') } else if (f === '5p') { for (const [a, b, k] of [[76, 64, '#4aa3ff'], [180, 64, '#27a382'], [128, 128, '#ff4f93'], [76, 192, '#27a382'], [180, 192, '#4aa3ff']]) dot(a, b, 32, k) } else if (f === '2s') { bam(128, 68, 100, '#27a382'); bam(128, 188, 100, '#27a382') } else if (f === '3s') { bam(128, 68, 100, '#ff4f93'); bam(82, 188, 100, '#27a382'); bam(174, 188, 100, '#27a382') } else { x.fillStyle = { 中: '#ff3d6e', 發: '#1f9c79' }[f] || '#35245c'; x.font = '700 176px P, "Microsoft YaHei", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(f, 128, 138) }
    x.restore()
  })
  atlas = new THREE.CanvasTexture(c); atlas.colorSpace = THREE.SRGBColorSpace; atlas.anisotropy = 8; return atlas
}
let faceMat
export function tile(i = 0, w = 1, h = 1.36, d = 0.62) {
  const g = G(); faceMat ||= new THREE.MeshLambertMaterial({ map: faces() })
  // 原点在中心，立着：正面朝 -y
  const m = (dd, y0) => geo(`t${w},${h},${dd},${y0}`, () => plate(w, h, 0.13, true).scale(1, 1, dd).translate(0, 0, y0).rotateX(Math.PI / 2))
  mesh(m(d * 0.66, -d / 2 + d * 0.34), '#fffdf4', g); mesh(m(d * 0.34, -d / 2), '#27c9a0', g)
  const k = ((i % 9) + 9) % 9, f = geo(`f${k},${w},${h},${d}`, () => { const q = new THREE.PlaneGeometry(w * 0.84, h * 0.84), u = q.attributes.uv; for (let j = 0; j < 4; j++) u.setXY(j, ((k % 3) + 0.02 + u.getX(j) * 0.96) / 3, 1 - (Math.floor(k / 3) + 0.02 + (1 - u.getY(j)) * 0.96) / 3); return q.translate(0, 0, d / 2 + 0.012).rotateX(Math.PI / 2) })
  const fm = mesh(f, faceMat, g); fm.castShadow = false
  Object.assign(g.userData, { hx: w / 2, hy: d / 2, hz: h / 2 }); return g
}
// 百宝箱里蹦出来的东西，都能踢
export function tool(k) {
  const g = G(), D = (hx, hy, hz) => Object.assign(g.userData, { hx, hy, hz })
  if (k === 0) { mesh(ball(0.5), '#35245c', g); mesh(ball(0.3), '#ffffff', g, 0, 0, 0.27); D(0.48, 0.48, 0.48); g.userData.round = 0.5 }
  if (k === 1) { mesh(cyl(0.55, 0.55, 0.18, 32), '#ffc21f', g, 0, 0, -0.09); mesh(cyl(0.4, 0.4, 0.22, 32), '#ffe07a', g, 0, 0, -0.11); for (const s of [1]) { mesh(box(0.1, 0.42, 0.25), '#e29a00', g, 0, -0.05, -0.12); mesh(box(0.34, 0.08, 0.25), '#e29a00', g, 0, 0.02, -0.12) } D(0.55, 0.55, 0.11) }
  if (k === 2) { const b = mesh(ball(0.55), '#ff5a4c', g); b.scale.z = 0.86; mesh(cyl(0.05, 0.05, 0.25, 8), '#27c9a0', g, 0, 0, 0.42); for (let i = 0; i < 5; i++) { const l = mesh(ball(0.2, 10), '#27c9a0', g, Math.cos(i * 1.257) * 0.2, Math.sin(i * 1.257) * 0.2, 0.47); l.scale.set(1, 1, 0.25) } D(0.5, 0.5, 0.46); g.userData.round = 0.5 }
  if (k === 3) { mesh(pl(2.2, 0.42, 0.06, 0.12), '#27c9a0', g, 0, 0, -0.06); for (let i = 0; i < 9; i++) mesh(box(0.04, i % 2 ? 0.14 : 0.22, 0.14), '#ffffff', g, -0.95 + i * 0.24, 0.12, -0.065); D(1.1, 0.21, 0.07) }
  if (k === 4) { mesh(pl(0.9, 1.2, 0.14, 0.2), '#4aa3ff', g, 0, 0, -0.1); mesh(pl(0.66, 0.28, 0.06, 0.24), '#d8f6ff', g, 0, 0.34, -0.11); for (let i = 0; i < 9; i++) mesh(pl(0.18, 0.18, 0.05, 0.25), i === 8 ? '#ff5fa0' : '#ffffff', g, ((i % 3) - 1) * 0.24, 0.02 - Math.floor(i / 3) * 0.23, -0.11); D(0.45, 0.6, 0.12) }
  if (k === 5) { mesh(pl(0.8, 0.8, 0.14, 0.8), '#ffffff', g, 0, 0, -0.4); for (const [x, y, z] of [[0, 0, 0.41], [0.2, -0.41, 0.2], [-0.2, -0.41, -0.2], [0.41, 0, 0], [0.41, 0.2, 0.2], [0.41, -0.2, -0.2]]) mesh(ball(0.085, 10), '#ff4f93', g, x, y, z); D(0.4, 0.4, 0.4) }
  if (k === 6) { mesh(ball(0.24), '#ffffff', g, 0, 0, -0.36); mesh(geo('shut', () => zup(new THREE.CylinderGeometry(0.42, 0.18, 0.7, 14, 1, true))), new THREE.MeshLambertMaterial({ color: '#ffffff', side: 2 }), g, 0, 0, 0.05); mesh(cyl(0.25, 0.23, 0.07, 14), '#ff5fa0', g, 0, 0, -0.26); D(0.32, 0.32, 0.48) }
  return g
}
