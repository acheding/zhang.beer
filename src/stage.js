import * as THREE from 'three'
import { clamp, damp, lerp, calm, rnd } from './kit.js'
export const FOV = 30
const T = Math.tan((FOV * Math.PI) / 360) * 2
// 朝着人的那一面正好是原色：环境光（偏淡紫）+ 斜上方的太阳 = 1
const P5 = Math.PI * 0.5
const DIR = new THREE.Vector3(-0.5, 0.3, 1).normalize(), AMB = [0.7, 0.62, 0.84], AMBN = [0.41, 0.42, 0.86], SUNN = [0.14, 0.18, 0.3]
export class Stage {
  constructor(canvas) {
    const r = (this.r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }))
    r.setClearColor(0xffffff, 0); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.localClippingEnabled = true; r.setPixelRatio(1)
    this.canvas = canvas; this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(FOV, 1, 1, 420)
    const P = Math.PI
    this.amb = new THREE.AmbientLight(new THREE.Color().setRGB(...AMB), P)
    this.sun = new THREE.DirectionalLight(new THREE.Color().setRGB(...AMB.map((a) => (1 - a) / 0.5)), P * 0.5)
    const s = this.sun.shadow; s.mapSize.set(2048, 2048); s.camera.near = 1; s.camera.far = 120; s.bias = -0.0006; s.normalBias = 0.03; s.radius = 3.2
    this.dayA = this.amb.color.clone(); this.dayS = this.sun.color.clone(); this.nA = new THREE.Color().setRGB(...AMBN); this.nS = new THREE.Color().setRGB(...SUNN.map((v) => v / 0.5))
    // 正面补光：只照立起来的东西，躺平的页面颜色不受影响
    this.front = new THREE.DirectionalLight('#fff3e6', 0); this.front.position.set(0.15, -1, 0); this.scene.add(this.front, this.front.target); this.n = 0
    this.sun.castShadow = true; this.scene.add(this.amb, this.sun, this.sun.target)
    // 镜头：看着 (x,y,z)，离多远，往下压多少度（0 是正对网页，约 50 度是俯视躺倒的网页）
    this.rig = { x: 15, y: -8, z: 0, dist: 30, pitch: 0, yaw: 0, shake: 0 }
    this.q = 1; this.qi = 0; this.ft = []; this.bad = 0; this.w = this.h = 1; this.cw = this.ch = 1; this.shadowSpan = 0
    const ro = new ResizeObserver(([e]) => {
      const d = e.devicePixelContentBoxSize?.[0], dpr = devicePixelRatio || 1
      this.cw = e.contentRect.width; this.ch = e.contentRect.height
      this.pw = d ? d.inlineSize : Math.round(this.cw * dpr); this.ph = d ? d.blockSize : Math.round(this.ch * dpr); this.re = true; this.onresize?.()
    })
    try { ro.observe(canvas, { box: 'device-pixel-content-box' }) } catch { ro.observe(canvas) }
    this.cw = innerWidth; this.ch = innerHeight; this.pw = Math.round(this.cw * devicePixelRatio); this.ph = Math.round(this.ch * devicePixelRatio); this.size(); this.turn(0)
  }
  size() {
    const w = Math.max(1, Math.round(this.pw * this.q)), h = Math.max(1, Math.round(this.ph * this.q))
    this.r.setSize(w, h, false); this.cam.aspect = this.pw / this.ph; this.cam.updateProjectionMatrix(); this.dirty = true
  }
  get aspect() { return this.cam.aspect }
  // 想看到至少 h 高、w 宽时，镜头该放多远
  distFor(h, w) { return Math.max(h, w / this.aspect) / T }
  place(dt) {
    const g = this.rig, c = this.cam, cp = Math.cos(g.pitch), sp = Math.sin(g.pitch), sy = Math.sin(g.yaw), cy = Math.cos(g.yaw)
    let sx = 0, sz = 0
    if (g.shake > 0.001) { const k = g.shake * (calm ? 0.15 : 1); sx = rnd(-k, k); sz = rnd(-k, k); g.shake = damp(g.shake, 0, 7, dt) }
    // pitch=0 是从正上方看（和看网页一样），越大镜头越低；yaw 是绕着目标转
    c.position.set(g.x + sy * sp * g.dist + sx, g.y - cy * sp * g.dist + sz, g.z + cp * g.dist)
    c.up.set(-sy * cp, cy * cp, sp); c.lookAt(g.x + sx * 0.6, g.y + sz * 0.6, g.z)
    c.near = Math.max(0.3, g.dist * 0.08); c.far = 420; c.updateProjectionMatrix()
  }
  // 平着看网页时光从上面来，和 CSS 阴影一致；站起来以后太阳转到镜头这边
  turn(k) { DIR.set(-0.5, lerp(0.3, -0.42, k), 1).normalize(); this._r = this._u = null; this.k = k; this.front.intensity = Math.PI * 0.2 * k * (1 - this.n * 0.6); this.sun.intensity = P5 / DIR.z }
  setNight(n) { this.n = n; this.turn(this.k ?? 1); this.amb.color.copy(this.dayA).lerp(this.nA, n); this.sun.color.copy(this.dayS).lerp(this.nS, n) }
  // 影子范围跟着镜头走，对齐到贴图格子，免得边缘抖
  shadow(x, y, z, span) {
    const L = this.sun, cam = L.shadow.camera
    span = Math.ceil(span / 4) * 4
    if (span !== this.shadowSpan) { this.shadowSpan = span; cam.left = cam.bottom = -span; cam.right = cam.top = span; cam.updateProjectionMatrix() }
    const tx = (span * 2) / L.shadow.mapSize.x, r = this._r || (this._r = new THREE.Vector3(0, 1, 0).cross(DIR).normalize()), u = this._u || (this._u = DIR.clone().cross(r)), p = new THREE.Vector3(x, y, z)
    const a = Math.round(p.dot(r) / tx) * tx, b = Math.round(p.dot(u) / tx) * tx, c = p.dot(DIR)
    p.set(0, 0, 0).addScaledVector(r, a).addScaledVector(u, b).addScaledVector(DIR, c)
    L.target.position.copy(p); L.position.copy(p).addScaledVector(DIR, 60)
  }
  // 改尺寸会清空画布，所以攒到下一次画之前再改，画面不会闪
  render() { if (this.re) { this.re = false; this.size() } this.r.render(this.scene, this.cam); this.dirty = false }
  // 画质：原生分辨率起步。连续两段（每段约 1 秒）中位帧时间都太慢才降一档，先降影子再降分辨率；降了没变快就退回去
  pace(ms) {
    if (ms > 400 || document.hidden) return (this.ft.length = 0)
    this.ft.push(ms)
    if (this.ft.length < 50) return
    const m = this.ft.sort((a, b) => a - b)[25]; this.ft = []
    if (this.locked) return
    if (this.trial && ++this.trial.n === 2) { if (m > this.trial.m * 0.93) { this.level(this.qi - 1); this.locked = true } this.trial = null; return }
    this.bad = m > 24 ? this.bad + 1 : 0; this.good = m < 12 ? (this.good || 0) + 1 : 0
    if (this.bad >= 2 && this.qi < 4) { this.bad = 0; this.trial = { n: 0, m }; this.level(this.qi + 1) } else if (this.good >= 6 && this.qi > 0) { this.good = 0; this.level(this.qi - 1) }
  }
  level(i) {
    this.qi = clamp(i, 0, 4)
    const dpr = devicePixelRatio || 1, floor = dpr > 1.4 ? 1 / dpr : 0.8, q = lerp(1, floor, [0, 0, 0.35, 0.7, 1][this.qi]), map = this.qi ? 1024 : 2048
    if (this.sun.shadow.mapSize.x !== map) { this.sun.shadow.mapSize.set(map, map); this.sun.shadow.map?.dispose(); this.sun.shadow.map = null; this.shadowSpan = 0 }
    if (q !== this.q) { this.q = q; this.re = true }
  }
  toScreen(x, y, z, o = new THREE.Vector3()) { o.set(x, y, z).project(this.cam); return { x: (o.x * 0.5 + 0.5) * this.cw, y: (0.5 - o.y * 0.5) * this.ch, ok: o.z < 1 } }
  // 屏幕上一点落在 z=zp 这个平面的哪里
  // 屏幕上一个点射进画面的线，点卡片用
  ray(cx, cy) { const r = this.rc || (this.rc = new THREE.Raycaster()); r.setFromCamera(new THREE.Vector2((cx / this.cw) * 2 - 1, 1 - (cy / this.ch) * 2), this.cam); return r.ray }
  pick(cx, cy, zp = 0) {
    const n = new THREE.Vector3((cx / this.cw) * 2 - 1, 1 - (cy / this.ch) * 2, 0.5).unproject(this.cam).sub(this.cam.position), t = (zp - this.cam.position.z) / n.z
    return { x: this.cam.position.x + n.x * t, y: this.cam.position.y + n.y * t }
  }
}
