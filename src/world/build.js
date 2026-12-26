import * as THREE from 'three'
import { U, M, mat, mesh, plate, extrude, rnd, clamp, damp, back, setGlow, lerp } from '../kit.js'
import { Text, solo } from '../type.js'
import { sea, sky, grass, pattern, wind, time, night } from './shaders.js'
import { mountain, lolly, flower, cloud, lamp, candy, cyl, ball } from './props.js'
export const EDGE = 3.6
const V2 = (x, y) => new THREE.Vector2(x, y)
const PAT = { nav: '', b1: 'dots', tape: 'stripe', b2: 'check', b3: 'dots', b4: 'plus', b5: 'wave', foot: '' }
// 照着网页的尺寸，把整页长成一座小岛
export class World {
  constructor(d, scene) {
    this.d = d; this.g = new THREE.Group(); this.g.visible = false; scene.add(this.g); this.scene = scene; this.W = 30; this.L = d.H / U; this.up = 0; this.solids = []; this.rounds = []; this.fx = []; this.t = 0; this.night = 0; this.nightTo = 0
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), sky()); this.sky.frustumCulled = false; this.sky.renderOrder = -10; this.g.add(this.sky)
    this.ground(); this.boxes(); this.words(); this.around(); this.plants()
    scene.fog = new THREE.Fog('#ffb9d4', 90, 290); this.dayF = new THREE.Color('#ffb9d4'); this.nF = new THREE.Color('#21125c')
  }
  bandAt(y) { const p = -y * U; return this.bands.find((b) => p < b.y + b.h) || this.bands.at(-1) }
  inside(x, y) { return x > -EDGE && x < this.W + EDGE && y < 0.02 && y > -this.L }
  ground() {
    const x0 = -EDGE, x1 = this.W + EDGE; this.bands = this.d.bands
    this.bands.forEach((b, i) => {
      const y0 = -b.y / U, y1 = -(b.y + b.h) / U, p = [], last = i === this.bands.length - 1, R = i ? 0 : Math.min(1.7, y0 - y1), Q = last ? 2.4 : 0
      if (['b2', 'b3', 'b4', 'b5'].includes(b.id)) for (let c = x0 + 0.6; c < x1; c += 1.2) for (let k = 0; k <= 9; k++) { if (k === 0 && c > x0 + 1) continue; const a = Math.PI * (1 - k / 9); p.push(V2(c + Math.cos(a) * 0.6, y0 + Math.sin(a) * 0.6)) }
      else if (R) { for (let k = 0; k <= 10; k++) { const a = Math.PI - (k / 10) * Math.PI / 2; p.push(V2(x0 + R + Math.cos(a) * R, y0 - R + Math.sin(a) * R)) } for (let k = 0; k <= 10; k++) { const a = Math.PI / 2 - (k / 10) * Math.PI / 2; p.push(V2(x1 - R + Math.cos(a) * R, y0 - R + Math.sin(a) * R)) } }
      else p.push(V2(x0, y0), V2(x1, y0))
      if (Q) { for (let k = 0; k <= 10; k++) { const a = -(k / 10) * Math.PI / 2; p.push(V2(x1 - Q + Math.cos(a) * Q, y1 + Q + Math.sin(a) * Q)) } for (let k = 0; k <= 10; k++) { const a = -Math.PI / 2 - (k / 10) * Math.PI / 2; p.push(V2(x0 + Q + Math.cos(a) * Q, y1 + Q + Math.sin(a) * Q)) } } else p.push(V2(x1, y1), V2(x0, y1))
      const g = extrude([THREE.ShapeUtils.area(p) < 0 ? p.reverse() : p]); b.z = i * 0.02
      const m = mesh(g, pattern(mat(b.color), PAT[b.id] || ''), this.g, 0, 0, b.z - 1.1); m.scale.z = 1.1; m.castShadow = false; b.m = m
    })
    // 岛的侧面像千层蛋糕
    const w = x1 - x0, cx = this.W / 2, cy = -this.L / 2
    ;[['#ffffff', 0.35, 0.45, 1.55], ['#ff9cc4', 0.1, 0.7, 2.25], ['#fff0b0', 0.35, 0.5, 2.75], ['#8fe0c6', 0.05, 0.9, 3.65]].forEach(([c, o, h, z]) => { const m = mesh(plate(w + o * 2, this.L + o * 2, 2.4), c, this.g, cx, cy, -z); m.scale.z = h; m.receiveShadow = false })
    this.seaZ = -2.9
    this.isles = [[-26, -14, 6.5], [58, -30, 7.5], [-24, -58, 6], [57, -76, 6.5], [-7, 30, 9], [42, 34, 10], [17, 52, 14], [-44, 22, 12], [78, 16, 12]]
    const rects = [new THREE.Vector4(cx, cy, w / 2 + 0.6, this.L / 2 + 0.6)], s = (this.sea = new THREE.Mesh(new THREE.CircleGeometry(400, 48), sea(rects, this.isles.map(([x, y, r]) => new THREE.Vector3(x, y, r))))); s.position.set(cx, cy, this.seaZ); this.g.add(s)
  }
  boxes() {
    this.B = {}; this.grow = []
    for (const b of this.d.boxes) {
      const x = (b.x + b.w / 2) / U, y = -(b.y + b.h / 2) / U, base = this.bandAt(y).z, on = b.id === 'send' ? this.B.ask : b.id === 'btn' ? Object.values(this.B).find((q) => q.id === 'site' && Math.abs(q.x - x) < q.w / 2) : null, z = on ? on.z + on.top : base, top = on ? b.top - 0.8 + 0.35 : b.top
      const m = mesh(plate(b.w / U, b.h / U, b.r), M('#' + b.color.getHexString(), ['send', 'btn', 'enter'].includes(b.id) ? 0.7 : 0), this.g, x, y, z); m.scale.z = 0.02
      const k = b.id + (this.B[b.id] ? Object.keys(this.B).filter((q) => q.startsWith(b.id)).length + 1 : ''), o = (this.B[k] = { id: b.id, k, m, x, y, z, top, w: b.w / U, h: b.h / U, base }); this.grow.push(o)
      o.s = { x0: x - o.w / 2, x1: x + o.w / 2, y0: y - o.h / 2, y1: y + o.h / 2, top: z + top, k }; this.solids.push(o.s)
      if (b.id === 'phone') { o.scr = mesh(plate(o.w - 0.55, o.h - 0.55, 0.78), M(['#6fe3bd', '#ff9cc4', '#ffe45e'][Object.keys(this.B).filter((q) => q.startsWith('phone')).length - 1]), this.g, x, y, z); o.scr.scale.z = 0.03 }
    }
  }
  topAt(px, py) { let z = 0; const x = px / U, y = -py / U; for (const o of Object.values(this.B)) if (Math.abs(x - o.x) < o.w / 2 && Math.abs(y - o.y) < o.h / 2) z = Math.max(z, o.z + o.top); return z || this.bandAt(y).z }
  words() {
    const c = this.d.chars; for (const q of c) { q.z = this.topAt(q.x + q.adv / 2, q.y - q.fs * 0.35); q.o = this.owner(q); q.hop = 0 }
    this.text = new Text(c, mat('#fff')); this.g.add(this.text)
    this.h1 = []; this.h2 = []; let i = 0
    for (const q of this.d.heads) {
      const m = q.h1 ? M(candy([0, 5, 1, 2, 3, 4, 0, 2][i++]), 0.75) : M('#ffffff', 0.5), o = solo('d', q.ch, q.fs, q.h1 ? 0.6 : 0.26, m), u = o.userData, x = q.x / U + u.cx, y = -q.y / U + u.cy
      Object.assign(u, { x, y, yb: y - u.hy, z: this.bandAt(y).z, k: 0 }); this.lay(o, 0); this.g.add(o); (q.h1 ? this.h1 : this.h2).push(o)
    }
  }
  owner(q) { const x = (q.x + q.adv / 2) / U, y = -(q.y - q.fs * 0.35) / U; return Object.values(this.B).filter((o) => Math.abs(x - o.x) < o.w / 2 && Math.abs(y - o.y) < o.h / 2).sort((a, b) => b.z + b.top - a.z - a.top)[0] }
  // 标题字：0 平躺在页面上，1 站起来
  lay(o, k) { const u = o.userData, a = (k * Math.PI) / 2; o.rotation.set(a, 0, 0); o.position.set(u.x, u.yb + Math.cos(a) * u.hy + Math.sin(a) * 0, u.z + Math.sin(a) * u.hy + Math.cos(a) * u.hz); u.k = k }
  around() {
    // 四周的小岛、远山和云
    this.isles.forEach(([x, y, r], i) => {
      const g = new THREE.Group(); g.position.set(x, y, this.seaZ); this.g.add(g); mesh(cyl(r * 0.94, r, 1.2, 40), ['#8fe0c6', '#ffd83d', '#ff9cc4', '#b9a6ff'][i % 4], g).receiveShadow = true
      const n = i < 4 ? 2 : 4; for (let j = 0; j < n; j++) { const a = j * 2.2 + i, q = r * 0.42 * (j ? 1 : 0); const m = mountain(r * (j ? 0.42 : 0.62), r * (j ? 0.7 : 1.25) * (i > 3 ? 1.2 : 1), candy(i + j + 1), true); m.position.set(Math.cos(a) * q, Math.sin(a) * q, 1.1); g.add(m) }
      for (let j = 0; j < 4; j++) { const a = j * 1.7 + i * 2 + 3.6, l = lolly(rnd(0.8, 1.5), i + j); l.position.set(Math.cos(a) * r * 0.76, Math.sin(a) * r * 0.76, 1.1); g.add(l) }
      g.traverse((o) => { if (o.isMesh) o.castShadow = false })
    })
    this.clouds = Array.from({ length: 13 }, (_, i) => { const c = cloud(rnd(0.9, 1.9), i % 4 === 1 ? '#ffd3e4' : '#ffffff'); c.traverse((o) => { if (o.isMesh) o.castShadow = o.receiveShadow = false }); c.position.set(i % 2 ? rnd(-24, -12) : rnd(43, 54), 6 - i * 8.4, rnd(2, 6)); c.v = rnd(0.25, 0.7); this.g.add(c); return c })
  }
  plants() {
    // 两条边上的草、糖果树、花和路灯
    const n = 9000, base = new THREE.BufferGeometry(); base.setAttribute('position', new THREE.Float32BufferAttribute([-0.05, 0, 0, 0.05, 0, 0, -0.036, 0, 0.5, 0.036, 0, 0.5, 0, 0, 1], 3)); base.setAttribute('normal', new THREE.Float32BufferAttribute(Array(5).fill([0, -0.35, 0.94]).flat(), 3)); base.setAttribute('tip', new THREE.Float32BufferAttribute([0, 0, 0.5, 0.5, 1], 1)); base.setIndex([0, 1, 3, 0, 3, 2, 2, 3, 4])
    const gm = grass(new THREE.MeshLambertMaterial({ side: THREE.DoubleSide })), g = (this.grass = new THREE.InstancedMesh(base, gm, n + 2200)), m = new THREE.Matrix4(), c = new THREE.Color(), q = new THREE.Quaternion(), Z = new THREE.Vector3(0, 0, 1), mint = new THREE.Color('#38d6a0'), f = this.d.st[1]; g.frustumCulled = false; g.receiveShadow = true
    for (let i = 0; i < n + 2200; i++) {
      let x, y, z
      if (i < n) { const s = i % 2; x = s ? rnd(this.W + 0.7, this.W + EDGE - 0.12) : rnd(-EDGE + 0.12, -0.7); y = -rnd(1.4, this.L - 1.6); z = this.bandAt(y).z } else { x = (f.x + rnd(14, f.w - 14)) / U; y = -(f.y + rnd(14, f.h - 14)) / U; z = this.bandAt(y).z + this.B.frame.top }
      const s = rnd(0.32, 0.85); m.compose(new THREE.Vector3(x, y, z), q.setFromAxisAngle(Z, rnd(-0.7, 0.7)), new THREE.Vector3(1.25, 1, s)); g.setMatrixAt(i, m); c.copy(i < n ? this.bandAt(y).color : mint).lerp(mint, i < n ? 0.5 : 0).offsetHSL(rnd(-0.025, 0.025), 0, rnd(-0.05, 0.07)); g.setColorAt(i, c)
    }
    g.count = 0; this.grassN = n + 2200; this.g.add(g); this.plant = []; this.lamps = []
    const put = (o, x, y, r = 0) => { o.position.set(x, y, this.bandAt(y).z); o.userData.s = o.scale.x; o.scale.setScalar(0.001); this.g.add(o); this.plant.push(o); if (r) this.rounds.push({ x, y, r, top: 9 }); return o }
    for (let i = 0; i < 38; i++) { const s = i % 2, y = -3 - (i / 38) * (this.L - 6) + rnd(-0.6, 0.6); if (i % 5 === 2) { this.lamps.push(put(lamp(i), s ? this.W + 0.9 : -0.9, y, 0.2)); this.lamps.at(-1).userData.c = candy(i) } else put(lolly(rnd(0.8, 1.35), i), s ? this.W + rnd(1.5, 2.6) : -rnd(1.5, 2.6), y, 0.3) }
    for (let i = 0; i < 46; i++) { const s = i % 2; const o = flower(i); o.scale.setScalar(rnd(0.8, 1.3)); put(o, s ? this.W + rnd(0.7, 3.2) : -rnd(0.7, 3.2), -rnd(2, this.L - 2)) }
    // 夜里灯下的一圈光
    const cv = document.createElement('canvas'); cv.width = cv.height = 128; const x = cv.getContext('2d'), gr = x.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,.42)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 128, 128)
    this.haloT = new THREE.CanvasTexture(cv); this.halos = []
    for (const l of this.lamps) this.halo(l.position.x, l.position.y, l.position.z + 0.06, 7, l.userData.c)
    this.h1.forEach((o) => this.halo(o.userData.x, o.userData.yb - 1.2, o.userData.z + 0.06, 6.5, '#' + o.userData.mesh.material.color.getHexString()))
  }
  halo(x, y, z, s, c) { const m = new THREE.Mesh(new THREE.PlaneGeometry(s, s), new THREE.MeshBasicMaterial({ map: this.haloT, color: c, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); m.position.set(x, y, z); m.visible = false; m.renderOrder = 2; this.g.add(m); this.halos.push(m); return m }
  // 整页从平面长出来：离 (x,y) 越近越先长
  sprout(x, y) { this.up = 1e-4; this.sx = x; this.sy = y }
  // 一圈波浪从某处荡开，字跟着跳
  ripple(x, y, h = 1) { this.fx.push({ x, y, t: 0, h }) }
  update(dt, cam, hero) {
    this.t += dt; time.value = this.t; wind.value = damp(wind.value, this.windTo || 0, 1.4, dt); grass.hero.value.copy(hero)
    if (Math.abs(this.night - this.nightTo) > 0.001) { this.night = damp(this.night, this.nightTo, 2.6, dt); if (Math.abs(this.night - this.nightTo) < 0.004) this.night = this.nightTo; const n = this.night; night.value = n; this.stage.setNight(n); setGlow(n); this.scene.fog.color.copy(this.dayF).lerp(this.nF, n); for (const h of this.halos) { h.visible = n > 0.02; h.material.opacity = n * 0.5 } }
    for (const c of this.clouds) { c.position.y += c.v * dt * (1 + wind.value * 9); if (c.position.y > 34) c.position.y = -this.L - 12 }
    let dirty = this.fx.length > 0
    if (this.up && this.up < 4) {
      this.up += dt; dirty = true
      for (const o of this.grow) { const k = clamp((this.up - Math.hypot(o.x - this.sx, o.y - this.sy) * 0.035) / 0.7); o.k = k; o.m.scale.z = Math.max(0.02, back(k) * o.top); if (o.scr) o.scr.position.z = o.z + Math.max(0.02, back(k) * o.top) }
      for (const o of this.plant) { const k = clamp((this.up - 0.3 - Math.hypot(o.position.x - this.sx, o.position.y - this.sy) * 0.03) / 0.6); o.scale.setScalar(Math.max(0.001, back(k) * o.userData.s)) }
      this.grass.count = Math.floor(this.grassN * clamp(this.up / 2))
    }
    if (dirty) {
      const tl = 0.62 * back(clamp((this.up - 1.4) / 0.8))
      for (const c of this.d.chars) {
        let h = 0; const x = c.x / U, y = -c.y / U
        for (const f of this.fx) { const d = Math.hypot(x - f.x, y - f.y) - f.t * 22; if (d > -5 && d < 0) h += Math.sin((-d / 5) * Math.PI) * f.h * Math.max(0, 1 - f.t / 2.2) }
        const o = c.o, z = o ? o.z + Math.max(0.02, o.m.scale.z) : c.z; if (c.gone) continue
        this.text.put(c, z + h + 0.01, 0.03 + (c.fs / U) * 0.03, x, y, 1, tl * (c.fs < 17 ? 0.38 : c.fs < 30 ? 0.74 : c.fs > 40 ? 0.55 : 1))
      }
      this.fx = this.fx.filter((f) => (f.t += dt) < 2.4)
    }
    this.sky.position.copy(cam.position); this.sky.scale.setScalar(300)
  }
}
