import * as THREE from 'three'
import { $, U, M, mat, mesh, plate, rnd, clamp, damp, lerp, io, out, back, calm, touch } from './kit.js'
import { Stage } from './stage.js'
import { Phys } from './phys.js'
import { Hero, Confetti } from './hero.js'
import { World, EDGE } from './world/build.js'
import { makeStations } from './world/stations.js'
import { Popup } from './world/popup.js'
import { Summon } from './world/summon.js'
import { Morph, surface } from './world/morph.js'
import { candy, pl } from './world/props.js'
import { solo } from './type.js'
import { view, stageTop } from './page.js'
import { TITLE, spans } from './handmade.js'
import * as snd from './sound.js'

const INFO = {
  1: ['风从这里吹起来', '2021 年的 CSS 风景。那时候，风只能在一个框里吹。'],
  2: ['blog.zhang.beer', '写技术，写生活，也写睡不着的夜晚。', 'https://blog.zhang.beer', '打开博客'],
  3: ['markview.art', '一个 Markdown 工具，左边落笔，右边成形。', 'https://markview.art', '打开 markview'],
  4: ['计了么', '微信小程序。牌桌上的账，交给它记。会听也会报，年底还有一份战绩。', 'mahjong'],
  5: ['瞬间听力测试', '微信小程序。数字说完就散了，看你能留住几个。从 7 位，一路到 20 位。', 'hearing'],
  6: ['零碎百宝箱', '微信小程序。记分、金价、油价、汇率、番茄钟、分账、倒数日。日子零碎，它替你收着。', 'toolbox'],
}
const wait = (s) => new Promise((r) => setTimeout(r, s * 1000))
export class Game {
  constructor(data, phys) {
    this.d = data; this.phys = phys; const S = (this.stage = new Stage($('gl'))), sc = S.scene
    this.fx = new Confetti(420); sc.add(this.fx); this.hero = new Hero(); this.hero.o.visible = false; sc.add(this.hero.o)
    // 普通网页阶段：透明画布盖在网页上，只画掉下来的字和影子
    this.flat = new THREE.Group(); sc.add(this.flat); const sh = mesh(new THREE.PlaneGeometry(140, 140), new THREE.ShadowMaterial({ color: '#35245c', opacity: 0.2 }), this.flat, 15, -12, 0); sh.castShadow = false
    this.world = new World(data, sc); this.world.stage = S; this.p = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, ground: true, float: 1, fall: 0 }; this.size = 1.2; this.boosts = {}; this.mills = []; this.pets = []; this.ticks = []; this.tw = []; this.got = new Set(); this.keys = {}; this.said = 0
    this.st = makeStations(this, data); this.summon = new Summon(this); this.tram(); this.marker(); this.mode = 'page'; this.stick = { x: 0, y: 0 }; this.yaw = 0; this.pit = 0.98; this.zoom = 1; this.time = 0
    this.morph = new Morph(innerWidth < 700 ? 14000 : 26000, 0.2); this.world.g.add(this.morph); this.seed()
    this.fallen = []; this.hud(); this.input()
    // 发送键先是坏的，点亮六个作品以后才修好
    const b = this.world.B.send; b.m.visible = false; this.send = b; b.s.top = -9; this.world.text.chars.filter((c) => c.o === b).forEach((c) => { c.gone = true; this.world.text.put(c, -50, 0.01) })
    this.V = new THREE.Vector3(); S.r.compile(sc, S.cam)
  }
  // 预先算好：满页的颜色点飞去拼成立体作品
  seed() {
    const W = this.world, ps = this.st.flatMap((s) => s.pieces), keep = ps.map((o) => o.scale.x); ps.forEach((o) => o.scale.setScalar(o.userData.s)); W.h1.forEach((o) => W.lay(o, 1)); W.g.updateMatrixWorld(true)
    const g = new THREE.Group(), to = this.st.map((s) => surface(s.g)), n = to.length, ch = this.d.chars; this.morph.fill((i, q) => { if (i % 3) { const c = ch[i % ch.length]; q[0] = (c.x + rnd(c.adv)) / U; q[1] = -(c.y - rnd(c.fs)) / U; q[2] = c.z + 0.1; return c.color } q[0] = rnd(-2, 32); q[1] = -rnd(W.L); const b = W.bandAt(q[1]); q[2] = b.z; return b.color }, (i, q) => to[[0, 0, 1, 2, 3, 4, 5][i % 7] % n](i, q))
    ps.forEach((o, i) => o.scale.setScalar(keep[i])); W.h1.forEach((o) => W.lay(o, 0))
  }
  tween(d, f) { return new Promise((r) => this.tw.push({ t: 0, d, f, r })) }
  shake(k) { this.stage.rig.shake = Math.max(this.stage.rig.shake, k) }
  wind() { return this.world.windTo || 0 }
  // 风景里的开关开着，风就一直有
  breeze() { return this.st[0].fast ? 1 : 0 }

  // ---------- 普通网页阶段 ----------
  // 网页上一块东西此刻在哪，换成立体世界的单位。手机排版和立体世界（照桌面排版长的）对不上，所以这一段一律量真实网页
  onPage(id) { const b = $(id).getBoundingClientRect(), k = 1 / (view.s * U); return { x: (b.left + b.width / 2 - view.ox) * k, y: -(b.top + b.height / 2 + scrollY) * k, w: b.width * k, h: b.height * k } }
  statics2() {
    const a = this.onPage('ask'), s = (this.btn = this.onPage('send')), k = 1 / (view.s * U), hero = $('hero').getBoundingClientRect(), r = { x0: -20, x1: 50 }
    // 地面：首屏的底边，或者屏幕的底边，哪个高用哪个；窄屏两边再加墙，免得滚出画面
    const fl = Math.min(a.y - a.h / 2 - 0.6, -Math.min(hero.bottom + scrollY, stageTop() + innerHeight) * k), L = -view.ox * k, R = (view.vw - view.ox) * k, wall = view.w === 1200 ? [] : [[L - 2, L], [R, R + 2]].map(([x0, x1]) => ({ x0, x1, y0: -60, y1: 10, z0: 0, z1: 1.4 }))
    this.phys.gravity(0, -34, 0); this.phys.statics([{ x0: a.x - a.w / 2, x1: a.x + a.w / 2, y0: a.y - a.h / 2, y1: a.y + a.h / 2, z0: 0, z1: 1.3, key: 'ask' }, { x0: s.x - s.w / 2, x1: s.x + s.w / 2, y0: s.y - s.h / 2, y1: s.y + s.h / 2 + 0.28, z0: 0, z1: 1.3, key: 'send' }, { ...r, y0: fl - 1.7, y1: fl, z0: 0, z1: 1.4 }, { ...r, y0: -40, y1: 10, z0: -2, z1: 0 }, { ...r, y0: -40, y1: 10, z0: 1.4, z1: 3.4 }, ...wall])
  }
  drop(i) {
    if (this.mode !== 'page' || this.fallen.some((f) => f.i === i)) return
    snd.start(); if (!this.fallen.length) { this.statics2(); const top = stageTop(); if (top > scrollY + 4) scrollTo({ top, behavior: calm ? 'auto' : 'smooth' }) }
    const el = spans[i], b = el.getBoundingClientRect(), h = this.d.heads.filter((q) => q.h1)[i], o = solo('d', TITLE[i], parseFloat(getComputedStyle(el).fontSize), 0.75, mat(getComputedStyle(el).getPropertyValue('--c'))), u = o.userData, px = (b.left + b.width / 2 - view.ox) / view.s, py = (b.top + b.height / 2 + scrollY) / view.s
    const wide = view.w === 1200, x = wide ? h.x / U + u.cx : px / U, y = wide ? -h.y / U + u.cy : -py / U; o.position.set(x, y, 0.62); el.classList.add('gone'); this.flat.add(o); snd.wood()
    // 第一个掉的字正好砸中发送键
    const s = this.btn, hit = !this.broken, dy = y - u.hy - (s.y + s.h / 2 + 0.3), v0 = 9, T = (v0 + Math.sqrt(v0 * v0 + 2 * 34 * Math.max(0.1, dy))) / 34, vx = hit ? (s.x - x) / T : rnd(-4, 4)
    const body = this.phys.add(o, { v: [vx, hit ? v0 : rnd(3, 8), 0], w: [rnd(-1, 1), rnd(-1, 1), hit ? -Math.sign(vx || 1) * 2 : rnd(-5, 5)], bounce: 0.3, density: 2 }); this.fallen.push({ i, o, body }); this.lastDrop = this.time
  }
  smash() {
    this.broken = true; const s = this.btn, z = 0.5; $('send').classList.add('gone'); this.phys.drop('send'); this.phys.drop('ask'); snd.crash(); this.shake(0.12); this.fx.up.set(0, 1, 0); this.fx.burst(s.x, s.y, 0.8, 30, 7, 0.16); this.bits = []
    const nx = 6, ny = 3, w = s.w / nx, h = s.h / ny; for (let i = 0; i < nx * ny; i++) { const o = new THREE.Group(), a = i % nx, b = Math.floor(i / nx), r = Math.min(w, h) * 0.42, R = [a === 0 && b === 0, a === nx - 1 && b === 0, a === nx - 1 && b === ny - 1, a === 0 && b === ny - 1].map((q) => (q ? r : 0.02)); mesh(plate(w * 0.98, h * 0.98, R, true), M('#ff6fa5'), o, 0, 0, -0.25).scale.z = 0.5; Object.assign(o.userData, { hx: w * 0.49, hy: h * 0.49, hz: 0.25 }); o.position.set(s.x + (a - (nx - 1) / 2) * w, s.y - (b - (ny - 1) / 2) * h, z); this.flat.add(o); this.bits.push(this.phys.add(o, { v: [(a - 2.5) * rnd(1, 2.4), rnd(2, 11), 0], w: [rnd(-6, 6), rnd(-6, 6), rnd(-9, 9)], bounce: 0.35 })) }
    ;[...'发送'].forEach((c, i) => { const o = solo('700', c, 19, 0.2, M('#ffffff')); o.position.set(s.x + (i - 0.5) * 0.5, s.y, 0.95); this.flat.add(o); this.bits.push(this.phys.add(o, { v: [rnd(-4, 4), rnd(6, 11), 0], w: [0, 0, rnd(-9, 9)] })) })
  }
  // 光标醒了，拼成像素小人，从输入框里站起来
  async wake() {
    if (this.mode !== 'page') return
    this.mode = 'wake'; $('q').blur(); document.body.style.touchAction = 'none'; addEventListener('wheel', (this.nw = (e) => e.preventDefault()), { passive: false }); const top = stageTop(); if (Math.abs(scrollY - top) > 2) scrollTo({ top, behavior: calm ? 'auto' : 'smooth' })
    const q = $('q'), H = this.hero, a = this.world.B.ask, own = q.value.trim(), ink = getComputedStyle(q); this.wish = own; q.placeholder = own ? '' : ''; q.readOnly = true; q.style.caretColor = 'transparent'
    const cv = document.createElement('canvas').getContext('2d'), wide = view.w === 1200; cv.font = `400 ${ink.fontSize} P, sans-serif`
    // 手机排版里输入框的位置和立体世界不一样，前半段演出按真实网页的位置来
    const box = $('ask').getBoundingClientRect(), L = (box.left - view.ox) / view.s + parseFloat(ink.paddingLeft), feet = -((box.bottom + scrollY) / view.s - 13) / U; this.H0 = { L, feet }
    // 立体光标先在输入框正中间闪，站起来的时候脚再落到框底。它离镜头近一点，画面上会往外偏一丝，这里一起算掉
    const S = this.stage, px = 1 / (view.s * U), mid = -(box.top + box.height / 2 + scrollY) * px, eye = -(top + S.ch / 2) * px, rest = mid - ((mid - eye) * 0.7) / S.distFor(S.ch * px, 0) - (H.barH * 0.62) / 2
    const at = (t) => (L + cv.measureText(t).width + 4) / U, sz = wide ? 1.12 : 1.3, off = sz * 0.8 + 0.14, max = (box.right - view.ox) / view.s / U - off, next = (t) => Math.min(max, at(t) + off); const p = (this.hp = { x: at(own), y: rest, z: 0.7, yaw: 0, speed: 0, ground: true, vy: 0, busy: true })
    H.o.visible = true; H.size = 0.62; H.form = 0; H.k3 = 0; await wait(1.3)
    snd.pop(3); H.squash(6); const x0 = p.x, x1 = next(own); for (let i = 0; i < 8; i++) setTimeout(() => snd.tick(i), i * 70); this.tween(0.95, (k) => { H.form = k; H.size = lerp(0.62, sz, io(clamp(k * 1.6))); p.x = lerp(x0, x1, io(clamp(k * 1.3))); p.y = lerp(rest, feet, io(clamp(k * 1.3))) }); await wait(1.15)
    H.gaze = [1, 0]; await wait(0.65); H.gaze = [-0.8, 0.3]; await wait(0.4); H.gaze = [1, -0.1]; H.wide = true; await wait(0.55); H.wide = false; H.gaze = [0, 0]; await this.hop(0.5, 0.45)
    // 把地上的零件都收起来
    const all = [...this.fallen.map((f) => f.body), ...(this.bits || [])]; all.forEach((b, i) => { const o = b.o, s = o.position.clone(), r = o.scale.x; this.phys.remove(b, false); setTimeout(() => this.tween(0.5, (k) => { const e = k * k; o.position.set(lerp(s.x, p.x, e), lerp(s.y, p.y + 0.6, e) + Math.sin(k * 3.14) * 1.6, lerp(s.z, 0.9, e)); o.rotation.z += 0.2; o.scale.setScalar(r * (1 - e * 0.97)) }).then(() => { o.removeFromParent(); snd.pop(i % 14); H.squash(1.2) }), i * 26) }); await wait(all.length * 0.026 + 0.75)
    // 没说话的话，它自己敲一句
    if (!own) { p.yaw = 0.5; const T = '把这个网页变成一个世界'; for (let i = 1; i <= T.length; i++) { q.value = T.slice(0, i); const x0 = p.x, x1 = next(q.value); p.speed = 4; this.tween(0.09, (k) => (p.x = lerp(x0, x1, k))); snd.key(); await wait(rnd(0.09, 0.17)) } p.speed = 0 }
    p.yaw = 0; H.gaze = null; await wait(0.35); this.build(); await this.hop(1.5, 0.62); snd.thud(1.2); H.squash(-9); this.enter()
  }
  hop(h, d) { const p = this.hp, y = p.y; p.ground = false; snd.jump(); return this.tween(d, (k) => { p.y = y + 4 * h * k * (1 - k); p.vy = 6 - 12 * k }).then(() => { p.y = y; p.ground = true; p.vy = 0; this.hero.squash(-5); snd.key(1.4) }) }
  build() { const W = this.world; W.g.visible = true; W.update(0.001, this.stage.cam, this.V.set(0, 0, 99)); this.stage.r.compile(this.stage.scene, this.stage.cam); W.g.visible = false }
  // 一个圆从光标脚下撑开，圆里面就是新的世界
  async enter() {
    const W = this.world, S = this.stage, H = this.hero, p = this.p, c = $('gl'), ring = $('ring'), wide = view.w === 1200, ask = W.B.ask; this.mode = 'enter'; snd.power(); snd.whoosh(1.3); this.flat.visible = false; W.g.visible = true; this.fx.up.set(0, 0, 1); this.phys.gravity(0, 0, -34)
    const s0 = S.toScreen(this.hp.x, this.hp.y + 0.5, 0.7), R = Math.hypot(Math.max(s0.x, S.cw - s0.x), Math.max(s0.y, S.ch - s0.y)) + 40; S.r.setClearColor(0xffb9d4, 1)
    // 手机上输入框的位置和立体世界里的不一样：小人挪过去，镜头跟着挪同样多，画面上它就一步没动
    if (!wide) { const a = this.onPage('ask'), g = S.rig, x = clamp(ask.x + this.hp.x - a.x, 8, 22), y = ask.y - ask.h / 2 + this.hp.y - (a.y - a.h / 2); this.cam0 = { x: g.x + x - this.hp.x, y: g.y + y - this.hp.y, dist: g.dist }; this.hp.x = x; this.hp.y = y }
    W.ripple(this.hp.x, this.hp.y, 0.5); await this.tween(calm ? 0.4 : 1.15, (k) => { const e = k * k * (3 - 2 * k), r = R * e; c.style.clipPath = `circle(${r}px at ${s0.x}px ${s0.y}px)`; ring.style.opacity = k < 0.98 ? 1 : 0; ring.style.transform = `translate(${s0.x - 1}px,${s0.y - 1}px) scale(1)`; ring.style.width = ring.style.height = r * 2 + 'px'; ring.style.margin = `${-r}px` })
    c.style.clipPath = ''; ring.style.opacity = 0; document.body.classList.add('world'); document.body.style.height = ''; scrollTo(0, 0); removeEventListener('wheel', this.nw); this.oy = 0
    // 页面躺下去，作品从地里长出来
    const g = S.rig, hx = this.hp.x, hy = this.hp.y; g.x = 15; this.mode = 'rise'; W.sprout(hx, hy); this.st.forEach((s) => (s.on = true)); this.st.forEach((s) => (s.k = -1.5)); this.morph.play(2.6, 3.4); snd.good(); snd.music(0.5); this.phys.statics([])
    const a = { x: g.x, y: g.y, z: 0, d: g.dist, p: 0 }, dW = S.distFor(17, 13), land = { x: hx, y: ask.y - ask.h / 2 - 1.7 }; W.h1.forEach((o, i) => setTimeout(() => { snd.wood(0.8); snd.tick(i * 2); this.tween(0.7, (k) => W.lay(o, back(k))) }, 900 + i * 110)); W.h2.forEach((o, i) => setTimeout(() => this.tween(0.6, (k) => W.lay(o, back(k))), 1600 + i * 40))
    const T = calm ? 1 : 5.4; this.tween(1.5, (k) => { H.k3 = io(k); const e = io(k); p.x = hx; p.y = lerp(hy, land.y, e); p.z = lerp(0.85, 0.1, k) + Math.sin(k * Math.PI) * 3.2; this.hero.size = lerp(this.hero.size, 1.2, k) }).then(() => { p.z = W.bandAt(p.y).z; H.squash(-6); snd.thud(0.8) })
    await this.tween(T, (k) => { const u = clamp(k / 0.42), v = clamp((k - 0.34) / 0.66), e = io(u), f = io(v); g.pitch = lerp(lerp(0, 1.3, e), 0.98, f); S.turn(e); g.yaw = Math.sin(k * Math.PI) * 0.34; g.x = lerp(lerp(a.x, 15, e), clamp(p.x, 9, 21), f); g.y = lerp(lerp(a.y, -26, e), p.y + 1.6, f); g.z = lerp(lerp(0, 3, e), 1.4, f); g.dist = lerp(lerp(a.d, S.distFor(34, 32), e), dW, f) })
    this.play()
  }
  play() {
    this.stage.turn(1)
    const p = this.p; this.mode = 'play'; this.t0 = this.time; document.body.classList.toggle('touch', touch); this.world.h1.concat(this.world.h2).forEach((o) => { this.world.lay(o, 1); const u = o.userData; u.home = [o.position.clone(), o.quaternion.clone()]; this.phys.add(o, { bounce: 0.1, density: u.fs > 100 ? 0.5 : 0.35 }) }); this.statics3(); $('hud').hidden = false; requestAnimationFrame(() => $('hud').classList.add('on')); this.safe = { x: p.x, y: p.y, z: p.z }
    this.tip(touch ? '左手走，右手跳。跟着箭头去找作品' : '<kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> 走　<kbd>空格</kbd> 跳　跟着箭头去找作品', 7)
    if (this.wish) setTimeout(() => this.speak(this.wish), 1400); else setTimeout(() => { if (!this.said) this.tip('下面那个框，写什么就来什么', 6) }, 9000)
  }
  statics3() { const W = this.world, L = W.L; this.phys.statics([{ x0: -EDGE, x1: W.W + EDGE + 1.9, y0: -L, y1: 0, z0: -3, z1: 0.06 }, ...W.solids.filter((s) => s.x0 !== undefined && s.x1 > s.x0 && s.top > 0).map((s) => ({ ...s, z0: -1, z1: s.top }))]) }

  // ---------- 立体世界 ----------
  tram() {
    // 滚动条：站上去，它带你滚到另一头
    const W = this.world, x = W.W + EDGE + 1, L = W.L - 3; mesh(pl(1.9, L, 0.95, 0.5), '#ffffff', W.g, x, -W.L / 2, -0.52); const t = (this.tr = { x, y: -6, h: 7, v: 0, dir: -1, m: mesh(pl(1.5, 7, 0.75, 0.45), M('#ff4f93', 0.7), W.g, x, -6, -0.02), S: { x0: x - 0.75, x1: x + 0.75, y0: 0, y1: 0, top: 0.43 } }); W.solids.push({ x0: x - 0.95, x1: x + 0.95, y0: -W.L / 2 - L / 2, y1: -W.L / 2 + L / 2, top: -0.02 }, t.S); for (let i = 0; i < 3; i++) mesh(pl(0.7, 0.16, 0.08, 0.5), '#ffffff', t.m, 0, (i - 1) * 0.42, 0).castShadow = false
  }
  ride(dt) {
    const t = this.tr, p = this.p, W = this.world, on = p.ground && Math.abs(p.x - t.x) < 0.95 && Math.abs(p.y - t.y) < t.h / 2 + 0.2 && p.z > 0.3 && p.z < 1; const top = -5.5, bot = -W.L + 5.5
    if (on && !t.on) { t.w = 0.35; t.dir = t.y > (top + bot) / 2 ? -1 : 1 } t.on = on; let g
    if (on) { if ((t.w -= dt) < 0) g = t.dir < 0 ? bot : top } else if (Math.abs(p.x - t.x) < 4 || Math.abs(t.v) > 0.3) g = clamp(p.y, bot, top)
    const want = g === undefined ? 0 : clamp((g - t.y) * 2.4, -30, 30); t.v += clamp(want - t.v, -34 * dt, 34 * dt); const dy = t.v * dt; t.y += dy; if (on) { p.y += dy; if (Math.abs(t.v) > 5) p.busy = true } t.m.position.y = t.y; t.S.y0 = t.y - t.h / 2; t.S.y1 = t.y + t.h / 2; snd.mood.lift = on && Math.abs(t.v) > 4 ? 1 : 0
  }
  marker() { const g = (this.mk = new THREE.Group()), s = new THREE.Shape(); [[0, 0], [0.62, 0.72], [0.26, 0.72], [0.26, 1.5], [-0.26, 1.5], [-0.26, 0.72], [-0.62, 0.72]].forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); const e = new THREE.ExtrudeGeometry(s, { depth: 0.3, bevelEnabled: true, bevelSize: 0.07, bevelThickness: 0.07, bevelSegments: 2 }).translate(0, 0, -0.15).rotateX(Math.PI / 2); mesh(e, M('#ff4f93', 1), g); g.visible = false; this.world.g.add(g) }
  // 三个小程序按 4、5、6 一个个带路；人走到哪台手机跟前，就先说哪台
  target() { if (this.got.size >= 6) return this.fin ? null : { x: this.send.x, y: this.send.y, z: this.send.z + this.send.top + 1.2, hint: '按一下发送' }; let b = null, d = 1e9; const mini = this.st.find((s) => s.id > 3 && !s.done); for (const s of this.st) { if (s.done || (s.id > 3 && s !== mini && Math.hypot(s.aim.x - this.p.x, s.aim.y - this.p.y) > 5)) continue; const q = Math.hypot(s.aim.x - this.p.x, (s.aim.y - this.p.y) * 0.8) + s.id * 1.5; if (q < d) { d = q; b = s } } return b && { ...b.aim, hint: b.hint, st: b } }
  floor(x, y, z) {
    const W = this.world; let h = W.inside(x, y) ? W.bandAt(y).z : -99; this.on = null
    for (const s of W.solids) { let t; if (s.fn) t = s.fn(x, y); else if (x > s.x0 - 0.12 && x < s.x1 + 0.12 && y > s.y0 - 0.12 && y < s.y1 + 0.12) t = s.top; else continue; if (t > h && t <= z + 0.46) { h = t; this.on = s } }
    return h
  }
  boost(k, v, t) { this.boosts[k] = { v, t: this.time + t } }
  get(k, d) { const b = this.boosts[k]; return b && b.t > this.time ? b.v : d }
  facing() { const y = this.yw ?? 0; return { x: Math.sin(y), y: -Math.cos(y) } }
  move(dt) {
    const p = this.p, K = this.keys, W = this.world; let ix = (K.r ? 1 : 0) - (K.l ? 1 : 0) + this.stick.x, iy = (K.u ? 1 : 0) - (K.d ? 1 : 0) + this.stick.y, n = Math.hypot(ix, iy); if (n > 1) { ix /= n; iy /= n; n = 1 } if (this.stun > 0 || this.back) { ix = iy = 0; n = 0 }
    if (this.bot) { [ix, iy] = this.bot; n = Math.hypot(ix, iy) }
    const c = Math.cos(this.yaw), s = Math.sin(this.yaw), dx = ix * c - iy * s, dy = ix * s + iy * c, sz = this.size, sp = 9.4 * this.get('speed', 1) * Math.sqrt(sz), k = p.ground ? 15 : 6.5
    p.vx = damp(p.vx, dx * sp, k, dt); p.vy = damp(p.vy, dy * sp, k, dt); p.landed = false; p.busy = false
    const st = Math.max(1, Math.ceil(dt / (1 / 90))), h = dt / st
    for (let q = 0; q < st; q++) {
      p.x += p.vx * h; p.y += p.vy * h; const r = 0.42 * sz
      for (const S of W.solids) { if (S.fn || S.oneway || S.top <= p.z + 0.46) continue; const l = p.x - (S.x0 - r), R = S.x1 + r - p.x, b = p.y - (S.y0 - r), t = S.y1 + r - p.y; if (l > 0 && R > 0 && b > 0 && t > 0) { const m = Math.min(l, R, b, t); if (m === l) { p.x -= l; p.vx = Math.min(0, p.vx) } else if (m === R) { p.x += R; p.vx = Math.max(0, p.vx) } else if (m === b) { p.y -= b; p.vy = Math.min(0, p.vy) } else { p.y += t; p.vy = Math.max(0, p.vy) } } }
      for (const o of W.rounds) { if (p.z > o.top) continue; const ax = p.x - o.x, ay = p.y - o.y, d = Math.hypot(ax, ay), m = o.r + r; if (d < m && d > 0) { p.x = o.x + (ax / d) * m; p.y = o.y + (ay / d) * m } }
      const g = 34 * Math.min(p.float, this.get('float', 1)) * (p.vz < 0 && p.float === 1 ? 1.25 : 1); this.coy = p.ground ? 0.1 : (this.coy || 0) - h; this.buf = (this.buf || 0) - h
      if (this.buf > 0 && this.coy > 0 && !(this.stun > 0)) { p.vz = 13.6 * Math.sqrt(sz); p.ground = false; this.coy = this.buf = 0; snd.jump(); this.hero.squash(5) }
      if (!p.ground && p.vz > 5 && !this.keys.j && !this.jh) p.vz -= 26 * h
      p.vz -= g * h; const v0 = p.vz; p.z += p.vz * h; const f = this.floor(p.x, p.y, p.z)
      if (p.vz <= 0 && (p.z <= f || (p.ground && p.z - f < 0.4))) { if (!p.ground) { p.landed = true; p.fall = -v0; this.hero.squash(-clamp(-v0 * 0.45, 0, 9)); snd.key(1.3); this.fx.burst(p.x, p.y, f + 0.05, 7, 2.2, 0.09, 0.45); if (this.on?.bounce) { p.vz = this.on.bounce; p.z = f + 0.05; snd.jump(); snd.pop(7); this.hero.squash(8); continue } } p.z = f; p.vz = 0; p.ground = true } else p.ground = false
    }
    if (p.ground && this.on !== this.tr.S && W.inside(p.x, p.y) && p.x > -EDGE + 0.8 && p.x < W.W + EDGE - 0.8 && !this.on?.fn) this.safe = { x: p.x, y: p.y, z: p.z }
    if (p.z < -3.2 && !this.back) this.splash()
    if (n > 0.08) this.yw = Math.atan2(dx, -dy)
    this.sp = Math.hypot(p.vx, p.vy) * (n > 0.05 ? 1 : 0.4)
  }
  splash() { const p = this.p, a = { ...p }, s = this.safe; this.back = 1; snd.whoosh(0.5); this.fx.burst(p.x, p.y, -2.4, 36, 7, 0.22); this.tip('<kbd>Ctrl</kbd><kbd>Z</kbd> 已为您撤销', 2.2); setTimeout(() => { snd.rewind(); this.tween(0.65, (k) => { const e = io(k); p.x = lerp(a.x, s.x, e); p.y = lerp(a.y, s.y, e); p.z = lerp(-3, s.z, e) + Math.sin(k * 3.14) * 5; p.vx = p.vy = p.vz = 0 }).then(() => { this.back = 0; p.ground = true; this.hero.squash(-5) }) }, 380) }
  flatten() { this.stun = 1.25; this.flatT = 1.25; snd.err(); this.tip('被拍扁了', 1.4) }
  closed(w, how) { this.pop = null; if (w.kind === 0 && how === 'x') setTimeout(() => { if (!this.pop && this.mode === 'play') this.pop = new Popup(this, 1) }, 2200); else { this.tip(how === 'ok' ? '好的，已为您关掉' : '它走了', 2); snd.good() } }
  complete(id) {
    this.got.add(id); this.hero.joy = 1.5; const s = this.st[id - 1], [t, d, l, b] = INFO[id], a = s.aim; snd.good(); this.fx.burst(a.x, a.y, a.z, 70, 9, 0.22); this.world.ripple(a.x, a.y, 0.8); document.querySelectorAll('#got i').forEach((e, i) => e.classList.toggle('on', this.got.has(i + 1))); $('gn').textContent = this.got.size
    this.beam(a.x, a.y, id); const c = $('card'); c.innerHTML = `<button class="no" type="button" aria-label="关掉">×</button><h3>${t}</h3><p>${d}</p>` + (b ? `<a href="${l}" target="_blank" rel="noopener">${b}</a>` : l ? `<img src="./qr/${l}.png" alt="${t}的小程序码"><p style="text-align:center">微信扫一扫</p>` : ''); c.classList.add('on'); c.querySelector('.no').onclick = () => c.classList.remove('on'); clearTimeout(this.ct); this.ct = setTimeout(() => c.classList.remove('on'), 11000)
    if (this.got.size === 2) setTimeout(() => { if (!this.pop && this.mode === 'play') this.pop = new Popup(this, 0) }, 5000)
    if (this.got.size === 6) setTimeout(() => this.mend(), 2600)
  }
  beam(x, y, i) { const g = new THREE.CylinderGeometry(0.9, 1.2, 40, 24, 1, true).rotateX(Math.PI / 2).translate(0, 0, 20), n = g.attributes.position, a = new Float32Array(n.count * 3); for (let k = 0; k < n.count; k++) { const v = Math.max(0, 1 - n.getZ(k) / 40); a.fill(v * 0.75, k * 3, k * 3 + 3) } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: candy(i - 1), vertexColors: true, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: 2, fog: false })); m.position.set(x, y, 0.3); this.world.g.add(m); let t = 0; this.ticks.push((dt) => { t += dt; m.material.opacity = Math.min(1, t * 3) * (0.16 + this.world.night * 0.4) + Math.max(0, 0.8 - t); m.rotation.z += dt * 0.4 }) }
  // 六个都亮了：发送键修好
  mend() { const b = this.send, W = this.world; b.m.visible = true; b.s.top = b.z + b.top; snd.power(); this.tween(0.9, (k) => (b.m.scale.z = Math.max(0.02, back(k) * b.top))).then(() => W.text.chars.filter((c) => c.o === b).forEach((c) => { c.gone = false; W.text.put(c, b.z + b.top + 0.01, 0.06, c.x / U, -c.y / U, 1, 0.62) })); this.fx.burst(b.x, b.y, b.z + 1, 60, 8, 0.2); this.tip('发送键修好了。回开头按一下，滚动条可以带你过去', 8) }
  firework(x = this.p.x + rnd(-13, 13), y = this.p.y + rnd(4, 18), z = rnd(9, 17)) { this.fx.burst(x, y, z, 46, 9, 0.32, 1.5); snd.thud(0.35); snd.tick(Math.floor(rnd(14))) }
  async finale() {
    if (this.fin) return
    this.fin = true; this.hero.joy = 3.5; const W = this.world, S = this.stage, g = S.rig, p = this.p; this.mode = 'end'; this.pop?.dead || (this.pop && this.pop.close()); this.pop = null; snd.power(); snd.good(); W.nightTo = 1; this.night(1); W.windTo = 0.6; W.ripple(p.x, p.y, 1.3); this.send.m.scale.z = this.send.top * 0.5; $('hud').classList.remove('on'); this.tip(''); this.valley(0)
    const a = { ...g }, D = S.distFor(20, 17); for (let i = 0; i < 26; i++) setTimeout(() => this.firework(15 + rnd(-17, 17), p.y + rnd(3, 22), rnd(8, 18)), 500 + i * 330); W.h1.forEach((o, i) => { const b = this.phys.bits.find((q) => q.o === o); if (b) this.phys.remove(b, false); const s = o.position.clone(), r = o.quaternion.clone(); setTimeout(() => this.tween(0.9, (k) => { o.position.copy(s).lerp(o.userData.home[0], io(k)); o.position.z += Math.sin(k * 3.14) * 4; o.quaternion.copy(r).slerp(o.userData.home[1], io(k)) }).then(() => { snd.wood(); this.fx.burst(o.position.x, o.position.y, 1, 12, 5, 0.18) }), 300 + i * 150) })
    this.summon.whale(); this.tween(3.4, (k) => { const e = io(k); g.pitch = lerp(a.pitch, 1.36, e); g.yaw = lerp(a.yaw, 0, e); g.x = lerp(a.x, 15, e); g.y = lerp(a.y, -7, e); g.z = lerp(a.z, 3.4, e); g.dist = lerp(a.dist, D, e) }).then(() => { let t = 0; this.ticks.push((dt) => { if (this.mode !== 'end') return true; t += dt; g.yaw = Math.sin(t * 0.22) * 0.3 }) })
    await wait(8.5); const m = Math.floor((this.time - this.t0) / 60), s = Math.floor((this.time - this.t0) % 60); $('es').textContent = `逛了 ${m} 分 ${s} 秒，说了 ${this.summon.n} 句话。`; const z0 = g.z; this.tween(1.2, (k) => (g.z = lerp(z0, -2.2, io(k)))); $('end').hidden = false; $('hud').classList.add('on', 'fin'); requestAnimationFrame(() => $('end').classList.add('on'))
  }
  // 收尾时把挡在镜头前面的风车和云先收起来
  valley(k) { const s = this.st[0]; s.pieces.forEach((o) => { const a = o.scale.x, b = k ? o.userData.s : 0.001; this.tween(0.7, (t) => o.scale.setScalar(lerp(a, b, io(t)))) }) }
  night(n) { snd.mood.night = n; this.nightT = n }
  speak(t) { if (this.mode !== 'play') return; this.said++; this.hero.joy = 0.8; this.summon.say(t) }

  // ---------- 界面和输入 ----------
  hud() {
    const h = $('hud'); h.innerHTML = `<div id="got" class="pill">${[0, 1, 2, 3, 4, 5].map((i) => `<i style="--c:${candy(i)}"></i>`).join('')}<span><b id="gn">0</b>/6</span></div><div id="tools"><button id="snd" class="pill" type="button">声音开</button><button id="home" class="pill" type="button">回到网页</button></div><div id="card"></div><div id="tip" role="status"></div><div id="way"><svg viewBox="0 0 54 54"><circle cx="27" cy="27" r="25" fill="#fff"/><path d="M27 10l13 15h-8v18H22V25h-8z" fill="#ff4f93"/></svg></div><div id="stick"><i></i></div><button id="hop" type="button">跳</button><div id="wish"><div id="chips">${['彩虹桥', '下雪', '来只猫', '变大', '麻将雨', '天黑了', '鲸鱼'].map((c) => `<button type="button">${c}</button>`).join('')}</div><form class="pill"><input id="say2" maxlength="30" autocomplete="off" aria-label="说一句话" placeholder="${touch ? '写点什么，它就会出现' : '按回车，写点什么，它就会出现'}"><button type="submit">发送</button></form></div><div id="end" hidden><div><h2>造点有意思的东西</h2><p>以前一行一行地敲，现在一句一句地说。<br>风还是那阵风，岛是新的。</p><p id="es"></p><div class="row"><button id="more" type="button">接着玩</button><button id="bye" class="alt" type="button">回到网页</button></div></div></div>`
    const bye = () => location.reload(); $('home').onclick = bye; $('bye').onclick = bye; let on = true; $('snd').onclick = () => { on = !on; snd.mute(!on); $('snd').textContent = on ? '声音开' : '声音关'; $('snd').blur() }
    $('more').onclick = () => { $('end').classList.remove('on'); setTimeout(() => ($('end').hidden = true), 600); $('hud').classList.remove('fin'); this.mode = 'play'; this.world.windTo = this.breeze(); this.valley(1) }
    for (const b of h.querySelectorAll('#chips button')) b.onclick = () => { snd.start(); this.speak(b.textContent); b.blur() }
    const f = h.querySelector('form'), q = f.querySelector('input'); f.onsubmit = (e) => { e.preventDefault(); if (q.value.trim()) this.speak(q.value); q.value = ''; q.blur() }; q.onfocus = () => (this.keys = {}); q.onblur = () => scrollTo(0, 0); this.q2 = q
  }
  tip(t, s = 3.2) { const e = $('tip'); e.innerHTML = t; e.classList.toggle('on', !!t); this.tipT = t ? s : 0 }
  input() {
    const map = { KeyW: 'u', ArrowUp: 'u', KeyS: 'd', ArrowDown: 'd', KeyA: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r', Space: 'j' }
    addEventListener('keydown', (e) => { if (this.mode !== 'play') return; if (e.target === this.q2) { if (e.key === 'Escape') this.q2.blur(); return } if (e.key === 'Enter' && e.target === document.body) { e.preventDefault(); this.q2.focus(); return } const k = map[e.code]; if (!k || e.ctrlKey || e.metaKey) return; e.preventDefault(); if (k === 'j' && !e.repeat) this.buf = 0.13; this.keys[k] = true })
    addEventListener('keyup', (e) => { const k = map[e.code]; if (k) this.keys[k] = false }); addEventListener('blur', () => (this.keys = {}))
    const c = $('gl'), pt = new Map(); c.addEventListener('pointerdown', (e) => { this.q2.blur(); if (this.mode === 'play') { const ray = this.stage.ray(e.clientX, e.clientY); if ((this.pop && !this.pop.dead && this.pop.tap(ray)) || this.st[4].tap(ray)) return } c.setPointerCapture(e.pointerId); pt.set(e.pointerId, e) }); c.addEventListener('pointermove', (e) => { const o = pt.get(e.pointerId); this.mouse = e; if (!o) return; this.yaw = clamp(this.yaw - (e.clientX - o.clientX) * 0.006, -1.5, 1.5); this.pit = clamp(this.pit - (e.clientY - o.clientY) * 0.004, 0.45, 1.36); pt.set(e.pointerId, e) }); for (const n of ['pointerup', 'pointercancel']) c.addEventListener(n, (e) => pt.delete(e.pointerId)); c.addEventListener('wheel', (e) => { e.preventDefault(); this.zoom = clamp(this.zoom * Math.exp(e.deltaY * 0.0011), 0.55, 2.4) }, { passive: false })
    const s = $('stick'), k = s.firstElementChild; const mv = (e) => { const b = s.getBoundingClientRect(), x = (e.clientX - b.left - b.width / 2) / 46, y = (e.clientY - b.top - b.height / 2) / 46, n = Math.max(1, Math.hypot(x, y)); this.stick = { x: x / n, y: -y / n }; k.style.transform = `translate(${(x / n) * 40}px,${(y / n) * 40}px)` }, end = () => { this.stick = { x: 0, y: 0 }; k.style.transform = '' }; s.addEventListener('pointerdown', (e) => { s.setPointerCapture(e.pointerId); mv(e); s.d = 1 }); s.addEventListener('pointermove', (e) => s.d && mv(e)); for (const n of ['pointerup', 'pointercancel']) s.addEventListener(n, () => { s.d = 0; end() })
    const j = $('hop'); j.addEventListener('pointerdown', (e) => { e.preventDefault(); this.buf = 0.13; this.jh = true }); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) j.addEventListener(n, () => (this.jh = false))
    // 画布、摇杆、跳只听 pointer 事件，触摸的默认动作（连点放大）全部拦掉
    for (const el of [c, s, j]) el.addEventListener('touchend', (e) => { if (e.cancelable) e.preventDefault() }, { passive: false })
  }

  // ---------- 每一帧 ----------
  update(dt) {
    this.time += dt; const S = this.stage, g = S.rig, H = this.hero, p = this.p, W = this.world
    for (let i = this.tw.length - 1; i >= 0; i--) { const t = this.tw[i]; t.t += dt; t.f(Math.min(1, t.t / t.d)); if (t.t >= t.d) { this.tw.splice(i, 1); t.r() } }
    this.ticks = this.ticks.filter((f) => !f(dt))
    if (this.mode === 'page' || this.mode === 'wake' || this.mode === 'enter') {
      if (this.mode === 'page' && !this.fallen.length) return false
      // 镜头正对网页，一个像素都不差
      const k = 1 / (view.s * U); g.pitch = g.yaw = 0; g.x = (S.cw / 2 - view.ox) * k; g.y = -(scrollY + S.ch / 2) * k; g.z = 0; g.dist = S.distFor(S.ch * k, 0)
      if (this.mode === 'enter' && this.cam0) { g.x = this.cam0.x; g.y = this.cam0.y; g.dist = this.cam0.dist }
      if (this.mode === 'page') { const s = this.btn; if (!this.broken) { const f = this.fallen[0].o; if (f.position.y - f.userData.hy < s.y + s.h / 2 + 0.55 && Math.abs(f.position.x - s.x) < s.w / 2 + 1.4 && this.time - this.lastDrop > 0.25) this.smash() } else if (this.time - this.lastDrop > 2.6) this.wake() }
      if (this.hp) { const q = this.hp; H.update(dt, { ...q, yaw: q.yaw, dt }) ; if (this.mode === 'enter') { H.o.position.z = 0.95 } }
      S.shadow(15, g.y, 0, 24)
    } else {
      if (this.mode === 'play') { this.stun = Math.max(0, (this.stun || 0) - dt); this.move(dt); this.ride(dt); if (this.got.size >= 6 && p.ground && this.on === this.send.s) this.finale() }
      if (this.mode === 'end') { this.sp = 0; if (p.ground === false) { p.vz -= 34 * dt; p.z += p.vz * dt; const f = this.floor(p.x, p.y, p.z + 0.5); if (p.z <= f) { p.z = f; p.ground = true } } }
      const sz = (this.size = damp(this.size, this.get('size', 1.2), 7, dt)); if (this.mode !== 'rise') { this.flatT = Math.max(0, (this.flatT || 0) - dt); H.size = sz }
      H.look = this.mouse ? this.look() : null; H.update(dt, { x: p.x, y: p.y, z: p.z + (this.drive ? 1.25 : 0), speed: this.mode === 'rise' || this.drive ? 0 : this.sp || 0, ground: this.mode === 'rise' ? H.k3 > 0.99 : p.ground, vy: p.vz, yaw: this.mode === 'play' && H.idle < 1.2 ? (this.yw ?? 0) : 0, busy: p.busy }); if (this.flatT > 0) H.rig.scale.set(1.6, Math.max(0.1, this.flatT < 0.2 ? 1 - this.flatT * 4.5 : 0.1), 1.6); if (H.stepped) snd.key(0.45)
      H.cam = g.yaw; H.ink.emissiveIntensity = 0.14 + W.night * 0.3
      this.st.forEach((s) => s.update(dt, p)); this.summon.update(dt, S.pw ? S.ph * S.q / 0.536 : 900); this.morph.update(dt, (S.ph * S.q) / 0.536); this.pop && !this.pop.dead && this.pop.update(dt, p); this.follow(dt)
      if (this.mode === 'play') {
        const wd = this.get('wide', 1), D = S.distFor(15.5, 12.5) * this.zoom * wd * lerp(1, Math.max(1, sz / 1.2), 0.6) * (1 + clamp((p.z - 5) * 0.045, 0, 1.2)); g.x = damp(g.x, clamp(p.x, 5, 26) + p.vx * 0.12, 5, dt); g.y = damp(g.y, p.y + 1.5 + p.vy * 0.1, 5, dt); g.z = damp(g.z, p.z * 0.8 + 1.3, 5, dt); g.dist = damp(g.dist, D, 3, dt); g.pitch = damp(g.pitch, wd > 1 ? Math.max(this.pit, 1.2) : this.pit, wd > 1 ? 2.5 : 4, dt); g.yaw = damp(g.yaw, this.yaw, 8, dt); this.guide(dt)
      }
      this.phys.heroAt(p.x, p.y, p.z + 0.55 * sz, 0.6); S.shadow(g.x, g.y + g.dist * 0.12 * Math.sin(g.pitch), 1, clamp(g.dist * 0.62, 14, 44))
      if (H.stepped && this.sp > 6) this.fx.burst(p.x, p.y, p.z + 0.05, 2, 1.2, 0.07, 0.35)
    }
    this.phys.step(dt); this.fx.update(dt); S.place(dt); W.g.visible && W.update(dt, S.cam, this.V.set(p.x, p.y, p.z)); if (this.tipT > 0 && (this.tipT -= dt) <= 0) $('tip').classList.remove('on')
    S.render(); return true
  }
  look() { const q = this.stage.pick(this.mouse.clientX, this.mouse.clientY, this.p.z + 0.8); return this.lk ? this.lk.set(q.x, q.y, this.p.z + 0.8) : (this.lk = new THREE.Vector3()) }
  // 气球、火箭、车、猫都跟着人
  follow(dt) {
    const p = this.p, H = this.hero; for (const k of ['carry', 'ride2', 'drive']) { const o = this[k]; if (o && !o.parent) this[k] = null } const c = this.carry; if (c) c.position.set(p.x, p.y, p.z + 0.95 * this.size); const r = this.rideO; if (r) { if (!r.parent) this.rideO = null; else r.position.set(p.x, p.y + 0.01, p.z - 1.6) } const d = this.drive; if (d) { d.position.set(p.x, p.y, p.z - 0.05); d.rotation.z = (this.yw ?? 0) + Math.PI; }
    this.pets.forEach((o, i) => { const a = H.yaw + 2.4 + i * 1.1, tx = p.x + Math.sin(a) * (2 + i * 0.4), ty = p.y - Math.cos(a) * (2 + i * 0.4), dx = tx - o.position.x, dy = ty - o.position.y, l = Math.hypot(dx, dy); if (l > 0.4) { const s = Math.min(l * 3, 11) * dt; o.position.x += (dx / l) * s; o.position.y += (dy / l) * s; o.rotation.z = Math.atan2(dx, -dy) } o.position.z = Math.max(0, this.floor(o.position.x, o.position.y, p.z + 1)) + Math.abs(Math.sin(this.time * 9 + i)) * (l > 0.6 ? 0.3 : 0); o.tail.rotation.z = Math.sin(this.time * 4 + i) * 0.6 }); this.mills.forEach((m) => (m.fan.rotation.y += (0.8 + this.wind() * 7) * dt))
  }
  // 箭头：在画面里就悬在作品头上，不在就贴着屏幕边指路
  guide() {
    const S = this.stage, t = this.target(), m = this.mk, w = $('way'), e = $('tip'), p = this.p; m.visible = !!t && Math.hypot(t.x - p.x, t.y - p.y) > 1.7; if (!t) return w.classList.remove('on'); m.position.set(t.x, t.y, t.z + 0.7 + Math.abs(Math.sin(this.time * 3.4)) * 0.7); m.rotation.z = Math.sin(this.time * 1.7) * 0.5
    const q = S.toScreen(t.x, t.y, t.z), M2 = 70, off = !q.ok || q.x < M2 || q.x > S.cw - M2 || q.y < M2 || q.y > S.ch - 150; w.classList.toggle('on', off)
    if (off) { const a = S.toScreen(p.x, p.y, p.z + 0.5), c = Math.cos(this.yaw), s = Math.sin(this.yaw), dx = t.x - p.x, dy = t.y - p.y, vx = dx * c + dy * s, vy = -(-dx * s + dy * c), l = Math.hypot(vx, vy) || 1, R = Math.min(S.cw, S.ch) * 0.34; w.style.transform = `translate(${clamp(a.x + (vx / l) * R, 40, S.cw - 40)}px,${clamp(a.y + (vy / l) * R, 100, S.ch - (touch ? 300 : 175))}px) rotate(${Math.atan2(vx, -vy)}rad)` }
    const near = Math.hypot(t.x - p.x, t.y - p.y) < 9; if (near && t.hint !== this.lh && !(this.tipT > 0)) { this.lh = t.hint; this.tip(t.hint, 5) } if (!near && Math.hypot(t.x - p.x, t.y - p.y) > 14) this.lh = null
    if (this.tipT > 0) { const a = S.toScreen(p.x, p.y, p.z + (this.drive ? 1.25 : 0) + 1.6 * this.size), W2 = e.offsetWidth / 2; e.style.transform = `translate(${clamp(a.x - W2, 10, Math.max(10, S.cw - W2 * 2 - 10))}px,${clamp(a.y - 52, 70, S.ch - 200)}px)` }
  }
}
export async function boot(data) { return new Game(data, await Phys.load()) }
