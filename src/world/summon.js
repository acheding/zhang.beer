import * as THREE from 'three'
import { M, mat, mesh, plate, rnd, clamp, damp, back } from '../kit.js'
import * as snd from '../sound.js'
import { Morph, surface } from './morph.js'
import { mill, mountain, lolly, flower, cloud, balloon, whale, rocket, car, house, cat, tile, tool, candy, cyl, ball, pl } from './props.js'
const RB = ['#ff4f93', '#ff8a4c', '#ffd23f', '#27c9a0', '#4aa3ff', '#9c6bff']
// 一句话 -> 一样东西。没有接大模型，就是一张词表；词表里没有的，就把那句话本身立起来
const WORDS = [
  // 带「花」但不是花的，抢在「花」前面认出来
  ['fire', /烟花|烟火|礼花/], ['snow', /雪花/],
  ['tiles', /麻将|牌|胡|mahjong/i], ['bridge', /桥|彩虹|路|rainbow|bridge/i], ['mill', /风车/], ['wind', /风|台风/], ['balloon', /气球|飘/], ['tramp', /蹦床|弹簧|弹|跳/], ['rocket', /火箭|飞|翅膀|太空|月球|fly|rocket/i], ['forest', /树|森林|糖/], ['flower', /花|春|玫瑰/], ['snow', /雪|冬|冷|圣诞|\bsnow/i], ['rain', /雨|\brain/i],
  ['night', /夜|晚|黑|星|月|暗|\bnight|\bdark/i], ['day', /天亮|白天|太阳|早|亮|日出|\bday|\bsun/i], ['coins', /钱|金|币|富|发财|工资|money/i], ['whale', /鲸|鱼|海|whale|fish/i], ['fire', /烟花|庆祝|生日|新年|快乐|party/i], ['cat', /猫|狗|宠物|朋友|陪|\bcats?\b|\bdogs?\b/i], ['car', /车|快|跑|\bcars?\b/i], ['house', /房|家|屋|城|楼|house|home/i], ['mountain', /山|mountain/i], ['cloud', /云|cloud/i], ['balls', /球|ball/i], ['food', /吃|番茄|水果|饿|饭/],
  // 大小放最后，不然“小汽车”会变成“变小”
  ['big', /大|巨|高|\bbig/i], ['small', /小|蚂蚁|迷你|small/i],
]
export class Summon {
  constructor(G) {
    this.G = G; this.m = new Morph(7000, 0.17); G.world.g.add(this.m); this.live = []; this.solid = []; this.n = 0; this.cv = document.createElement('canvas'); this.cx = this.cv.getContext('2d', { willReadFrequently: true })
    this.fall = null
  }
  // 把字画到小画布上，取出有墨的格子
  raster(text, px = 40) {
    const x = this.cx, f = `700 ${px}px P, "PingFang SC", "Microsoft YaHei", sans-serif`; x.font = f; const w = Math.min(1400, Math.ceil(x.measureText(text).width) + 8), h = Math.ceil(px * 1.3); this.cv.width = w; this.cv.height = h; x.font = f; x.textBaseline = 'middle'; x.fillStyle = '#000'; x.fillText(text, 4, h / 2)
    const d = x.getImageData(0, 0, w, h).data, r = []; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (d[(j * w + i) * 4 + 3] > 120) r.push([i - w / 2, h / 2 - j]); return { r, w, h }
  }
  say(text) {
    text = text.trim().slice(0, 30); if (!text || !this.raster(text).r.length) return
    const { G } = this, W = G.world, p = G.p, key = WORDS.find(([, r]) => r.test(text))?.[0] || 'word'; this.n++; snd.power()
    const big = /word|mountain|house|forest|flower|mill|cloud/.test(key), f0 = G.facing(), f = big && f0.y < 0.3 ? { x: 0, y: 1 } : f0, at = { x: clamp(p.x + f.x * 5, 2, W.W - 2), y: clamp(p.y + f.y * 5, -W.L + 3, -2.5) }; at.z = G.floor(at.x, at.y, 60)
    const o = this[key](at, text), { r, w } = this.raster(text), s = Math.min(0.09, 11 / w), c = new THREE.Color(), tz = p.z + 4.4, cs = RB.map((q) => new THREE.Color(q)), tgt = o?.isObject3D ? this.final(o) : null
    this.m.fill((i, q) => { const a = r[Math.floor(rnd(r.length))] || [0, 0]; q[0] = p.x + a[0] * s + rnd(-0.03, 0.03); q[1] = p.y + 0.6 + a[1] * s * 0.62; q[2] = tz + a[1] * s * 0.78; return cs[Math.floor(((a[0] + w / 2) / w) * 5.99)] || c }, tgt || ((i, q) => { const a = rnd(Math.PI * 2), d = Math.sqrt(rnd()) * 9; q[0] = p.x + Math.cos(a) * d; q[1] = p.y + Math.sin(a) * d; q[2] = tz + rnd(5, 14); return null }))
    this.m.play(1.9, 1.1); if (o?.isObject3D) { o.scale.setScalar(0.001); this.live.push({ o, t: -1.15, s: o.userData.s || 1, life: o.userData.life || 1e9 }) }
    W.ripple(p.x, p.y, 0.35); return key
  }
  final(o) { const s = o.userData.s || 1; o.scale.setScalar(s); return surface(o) }
  place(o, at, s = 1, solid) { o.position.set(at.x, at.y, at.z); o.userData.s = s; this.G.world.g.add(o); if (solid) this.G.world.rounds.push({ x: at.x, y: at.y, r: solid, top: at.z + 6, o }); return o }
  later(f, t) { setTimeout(f, t * 1000) }
  bridge(at) {
    const { G } = this, p = G.p, f = G.facing(), L = 19, H = 4.6, g = new THREE.Group(), a = Math.atan2(f.y, f.x), z0 = p.z - 0.05, ox = p.x + f.x * 1.1, oy = p.y + f.y * 1.1
    RB.forEach((c, i) => { const P = [], I = [], N = 40, w = 0.5, y0 = (i - 3) * w; for (let k = 0; k <= N; k++) { const u = k / N, z = 4 * H * u * (1 - u); for (const [y, d] of [[y0, 0], [y0 + w, 0], [y0 + w, -0.4], [y0, -0.4]]) P.push(u * L, y, z + d); if (k < N) { const b = k * 4; for (let q = 0; q < 4; q++) { const m = b + q, n = b + ((q + 1) % 4); I.push(m, m + 4, n, n, m + 4, n + 4) } } } let q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setIndex(I); q = q.toNonIndexed(); q.computeVertexNormals(); const m = mesh(q, mat(c, { side: 2 }), g); m.material.emissive.set(c); m.material.emissiveIntensity = 0.12 })
    g.position.set(ox, oy, z0); g.rotation.z = a; g.userData.s = 1; G.world.g.add(g)
    this.later(() => G.world.solids.push({ fn: (x, y) => { const dx = x - ox, dy = y - oy, u = (dx * Math.cos(a) + dy * Math.sin(a)) / L, v = -dx * Math.sin(a) + dy * Math.cos(a); return u < 0 || u > 1 || Math.abs(v) > 1.65 ? -99 : z0 + 4 * H * u * (1 - u) } }), 1.5); return g
  }
  mill(at) { const o = this.place(mill(1.1, Math.floor(rnd(6))), at, 1.1, 0.7); this.G.mills.push(o); return o }
  mountain(at) { return this.place(mountain(2.6, 6, candy(Math.floor(rnd(6)))), at, 1, 2) }
  house(at) { return this.place(house(Math.floor(rnd(6))), at, 1.35, 1.5) }
  forest(at) { const g = new THREE.Group(); for (let i = 0; i < 9; i++) { const l = lolly(rnd(0.9, 1.7), Math.floor(rnd(9))), a = i * 2.4, r = Math.sqrt(i) * 1.25; l.position.set(Math.cos(a) * r, Math.sin(a) * r, 0); g.add(l) } return this.place(g, at) }
  flower(at) { const g = new THREE.Group(); for (let i = 0; i < 46; i++) { const l = flower(i), a = i * 2.4, r = Math.sqrt(i) * 0.62; l.scale.setScalar(rnd(1, 1.9)); l.position.set(Math.cos(a) * r, Math.sin(a) * r, 0); g.add(l) } return this.place(g, at) }
  cloud(at) { const o = cloud(1.3); at.z += 2.2; this.later(() => this.G.world.solids.push({ x0: at.x - 2.4, x1: at.x + 2.4, y0: at.y - 1.2, y1: at.y + 1.2, top: at.z + 1.1, oneway: true }), 1.4); return this.place(o, at, 1.3) }
  tramp(at) { const g = new THREE.Group(); mesh(cyl(1.7, 1.8, 0.5, 40), '#9c6bff', g); mesh(cyl(1.45, 1.45, 0.56, 40), M('#ffd23f', 0.6), g); for (let i = 0; i < 6; i++) mesh(cyl(0.12, 0.12, 0.6, 10), '#ff4f93', g, Math.cos(i * 1.047) * 1.72, Math.sin(i * 1.047) * 1.72, 0); this.later(() => this.G.world.solids.push({ fn: (x, y) => (Math.hypot(x - at.x, y - at.y) < 1.7 ? at.z + 0.56 : -99), bounce: 25 }), 1.4); return this.place(g, at) }
  // 先在原地凝聚成形，站稳了再跟着人跑
  cat(at) { const o = this.place(cat(), at, 1.1); this.later(() => this.G.pets.push(o), 2.1); return o }
  balloon() { const { G } = this, g = new THREE.Group(); for (let i = 0; i < 6; i++) { const b = balloon(i); b.position.set(Math.cos(i) * 0.5, Math.sin(i) * 0.5, rnd(-0.4, 0.4)); b.rotation.set(Math.sin(i) * 0.25, Math.cos(i) * 0.25, 0); b.scale.setScalar(0.85); g.add(b) } g.position.set(G.p.x, G.p.y, G.p.z + 0.7); g.userData.s = 1; g.userData.life = 9; G.world.g.add(g); this.later(() => { G.carry = g; G.p.vz = 9; G.p.ground = false; G.boost('float', 0.1, 7.6) }, 1.3); return g }
  rocket() { const { G } = this, o = rocket(); o.position.set(G.p.x, G.p.y, G.p.z); o.userData.s = 0.6; o.userData.life = 4.5; G.world.g.add(o); this.later(() => { snd.whoosh(1.4); G.rideO = o; G.p.vz = 34; G.p.ground = false; G.boost('float', 0.42, 6); G.shake(0.3) }, 1.4); return o }
  car() { const { G } = this, o = car(Math.floor(rnd(6))); o.position.set(G.p.x, G.p.y, G.p.z); o.userData.s = 1; o.userData.life = 14; G.world.g.add(o); this.later(() => { G.drive = o; G.boost('speed', 2.1, 12.5) }, 1.2); return o }
  whale() { this.later(() => this.G.boost('wide', 1.75, 4.2), 0.9); const { G } = this, o = whale(), y = clamp(G.p.y + 3, -G.world.L + 6, -4); o.userData.s = 1.5; o.userData.life = 1e9; G.world.g.add(o); o.position.set(G.p.x, y, G.p.z + 7); let t = -1.6; G.ticks.push((dt) => { t += dt; if (t < 0) return; const u = t / 3.4; if (u > 1) { o.removeFromParent(); return true } const a = Math.PI * (1 - u); o.position.set(15 + Math.cos(a) * 27, y, -4 + Math.sin(a) * 15); o.rotation.set(0, 0, -Math.PI / 2); o.rotateX(Math.PI / 2 - Math.PI * u); if ((o.sp || 0) < Math.floor(u * 1.99) + 1 && (u < 0.05 || u > 0.93)) { o.sp = Math.floor(u * 1.99) + 1; G.fx.burst(o.position.x, y, -2, 50, 10, 0.3); snd.whoosh(0.8) } }); return o }
  big() { this.later(() => { this.G.boost('size', 2.6, 14); snd.power() }, 0.9) } small() { this.later(() => { this.G.boost('size', 0.42, 14); snd.jump() }, 0.9) }
  night() { this.G.world.nightTo = 1; this.G.night(1) } day() { this.G.world.nightTo = 0; this.G.night(0) }
  wind() { const W = this.G.world; W.windTo = 1; snd.whoosh(2); this.later(() => { if (this.G.mode === 'play') W.windTo = this.G.breeze() }, 12) }
  fire() { this.G.boost('wide', 1.7, 6); for (let i = 0; i < 9; i++) this.later(() => this.G.firework(), 0.9 + i * 0.32) }
  shower(f, n, gap = 60) { for (let i = 0; i < n; i++) setTimeout(() => { const G = this.G, o = f(i); o.position.set(G.p.x + rnd(-8, 8), G.p.y + rnd(-5, 8), 17 + rnd(5)); o.rotation.set(rnd(6), rnd(6), rnd(6)); G.world.g.add(o); G.phys.add(o, { bounce: 0.45, w: [rnd(-5, 5), rnd(-5, 5), 0], life: 40 }) }, 1000 + i * gap) }
  tiles() { this.G.boost('wide', 1.35, 5); this.shower((i) => tile(i), 34) } coins() { this.shower(() => tool(1), 40, 45) } food() { this.shower((i) => tool(2), 26) }
  balls() { this.shower((i) => { const o = new THREE.Group(), r = rnd(0.35, 0.75); mesh(ball(1, 24), candy(i), o).scale.setScalar(r); Object.assign(o.userData, { hx: r, hy: r, hz: r, round: r }); return o }, 30) }
  sky(kind) { const n = 420, G = this.G; if (this.fall) this.fall.o.removeFromParent(); const o = new THREE.InstancedMesh(kind === 'snow' ? ball(0.1, 8) : pl(0.05, 0.05, 0.02, 0.8), new THREE.MeshBasicMaterial({ color: kind === 'snow' ? '#ffffff' : '#7fd0ff' }), n); o.frustumCulled = false; G.world.g.add(o); this.fall = { o, kind, t: 0, p: Array.from({ length: n }, () => [rnd(-19, 19), rnd(-13, 19), rnd(0, 18), rnd(6)]) } }
  snow() { this.sky('snow'); snd.good() } rain() { this.sky('rain'); snd.whoosh(2) }
  word(at, text) {
    const px = text.length > 8 ? 13 : 16, { r, w, h } = this.raster(text, px), s = Math.min(0.27, 15 / w), o = new THREE.InstancedMesh(pl(0.94, 0.94, 0.16, 1.7), mat('#ffffff'), r.length), m = new THREE.Matrix4(), c = new THREE.Color(), g = new THREE.Group(); o.castShadow = o.receiveShadow = true; o.frustumCulled = false
    r.forEach(([x, y], i) => { m.makeScale(s, s, s).setPosition(x * s, 0, 0); const q = new THREE.Matrix4().makeRotationX(Math.PI / 2); q.scale(new THREE.Vector3(s, s, s)); q.setPosition(x * s, 0, (y + h / 2) * s); o.setMatrixAt(i, q); o.setColorAt(i, c.set(candy(Math.floor(((x + w / 2) / w) * Math.max(2, text.length))))) }); g.add(o)
    at.x = clamp(at.x, w * s / 2 - 2, 32 - w * s / 2); this.place(g, at); this.later(() => this.G.world.solids.push({ x0: at.x - (w * s) / 2, x1: at.x + (w * s) / 2, y0: at.y - s * 1.7, y1: at.y, top: at.z + h * s * 0.8 }), 1.4)
    this.words = () => 0; const pts = r; g.userData.pts = (i, q) => { const a = pts[Math.floor(rnd(pts.length))]; q[0] = at.x + a[0] * s; q[1] = at.y - rnd(s * 1.7); q[2] = at.z + (a[1] + h / 2) * s; return c.set(candy(Math.floor(((a[0] + w / 2) / w) * Math.max(2, text.length)))) }
    this.final = (o) => { delete this.final; return o.userData.pts || surface(o) }; return g
  }
  update(dt, H) {
    this.m.update(dt, H)
    this.live = this.live.filter((l) => { l.t += dt; if (l.t > 0) { const k = l.t < 0.7 ? back(clamp(l.t / 0.6)) : l.t > l.life ? 1 - (l.t - l.life) * 3 : 1; l.o.scale.setScalar(Math.max(0.001, k * l.s)); if (l.t > l.life + 0.35) { l.o.removeFromParent(); return false } if (l.t > 0.8 && l.life > 1e8) return false } return true })
    const f = this.fall; if (f) { f.t += dt; const p = this.G.p, m = this.mm || (this.mm = new THREE.Matrix4()), end = clamp((22 - f.t) / 3) * clamp(f.t); f.p.forEach((q, i) => { q[2] -= dt * (f.kind === 'snow' ? 2.4 : 22); if (q[2] < 0) q[2] += 18; const w = f.kind === 'snow' ? Math.sin(f.t * 1.4 + q[3]) * 0.6 : 0; m.makeScale(end, end, end).setPosition(p.x + q[0] + w, p.y + q[1], q[2]); f.o.setMatrixAt(i, m) }); f.o.instanceMatrix.needsUpdate = true; if (f.t > 22) { f.o.removeFromParent(); this.fall = null } }
  }
}
