import * as THREE from 'three'
import { U, M, mat, mesh, plate, disc, rnd, clamp, damp, lerp, io, back } from '../kit.js'
import { solo } from '../type.js'
import * as snd from '../sound.js'
import { mill, mountain, lolly, cloud, tile, tool, candy, cyl, ball, box, pl, rocket, house, cat, flower } from './props.js'
const R = (r) => ({ x0: r.x / U, x1: (r.x + r.w) / U, y0: -(r.y + r.h) / U, y1: -r.y / U, cx: (r.x + r.w / 2) / U, cy: -(r.y + r.h / 2) / U, w: r.w / U, h: r.h / U })
const within = (p, r, m = 0) => p.x > r.x0 - m && p.x < r.x1 + m && p.y > r.y0 - m && p.y < r.y1 + m
class Station {
  constructor(G, id, r) { this.G = G; this.id = id; this.r = r; this.g = new THREE.Group(); G.world.g.add(this.g); this.k = 0; this.t = 0; this.pieces = [] }
  near(p) { return within(p, this.r, 1.2) }
  // 登记一个会“长出来”的零件
  sprout(o, s = o.scale.x) { o.userData.s = s; o.scale.setScalar(0.001); this.g.add(o); this.pieces.push(o); return o }
  grow(dt) { if (this.k >= 1.6 || !this.on) return; this.k += dt; this.pieces.forEach((o, i) => { const k = clamp((this.k - i * (0.7 / this.pieces.length)) / 0.8); o.scale.setScalar(Math.max(0.001, back(k) * o.userData.s)) }) }
  finish() { if (this.done) return; this.done = true; this.G.complete(this.id) }
  update(dt, p) { this.t += dt; this.grow(dt); this.tick(dt, p) }
}

// 1 那段 CSS 风景，长成真的
class Valley extends Station {
  constructor(G, d) {
    super(G, 1, R(d.st[1])); const W = G.world, z = W.B.frame.z + W.B.frame.top, m = d.main, X = (x) => (m.x + (x / 400) * m.w) / U, r = this.r, put = (o, x, y) => { o.position.set(x, y, z); this.sprout(o); return o }; this.z = z
    for (const [x, rad, h, c, dy] of [[52, 1.5, 3, '#6fe3bd', -1.5], [124, 1.9, 4.2, '#4aa3ff', -1.7], [205, 2.3, 5.4, '#9c6bff', -1.9], [290, 1.8, 3.8, '#ff8fbc', -1.6], [356, 1.4, 2.8, '#ffc21f', -1.5]]) put(mountain(rad, h, c), X(x), r.y1 + dy)
    this.mills = [[118, 0.82, 0, -6.6], [232, 1.15, 1, -6], [338, 0.92, 4, -7.2]].map(([x, s, c, y]) => { const o = put(mill(s, c), X(x), r.y1 + y); W.rounds.push({ x: X(x), y: r.y1 + y, r: 0.62 * s, top: z + 5 * s }); return o })
    ;[[70, 1, -9.7], [150, 4, -10.6], [184, 1, -9], [300, 4, -10.2]].forEach(([x, c, y], i) => put(lolly(0.9 + (i % 2) * 0.35, c), X(x), r.y1 + y))
    this.cl = [[70, -3, 5.6, 0.62], [210, -4.4, 6.6, 0.8], [330, -3.2, 5.8, 0.66]].map(([x, y, h, s]) => { const o = put(cloud(s), X(x), r.y1 + y); o.position.z = z + h; o.userData.x = o.position.x; return o })
    // 开关
    const s = (this.sw = new THREE.Group()), y = r.y0 - 1.55; s.position.set(r.cx, y, W.bandAt(y).z); mesh(pl(4, 1.9, 0.95, 0.35), '#35245c', s); mesh(pl(3.6, 1.5, 0.75, 0.42), M('#b9a6ff', 0.4), s); this.track = s.children[1]; this.knob = mesh(cyl(0.66, 0.66, 0.34, 32), M('#ffffff', 0.6), s, -1.05, 0, 0.42); this.sprout(s)
    this.sx = r.cx; this.sy = y; this.fast = false; this.kx = -1.05
    this.aim = { x: r.cx, y, z: 1.6 }; this.hint = '踩一下开关'
  }
  tick(dt, p) {
    const W = this.G.world, on = Math.abs(p.x - this.sx) < 2.1 && Math.abs(p.y - this.sy) < 1.05 && p.z < 1.2 && p.ground
    if (on && !this.was) { this.fast = !this.fast; W.windTo = this.fast ? 1 : 0; snd.wood(1.4); if (this.fast) snd.whoosh(1.6); this.track.material = M(this.fast ? '#ff4f93' : '#b9a6ff', 0.4); if (this.fast) { this.finish(); W.ripple(this.sx, this.sy, 0.9) } }
    this.was = on; this.kx = damp(this.kx, this.fast ? 1.05 : -1.05, 14, dt); this.knob.position.x = this.kx
    this.spin = damp(this.spin || 0.7, this.fast ? 7.5 : 0.7, 1.2, dt); this.mills.forEach((m, i) => (m.fan.rotation.y += this.spin * (1 - i * 0.16) * dt))
    this.cl.forEach((c, i) => { c.position.x = this.r.x0 + 1 + ((((c.userData.x - this.r.x0 - 1 + (c.userData.dx = (c.userData.dx || 0) + dt * (0.25 + this.G.wind() * 2.6) * (1 + i * 0.2))) % (this.r.w - 2)) + this.r.w - 2) % (this.r.w - 2)) })
    // 起风以后在这片草地上跳，会被托得很高
    p.float = this.fast && within(p, this.r) ? 0.3 : 1
  }
}

// 2 博客：一本立体书，在右边那页上跳一下就翻页
class Book extends Station {
  constructor(G, d) {
    super(G, 2, R(d.show[0])); const W = G.world, z = (this.z = W.B.site.z + W.B.site.top), r = this.r, b = new THREE.Group(); b.position.set(r.cx, r.cy, z); this.b = b
    this.pw = 5.2; this.ph = 7; const { pw, ph } = this
    mesh(pl(pw + 0.35, ph + 0.6, 0.3, 0.2), M('#ff4f93', 0.3), b, -pw / 2 - 0.05, 0, 0); mesh(pl(pw + 0.35, ph + 0.6, 0.3, 0.2), M('#ff4f93', 0.3), b, pw / 2 + 0.05, 0, 0); mesh(box(0.5, ph + 0.6, 0.14), '#d94f86', b)
    mesh(pl(pw, ph, 0.12, 0.28), '#fffafc', b, -pw / 2, 0, 0.2); mesh(pl(pw, ph, 0.12, 0.28), '#fffafc', b, pw / 2, 0, 0.2)
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) mesh(pl(i ? (i === 4 ? 2 : 3.4) : 1.6, 0.16, 0.08, 0.02), i ? '#e3d8f0' : candy(s + 1), b, s * pw / 2 + (i ? (i === 4 ? -0.7 : 0) : -0.9), 2.2 - i * 0.62 - 0, 0.485).castShadow = false
    // 会翻的那张纸，沿书脊卷过去
    const g = (this.leaf = new THREE.PlaneGeometry(pw, ph, 18, 1).translate(pw / 2, 0, 0)); this.lx = Array.from(g.attributes.position.array); this.page = mesh(g, new THREE.MeshLambertMaterial({ color: '#fff4fa', side: 2 }), b, 0, 0, 0.5); this.page.visible = false
    // 三幕：技术、生活、胡思乱想
    const S = () => { const q = new THREE.Group(); q.position.z = 0.5; q.scale.z = 0.001; q.visible = false; b.add(q); return q }, a = S(), l = S(), w = S()
    { mesh(pl(3.6, 0.25, 0.08, 2.5), '#35245c', a, -2.4, 0.9, 0.5); const n = mesh(plate(3.2, 2.05, 0.1), M('#6fe3bd', 0.8), a, -2.4, 0.76, 1.75); n.rotation.x = Math.PI / 2; n.scale.z = 0.05; for (let i = 0; i < 5; i++) { const q = mesh(plate([1.4, 2.1, 1.7, 2.4, 0.9][i], 0.16, 0.08), M(['#ff4f93', '#ffffff', '#ffd23f', '#ffffff', '#ff4f93'][i], 0.8), a, -2.4 + (i % 4 ? -0.05 : -0.5), 0.7, 2.45 - i * 0.34); q.rotation.x = Math.PI / 2; q.scale.z = 0.05 } mesh(box(0.5, 0.3, 0.5), '#35245c', a, -2.4, 1, 0); for (let i = 0; i < 24; i++) mesh(pl(0.46, 0.46, 0.1, 0.24), i % 7 ? '#ffffff' : candy(i), a, 1 + (i % 8) * 0.55 - 0.15, 0.4 - Math.floor(i / 8) * 0.56, 0); mesh(cyl(0.42, 0.34, 0.8, 24), '#ffc21f', a, 3.8, 1.9, 0) }
    { const h = house(0); h.position.set(-2.6, 1, 0); h.scale.setScalar(1.25); l.add(h); const c = (this.cat = cat()); c.position.set(1.4, 0.2, 0); c.scale.setScalar(1.5); l.add(c); for (const [x, y, k] of [[3.7, 1.9, 1], [-4.5, -1, 4], [3.6, -1.6, 2]]) { const t = lolly(0.95, k); t.position.set(x, y, 0); l.add(t) } for (let i = 0; i < 9; i++) { const f = flower(i); f.position.set(-3.8 + (i % 5) * 0.8 + (i > 4 ? 4 : 0), -1.9 - (i % 2) * 0.5, 0); l.add(f) } }
    { this.rk = rocket(); this.rk.position.set(-2.5, 0.6, 0.2); w.add(this.rk); const pn = (this.planet = new THREE.Group()); pn.position.set(2.5, 0.8, 2.3); mesh(ball(1.15, 32), M('#ffc21f', 0.6), pn); const rg = mesh(new THREE.TorusGeometry(1.8, 0.13, 10, 48), '#ff5fa0', pn); rg.scale.z = 0.5; rg.rotation.set(0.35, 0.3, 0); w.add(pn); for (let i = 0; i < 8; i++) { const s = mesh(ball(0.16, 8), M(candy(i), 1), w, Math.cos(i * 0.8) * 4, Math.sin(i * 0.8) * 2.6, 0.6 + (i % 4) * 0.8); s.scale.setScalar(1) } }
    this.sc = [a, l, w]; this.open = -1; this.n = 0; this.ft = -1; this.sprout(b); this.s = { x0: r.cx - pw - 0.3, x1: r.cx + pw + 0.3, y0: r.cy - ph / 2 - 0.3, y1: r.cy + ph / 2 + 0.3, top: z + 0.48 }; W.solids.push(this.s)
    this.aim = { x: r.cx + pw * 0.55, y: r.cy, z: z + 1.6 }; this.hint = '在右边这页跳一下，翻页'
  }
  tick(dt, p) {
    const r = this.r, g = this.leaf, on = p.x > r.cx + 0.3 && p.x < r.cx + this.pw && Math.abs(p.y - r.cy) < this.ph / 2 && p.z < this.z + 0.8
    if (p.landed && on && this.ft < 0 && p.fall > 5) { this.ft = 0; this.page.visible = true; snd.whoosh(0.6); p.vz = 15; p.vx = -7; p.ground = false; this.G.hero.squash(5) }
    if (this.ft >= 0) {
      this.ft += dt / 0.75; const k = io(clamp(this.ft)), A = g.attributes.position
      for (let i = 0; i < A.count; i++) { const x = this.lx[i * 3], y = this.lx[i * 3 + 1], u = x / this.pw, a = Math.PI * clamp(k * 1.35 - (1 - u) * 0.0 - 0.35 * u * Math.sin(k * Math.PI), 0, 1); A.setXYZ(i, Math.cos(a) * x, y, Math.sin(a) * x + 0.02) }
      A.needsUpdate = true; g.computeVertexNormals()
      if (this.ft > 0.55 && !this.sw) { this.sw = true; this.open = (this.open + 1) % 3; snd.pop(this.open * 4); this.G.fx.burst(r.cx, r.cy, this.z + 1.5, 26, 5, 0.18) }
      if (this.ft >= 1) { this.ft = -1; this.sw = false; this.page.visible = false; if (++this.n === 3) this.finish() }
    }
    this.sc.forEach((s, i) => { const v = this.v || (this.v = [0, 0, 0]), to = i === this.open ? 1 : 0.001; v[i] += ((to - s.scale.z) * 260 - v[i] * 15) * dt; s.scale.z = Math.max(0.001, s.scale.z + v[i] * dt); s.visible = s.scale.z > 0.02 })
    this.planet.rotation.z += dt * 0.7; this.planet.position.z = 2.3 + Math.sin(this.t * 1.5) * 0.2; this.rk.position.z = 0.3 + Math.abs(Math.sin(this.t * 2)) * 0.5; this.cat.tail.rotation.z = Math.sin(this.t * 3) * 0.5
  }
}

// 3 Markdown：踩哪个键，右边的字就变成那样
class Marks extends Station {
  constructor(G, d) {
    super(G, 3, R(d.show[1])); const W = G.world, z = (this.z = W.B.site2.z + W.B.site2.top), r = this.r, f = new THREE.Group(); f.position.set(r.cx, r.cy, z); this.f = f
    mesh(pl(r.w, r.h, 0.45, 0.16), '#35245c', f); mesh(pl(r.w / 2 - 0.25, r.h - 0.4, 0.35, 0.2), '#ffffff', f, r.w / 4 - 0.02, 0, 0); this.sprout(f)
    this.keys = ['#', '**', '-', '>'].map((s, i) => { const x = -r.w / 4 + (i % 2 ? 1.42 : -1.42), y = i < 2 ? 1.75 : -1.35, k = new THREE.Group(), cap = mesh(pl(2.45, 2.55, 0.4, 0.75), M(candy([0, 1, 2, 4][i]), 0.6), k); mesh(pl(2.1, 2.15, 0.35, 0.82), M(candy([0, 1, 2, 4][i]), 0.6), k); let j = 0; for (const ch of s) { const o = solo('700', ch, 74, 0.14, M('#ffffff', 0.9)); o.position.set(s.length > 1 ? (j++ ? 0.42 : -0.42) : 0, s === '**' ? -0.05 : 0, 0.86); k.add(o) } k.position.set(x, y, 0.16); f.add(k); const S = { x0: r.cx + x - 1.22, x1: r.cx + x + 1.22, y0: r.cy + y - 1.27, y1: r.cy + y + 1.27, top: z + 0.98 }; W.solids.push(S); return { k, S, d: 0, s } })
    this.tx = [...'写点什么'].map((c, i) => { const o = solo('d', c, 48, 0.3, M(candy(i), 0.7)); o.userData.i = i; f.add(o); return Object.assign(o, { px: 0, py: 0, sc: 1, h: 0.3, a: 0, v: [0, 0, 0, 0, 0] }) })
    this.dots = this.tx.map((_, i) => mesh(ball(0.2), M('#ff4f93', 0.6), f)); this.dots.forEach((q) => q.scale.setScalar(0.001)); this.quo = mesh(pl(5.2, 3.2, 0.4, 0.3), M('#d9ccff', 0.3), f, r.w / 4, 0, 0.1); this.qbar = mesh(pl(0.3, 3.2, 0.1, 0.8), M('#9c6bff', 0.6), f, r.w / 4 - 2.55, 0, 0.1); this.quo.scale.z = this.qbar.scale.z = 0.001
    this.mode = ''; this.used = new Set(); this.aim = { x: r.x0 + r.w / 4, y: r.cy, z: z + 2.6 }; this.hint = '跳到按键上试试'
  }
  tick(dt, p) {
    const r = this.r, cx = r.w / 4
    for (const k of this.keys) {
      const on = p.ground && p.x > k.S.x0 && p.x < k.S.x1 && p.y > k.S.y0 && p.y < k.S.y1 && p.z < k.S.top + 0.4
      if (on && !k.on) { snd.key(2); snd.tick(['#', '**', '-', '>'].indexOf(k.s) * 3); this.mode = k.s; this.used.add(k.s); this.G.fx.burst(r.cx + cx, r.cy, this.z + 1, 14, 4, 0.14); if (this.used.size === 3) setTimeout(() => this.finish(), 700) }
      k.on = on; k.d = damp(k.d, on ? 0.42 : 0, 22, dt); k.k.position.z = 0.16 - k.d; k.S.top = this.z + 0.98 - k.d
    }
    const m = this.mode
    this.tx.forEach((o, i) => {
      const T = m === '#' ? [cx + (i - 1.5) * 1.42, -1.1, 1.42, 0.5, 1] : m === '**' ? [cx + (i - 1.5) * 1.3, 0, 1.12, 1.7, 0] : m === '-' ? [cx - 0.2, 2.4 - i * 1.6, 1, 0.35, 0] : m === '>' ? [cx + (i - 1.5) * 1.05 + 0.1, 0, 0.85, 0.35, 0] : [cx + (i - 1.5) * 1.2, 0.9, 1, 0.25, 0], C = [o.px || T[0], o.py, o.sc, o.h, o.a]
      T.forEach((t, j) => { o.v[j] += ((t - C[j]) * 190 - o.v[j] * 13) * dt; C[j] += o.v[j] * dt }); [o.px, o.py, o.sc, o.h, o.a] = C
      const u = o.userData, a = clamp(o.a, -0.1, 1.2) * Math.PI / 2, base = 0.2 + (m === '>' ? 0.28 : 0); u.mesh.scale.z = Math.max(0.05, o.h); u.mesh.position.z = 0; o.scale.setScalar(Math.max(0.2, o.sc)); o.rotation.x = a; o.position.set(o.px, o.py, base + Math.sin(a) * u.hy * o.sc)
      const q = this.dots[i], ds = damp(q.scale.x, m === '-' ? 1 : 0.001, 10, dt); q.scale.setScalar(ds); q.position.set(cx - 1.5, 2.4 - i * 1.6, 0.4 + Math.abs(Math.sin(this.t * 4 + i * 0.6)) * 0.7)
    })
    const qk = damp(this.quo.scale.z, m === '>' ? 1 : 0.001, 9, dt); this.quo.scale.z = this.qbar.scale.z = qk; this.quo.visible = this.qbar.visible = qk > 0.02
  }
}

// 5 听力：和小程序一样，报一串数字，再到 3×4 的键盘上按出来。跳起来落在键上算按下，直接点也行
const PAD = [...'123456789', '清空', '0', '重听'], DAY = new THREE.Color('#ffffff'), LIT = new THREE.Color('#ffd23f'), PL = new THREE.Plane(new THREE.Vector3(0, 0, 1)), HIT = new THREE.Vector3()
class Ear extends Station {
  constructor(G, d) {
    super(G, 5, R(d.st[5])); const W = G.world, b = W.B.phone2, z = (this.z = b.z + b.top + 0.03), r = this.r, f = (this.f = new THREE.Group()); f.position.set(r.cx, r.cy, z); this.sprout(f)
    this.keys = PAD.map((s, i) => {
      const act = s.length > 1, x = ((i % 3) - 1) * 1.74, y = 0.72 - Math.floor(i / 3) * 1.6, g = new THREE.Group(), c = act ? new THREE.Color(candy(i === 9 ? 4 : 2)) : DAY, m = mesh(pl(1.52, 1.38, 0.36, 0.3), mat(c), g); m.material.emissive.copy(LIT); m.material.emissiveIntensity = 0
      ;[...s].forEach((ch, j) => { const o = solo('700', ch, act ? 21 : 38, 0.08, act ? M('#ffffff', 0.9) : M('#35245c')); o.position.set(act ? (j - 0.5) * 0.56 : 0, 0, 0.34); g.add(o) }); g.position.set(x, y, 0); f.add(g)
      W.solids.push({ x0: r.cx + x - 0.76, x1: r.cx + x + 0.76, y0: r.cy + y - 0.69, y1: r.cy + y + 0.69, top: z + 0.32 }); return { s, g, m, c, x: r.cx + x, y: r.cy + y, l: 0 }
    })
    this.bars = Array.from({ length: 5 }, (_, i) => { const o = mesh(pl(0.3, 1.5, 0.15, 0.2), M(['#ff4f93', '#ffffff', '#9c6bff'][i % 3], 0.6), f, (i - 2) * 0.62, 3.75, 0); return o })
    this.out = new THREE.Group(); this.out.position.set(0, 2.3, 0.5); this.out.rotation.x = 0.8; f.add(this.out)
    this.lv = 0; this.st = 'idle'; this.round = 0; this.typed = ''; this.seq = ''; this.top = z + 0.32; this.aim = { x: r.cx, y: r.cy + 0.3, z: z + 1.7 }; this.hint = '站上来，听一串数字'
  }
  show(s, bad) { this.typed = s; this.out.clear(); const w = Math.min(0.82, 4.9 / Math.max(1, s.length)); [...s].forEach((c, i) => { const o = solo('700', c, w * 58, 0.12, M(bad ? '#e0245e' : '#35245c', 0.6)); o.position.x = (i - (s.length - 1) / 2) * w; this.out.add(o) }) }
  // 念一个数字；没有语音，或者需要帮忙的时候，键盘上那个键会一起亮
  read(n) { const i = PAD.indexOf(n), ok = snd.say(n, 1.1); if (!ok) snd.tick(+n); if (!ok || this.help) this.keys[i].l = 1; this.lv = 1 }
  play(help) { this.help = help; this.st = 'say'; this.i = 0; this.w = 0.7; this.show('') }
  deal() { const n = 3 + this.round; let s = ''; while (s.length < n) { const c = String(Math.floor(rnd(10))); if (c !== s.at(-1)) s += c } this.seq = s; this.G.tip(`当前长度 ${n}，听好`, 3); this.play(this.round === 0) }
  press(i) {
    const k = this.keys[i]; k.l = 1; snd.key(1.2); if (this.st === 'say' || this.st === 'wait') return
    if (k.s === '重听') return this.st === 'ask' ? (this.G.tip('再听一遍', 2), this.play(true)) : this.deal()
    if (this.st !== 'ask') { if (k.s.length === 1) snd.say(k.s, 1.1) || snd.tick(+k.s); return }
    this.q = 0; if (k.s === '清空') return this.show(''); snd.tick(+k.s); this.show(this.typed + k.s); if (this.typed.length === this.seq.length) this.check()
  }
  check() {
    const { G, r } = this; this.st = 'wait'
    if (this.typed !== this.seq) { snd.err(); this.show(this.typed, true); G.tip(`正确答案是 ${this.seq}，再按一次`, 5); setTimeout(() => { this.show(''); this.st = 'ask'; this.q = 0 }, 1300); return }
    this.round++; G.fx.burst(r.cx, r.cy + 1, this.z + 1, 40, 6, 0.18)
    if (this.round < 2) { snd.good(); G.tip('对了，再来一串长一点的', 3); setTimeout(() => this.deal(), 1600) } else { setTimeout(() => { this.st = 'end'; this.finish() }, 500) }
  }
  over(ray) { if (!this.on || !this.near(this.G.p)) return -1; PL.constant = -this.top; if (!ray.intersectPlane(PL, HIT)) return -1; return this.keys.findIndex((k) => Math.abs(HIT.x - k.x) < 0.8 && Math.abs(HIT.y - k.y) < 0.73) }
  tap(ray) { const i = this.over(ray); if (i < 0) return false; if (this.st === 'idle') this.deal(); else this.press(i); return true }
  tick(dt, p) {
    const on = within(p, this.r) && p.z > this.z - 0.5, hit = this.keys.findIndex((k) => Math.abs(p.x - k.x) < 0.8 && Math.abs(p.y - k.y) < 0.73 && p.z < this.top + 0.6)
    if (this.st === 'idle' && on && !this.done) this.deal(); else if (on && p.landed && hit >= 0) this.press(hit)
    if (this.st === 'say' && (this.w -= dt) < 0) { if (this.i < this.seq.length) { this.read(this.seq[this.i++]); this.w = 0.78 } else { this.st = 'ask'; this.q = 0; this.G.tip('跳到数字上按出来，直接点也行', 6) } }
    // 站着不动太久，就再放一遍，这次会亮
    if (this.st === 'ask' && on && (this.q += dt) > 11) { this.G.tip('再听一遍', 2); this.play(true) }
    if (!on && this.st === 'ask' && !this.near(p)) { if ((this.away = (this.away || 0) + dt) > 4) { this.st = this.done ? 'end' : 'idle'; this.away = 0; this.show('') } } else this.away = 0
    this.lv = damp(this.lv, 0, 3.2, dt); this.keys.forEach((k, i) => { k.l = damp(k.l, hit === i && p.ground ? 0.3 : 0, 4.5, dt); k.g.position.z = -0.17 * Math.min(1, k.l * 1.3); k.m.material.color.copy(k.c).lerp(LIT, Math.min(1, k.l)); k.m.material.emissiveIntensity = k.l * 0.3 + this.G.world.night * 0.12 })
    this.bars.forEach((b, i) => (b.scale.y = 0.16 + (0.06 + this.lv * 0.9) * Math.abs(Math.sin(this.t * (3 + this.lv * 8) + i * 1.3))))
    const ms = this.G.mouse, h = ms?.pointerType === 'mouse' && (!this.G.pop || this.G.pop.dead) && this.near(p) && this.over(this.G.stage.ray(ms.clientX, ms.clientY)) >= 0; if (h !== this.hv) { this.hv = h; if (this.G.stage) this.G.stage.r.domElement.style.cursor = h ? 'pointer' : '' }
  }
}

// 6 百宝箱：跳到盖子上，箱子就开
class Chest extends Station {
  constructor(G, d) {
    super(G, 6, R(d.st[6])); const W = G.world, b = W.B.phone3, z = (this.z = b.z + b.top + 0.03), r = this.r, c = (this.c = new THREE.Group()); c.position.set(r.cx, r.cy - 0.4, z)
    const w = 3.7, h = 2.7; mesh(pl(w, h, 0.25, 0.12), '#e06a2f', c); for (const [a, e, x, y] of [[w, 0.22, 0, -h / 2 + 0.11], [w, 0.22, 0, h / 2 - 0.11], [0.22, h, -w / 2 + 0.11, 0], [0.22, h, w / 2 - 0.11, 0]]) mesh(pl(a, e, 0.08, 1.25), '#ff8a4c', c, x, y, 0); mesh(pl(0.6, 0.16, 0.06, 0.6), M('#ffd23f', 0.6), c, 0, -h / 2 - 0.05, 0.75); for (const x of [-1.2, 1.2]) mesh(pl(0.32, h + 0.08, 0.05, 1.26), '#ffd23f', c, x, 0, 0)
    this.lid = new THREE.Group(); this.lid.position.set(0, h / 2, 1.25); mesh(pl(w + 0.24, h + 0.24, 0.3, 0.62), '#ff4f93', this.lid, 0, -h / 2, 0); for (const x of [-1.2, 1.2]) mesh(pl(0.32, h + 0.26, 0.05, 0.66), '#ffd23f', this.lid, x, -h / 2, 0); c.add(this.lid); this.sprout(c); this.a = 0; this.va = 0
    this.S = { x0: r.cx - w / 2, x1: r.cx + w / 2, y0: r.cy - 0.4 - h / 2, y1: r.cy - 0.4 + h / 2, top: z + 1.87 }; W.solids.push(this.S)
    this.aim = { x: r.cx, y: r.cy - 0.4, z: z + 3.2 }; this.hint = '跳到箱盖上'
  }
  tick(dt, p) {
    const S = this.S, on = p.x > S.x0 && p.x < S.x1 && p.y > S.y0 && p.y < S.y1
    if (!this.op && p.landed && on && p.z > S.top - 0.3) { this.op = 1; this.G.hero.squash(-7); snd.wood(1.5); this.shake = 1; setTimeout(() => this.burst(), 420) }
    if (this.shake) { this.shake = damp(this.shake, 0, 3, dt); this.c.rotation.z = Math.sin(this.t * 60) * 0.04 * this.shake }
    const to = this.op === 2 ? 1.95 : 0; this.va += ((to - this.a) * 160 - this.va * 9) * dt; this.a += this.va * dt; this.lid.rotation.x = -this.a
  }
  burst() {
    this.op = 2; const { G, r } = this, y = r.cy - 0.4; snd.crash(); snd.good(); if (G.p.z > this.S.top - 0.4) { G.p.vz = 19; G.p.vy = -5; G.p.ground = false } this.S.top = this.z + 1.25; G.fx.burst(r.cx, y, this.z + 1.5, 60, 9, 0.2); G.shake(0.35)
    for (let i = 0; i < 26; i++) setTimeout(() => { const o = tool(i % 7); o.position.set(r.cx + rnd(-1, 1), y + rnd(-0.6, 0.6), this.z + 1.7); o.rotation.set(rnd(6), rnd(6), 0); G.world.g.add(o); G.phys.add(o, { v: [rnd(-6, 6), rnd(-7, 3), rnd(11, 18)], w: [rnd(-6, 6), rnd(-6, 6), rnd(-6, 6)], bounce: 0.45 }); if (i % 3 === 0) snd.pop(i % 12) }, i * 45)
    setTimeout(() => this.finish(), 1500)
  }
}

// 4 麻将：推倒第一张，后面的自己来。牌立着会挡住后面的字，所以离手机上边远一点，标题下面那行说明才看得到
class Mahjong extends Station {
  constructor(G, d) {
    super(G, 4, R(d.st[4])); const W = G.world, b = W.B.phone, z = (this.z = b.z + b.top + 0.03), r = this.r, X = r.w / 2 - 1.12, y0 = r.y0 + 1.25, y1 = r.y1 - 2.7 - X, L = y1 - y0, arc = Math.PI * X, tot = L * 2 + arc, n = 17
    this.tiles = Array.from({ length: n }, (_, i) => { const s = (i / (n - 1)) * tot; let x, y, a; if (s < L) { x = r.cx - X; y = y0 + s; a = 0 } else if (s < L + arc) { const q = (s - L) / X; x = r.cx - Math.cos(q) * X; y = y1 + Math.sin(q) * X; a = -q } else { x = r.cx + X; y = y1 - (s - L - arc); a = Math.PI } const o = tile(i, 1.02, 1.42, 0.46); o.position.set(x, y, z + 0.72); o.rotation.z = a; o.userData.a = a; o.userData.home = [o.position.clone(), o.quaternion.clone()]; this.sprout(o, 1); return o })
    this.aim = { x: r.cx - X, y: y0 - 0.2, z: z + 2.6 }; this.hint = '推倒第一张牌'; this.b = null; this.hu = null
  }
  arm() { this.b = this.tiles.map((o) => { o.scale.setScalar(1); return this.G.phys.add(o, { bounce: 0.02, density: 1.2 }) }); this.go = 0 }
  tick(dt, p) {
    // 等页面完全立好、地面铺完再变成实物，不然牌会穿过岛掉进海里
    if (this.G.mode === 'play' && this.on && this.k > 1.5 && !this.b && !this.back) this.arm()
    if (!this.b) { if (this.back) { this.back += dt; this.tiles.forEach((o, i) => { if (!o.parent) this.g.add(o); const k = clamp((this.back - i * 0.03) / 0.5); if (k <= 0) return; o.position.lerp(o.userData.home[0], io(k)); o.quaternion.slerp(o.userData.home[1], io(k)); if (k >= 1 && !o.userData.ck) { o.userData.ck = 1; snd.wood(0.4) } }); if (this.back > 1.6) { this.back = 0; this.tiles.forEach((o) => (o.userData.ck = 0)) } } return }
    let f = 0; const v = new THREE.Vector3(); this.b.forEach((b, i) => { v.set(0, 0, 1).applyQuaternion(b.o.quaternion); const dn = b.dead || v.z < 0.72; if (dn && !b.dn) { b.dn = 1; snd.wood(0.6) } if (dn) f++
      // 万一哪张没接上，轻轻推它一把；还不倒就多用点力，往哪边倒都行
      const L = this.b[i - 1]?.dn, N = this.b[i + 1]?.dn, c = b.c || 0, s = L && N ? (c % 2 ? -1 : 1) : L ? 1 : N ? -1 : 0; if (s && !b.dn && (b.w = (b.w || 0) + dt) > 0.36) { b.w = 0; b.c = c + 1; const a = b.o.userData.a, m = b.rb.mass() * s * Math.min(3, 1 + c * 0.4), o = b.o.position; b.rb.applyImpulseAtPoint({ x: -Math.sin(a) * 1.6 * m, y: Math.cos(a) * 1.6 * m, z: 0 }, { x: o.x, y: o.y, z: o.z + 0.6 }, true) } })
    // 开始连着倒了，人就不再挡牌，站在路上也没关系
    if (f > 1) this.G.phys.ghost(true)
    if (f && f !== this.f0) this.go = 0.01; this.f0 = f
    if (this.go) { this.go += dt; if (!this.won && (f > this.tiles.length * 0.8 || (f > this.tiles.length * 0.6 && this.go > 1.5))) { this.won = true; this.cheer() } if (this.go > (this.won ? 7 : 5)) { this.b.forEach((b) => this.G.phys.remove(b, false)); this.b = null; this.G.phys.ghost(false); this.go = 0; this.won = false; this.back = 0.01 } }
  }
  cheer() {
    const { G, r } = this; snd.good(); G.fx.burst(r.cx, r.cy, this.z + 1.5, 70, 9, 0.22)
    if (!this.hu) { this.hu = [...'胡了'].map((c, i) => { const o = solo('d', c, 110, 0.6, M(candy(i), 0.9)); o.rotation.x = Math.PI / 2; this.G.world.g.add(o); return o }) }
    // 和小程序一样：一家赢，三家输，分数自己算好，还会念出来
    this.pay ||= [24, -8, -8, -8].map((v, i) => { const o = new THREE.Group(), m = M(v > 0 ? '#e0245e' : '#1f9c79', 0.7), s = String(v); mesh(pl(1.02, 1.02, 0.18, 0.2), '#ffffff', o); const n = solo('700', '东南西北'[i], 27, 0.08, M('#35245c')); n.position.z = 0.24; o.add(n); [...s].forEach((c, j) => { const q = solo('700', c, 30, 0.14, m); q.position.set((j - (s.length - 1) / 2) * 0.44, -0.98, 0.12); o.add(q) }); o.rotation.x = 1.05; G.world.g.add(o); return o }); snd.say('自摸，赢二十四分')
    let t = 0; G.ticks.push((dt) => { t += dt; this.pay.forEach((o, i) => { o.scale.setScalar(Math.max(0.001, back(clamp((t - 0.5 - i * 0.12) / 0.4)) * clamp((4 - t) * 3))); o.position.set(r.cx + (i - 1.5) * 1.2, r.cy - 1.3, this.z + 1.7) }); this.hu.forEach((o, i) => { const k = back(clamp((t - i * 0.18) / 0.5)) * clamp((4 - t) * 3); o.scale.setScalar(Math.max(0.001, k)); o.position.set(r.cx + (i - 0.5) * 2.7, r.cy + 1.5, this.z + 2.6 + Math.sin(t * 3 + i) * 0.15) }); return t >= 4.2 })
    setTimeout(() => this.finish(), 900)
  }
}
export const makeStations = (G, d) => [new Valley(G, d), new Book(G, d), new Marks(G, d), new Mahjong(G, d), new Ear(G, d), new Chest(G, d)]
