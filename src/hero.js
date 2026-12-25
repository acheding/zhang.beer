import * as THREE from 'three'
import { mat, damp, lerp, clamp, rnd, out, back } from './kit.js'
const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Q1 = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), V = new THREE.Vector3()
// 主角：Claude 的像素小人。身子 12×8 格，两边各伸出 2×2 的小胳膊，底下四条短腿，方眼睛 1×2 格。
// 开场时它还是输入框里那根一闪一闪的光标，form 从 0 到 1，方块一粒粒弹出来拼成身子。脚底是原点，站直高 10 格
const P = 0.1, BW = 12, BH = 8, BD = 6, SKIN = '#d2795f'
export class Hero {
  constructor() {
    const g = (this.o = new THREE.Group()), rig = (this.rig = new THREE.Group()); g.add(rig)
    this.ink = mat(SKIN); this.ink.emissive.set('#b98a78'); this.ink.emissiveIntensity = 0.14; this.black = mat('#2b2130'); this.pink = mat('#ff4f93')
    const cube = new THREE.BoxGeometry(P, P, P), box = (w, h, d, mt, p, x = 0, y = 0, z = 0) => { const q = new THREE.Mesh(new THREE.BoxGeometry(w * P, h * P, d * P), mt); q.position.set(x * P, y * P, z * P); q.castShadow = q.receiveShadow = true; p.add(q); return q }
    this.barH = 8.6 * P; this.bar = box(0.7, 8.6, 1.4, this.pink, rig, 0, 4.3, 0)
    this.body = new THREE.Group(); rig.add(this.body)
    // 身子只留外壳的方块，每块深浅差一点点，近看就是像素
    this.vox = []; for (let x = 0; x < BW; x++) for (let y = 0; y < BH; y++) for (let z = 0; z < BD; z++) if (!x || !y || !z || x === BW - 1 || y === BH - 1 || z === BD - 1) this.vox.push({ x: (x - (BW - 1) / 2) * P, y: (y + 0.5) * P, z: (z - (BD - 1) / 2) * P, d: (Math.abs(x - (BW - 1) / 2) / 6) * 0.5 + rnd(0.16), r: rnd(-3, 3), h: rnd(0.2, 0.7) })
    const sk = (this.skin = new THREE.InstancedMesh(cube, this.ink, this.vox.length)); sk.castShadow = sk.receiveShadow = true; this.body.add(sk)
    const c = new THREE.Color(); this.vox.forEach((v, i) => sk.setColorAt(i, c.setScalar(rnd(0.975, 1.02))))
    this.eyes = [-1, 1].map((s) => { const e = new THREE.Group(); e.position.set(s * 3.5 * P, 5 * P, (BD / 2) * P); box(1.2, 2.2, 0.3, this.black, e).castShadow = false; this.body.add(e); return e })
    this.arms = [-1, 1].map((s) => { const a = new THREE.Group(); a.position.set((s * BW * P) / 2, 3 * P, 0); box(2, 2, 2.4, this.ink, a, s, 0, 0); this.body.add(a); return a })
    this.legs = [-4.5, -2.5, 2.5, 4.5].map((x, i) => { const l = new THREE.Group(); l.position.set(x * P, 2 * P, 1.2 * P); box(1, 2.2, 1.3, this.ink, l, 0, -0.9, 0); rig.add(l); return l })
    this.form = 0; this.made = -1; this.yaw = 0; this.k3 = 0; this.ph = 0; this.sq = 1; this.sqv = 0; this.idle = 0; this.blink = 2; this.lx = this.ly = 0; this.size = 1; this.air = 0; this.lean = 0; this.t = 0; this.joy = 0; this.cam = 0
    this.look = null; o3(this)
  }
  squash(v) { this.sqv += v }
  // 方块从光标那条线上弹出去，落到自己的格子里
  build(f) {
    if (f === this.made) return
    this.made = f; const m = new THREE.Matrix4(), e = new THREE.Euler(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3()
    this.vox.forEach((v, i) => { const u = clamp((f - v.d * 0.9) / 0.38), k = out(u), a = 1 - u; p.set(v.x * k, v.y + Math.sin(u * Math.PI) * v.h, v.z * k + Math.sin(u * Math.PI) * v.h * 0.6); m.compose(p, q.setFromEuler(e.set(v.r * a, v.r * a, 0)), s.setScalar(u > 0 ? lerp(0.3, 1, back(u)) : 0.0001)); this.skin.setMatrixAt(i, m) })
    this.skin.instanceMatrix.needsUpdate = true; const on = clamp((f - 0.72) / 0.28), k = Math.max(0.001, back(on)); for (const x of [...this.eyes, ...this.arms, ...this.legs]) { x.visible = on > 0; x.scale.setScalar(k) }
    this.skin.visible = f > 0
  }
  // s: {x,y,z,speed,ground,vy,yaw,dt}
  update(dt, s) {
    this.t += dt; const f = clamp(this.form); this.build(f)
    this.yaw += Math.atan2(Math.sin(s.yaw - this.yaw), Math.cos(s.yaw - this.yaw)) * (1 - Math.exp(-14 * dt))
    this.o.position.set(s.x, s.y, s.z); // 在立体世界里整个往后仰一点，脸才朝着镜头
    this.o.quaternion.setFromAxisAngle(V.set(Math.cos(this.cam), Math.sin(this.cam), 0), -0.36 * this.k3).multiply(Q1.setFromAxisAngle(X, (this.k3 * Math.PI) / 2)).multiply(Q2.setFromAxisAngle(Y, this.yaw)); this.o.scale.setScalar(this.size)
    this.sqv += ((1 - this.sq) * 420 - this.sqv * 20) * dt; this.sq = clamp(this.sq + this.sqv * dt, 0.5, 1.5)
    this.rig.scale.set(1 / Math.sqrt(this.sq), this.sq, 1 / Math.sqrt(this.sq))
    const run = clamp(s.speed / 7), step0 = Math.floor(this.ph / Math.PI)
    if (s.ground && run > 0.08) this.ph += dt * (8 + run * 14)
    this.stepped = s.ground && run > 0.08 && Math.floor(this.ph / Math.PI) !== step0
    this.idle = s.ground && run < 0.08 && !s.busy ? this.idle + dt : 0; this.joy = Math.max(0, this.joy - dt)
    this.air = damp(this.air, s.ground ? 0 : 1, 16, dt); this.lean = damp(this.lean, run * 0.13, 10, dt)
    const a = this.air, sn = Math.sin(this.ph), on = clamp((f - 0.72) / 0.28), hop = this.joy > 0 ? Math.abs(Math.sin(this.t * 13)) * 1.4 * P : 0
    // 小碎步：身子左右晃，对角的两条腿轮流抬
    this.body.position.y = 2 * P * f + (Math.abs(Math.cos(this.ph)) * 0.7 * run + (run < 0.08 ? Math.sin(this.t * 2.6) * 0.18 + 0.18 : 0)) * P * on + hop
    this.body.rotation.set(this.lean * (1 - a) - a * clamp(s.vy * 0.012, -0.16, 0.16), 0, sn * 0.07 * run * (1 - a))
    if (on) this.legs.forEach((l, i) => { const d = i % 3 ? -1 : 1, up = Math.max(0, Math.cos(this.ph) * d) * run * (1 - a); l.position.y = (2 + up * 0.8) * P + hop; l.rotation.x = lerp(-sn * d * run * 0.75, i % 3 ? 0.7 : -0.55, a); l.rotation.z = a * (i < 2 ? -0.35 : 0.35) })
    if (on) this.arms.forEach((l, i) => { const d = i ? 1 : -1, cheer = this.joy > 0 ? 0.85 + Math.sin(this.t * 26) * 0.35 : 0; l.rotation.z = d * lerp(sn * d * run * 0.35 + (this.idle > 0.5 ? Math.sin(this.t * 2.6) * 0.06 : 0), 0.7 + Math.sin(this.t * 24) * 0.3, a) + d * cheer * (1 - a) })
    // 眨眼、往哪看。眼睛按半格半格地挪，保持像素的感觉
    this.blink -= dt; if (this.blink < 0) this.blink = rnd(1.6, 4)
    let lx = 0, ly = 0
    if (this.look && this.idle > 0.3) { V.copy(this.look).sub(this.o.position); Q1.copy(this.o.quaternion).invert(); V.applyQuaternion(Q1); const d = V.length() || 1; lx = clamp((V.x / d) * 1.6, -1, 1); ly = clamp((V.y / d) * 1.6, -1, 1) }
    if (this.gaze) { lx = this.gaze[0]; ly = this.gaze[1] }
    this.lx = damp(this.lx, lx, 12, dt); this.ly = damp(this.ly, ly, 12, dt); const snap = (v) => Math.round(v * 2) / 2
    if (on) this.eyes.forEach((e, i) => { e.position.x = ((i ? 3.5 : -3.5) + snap(this.lx * 1.2)) * P; e.position.y = (5 + snap(this.ly * 0.8)) * P; e.scale.set(this.wide ? 1.5 : 1, this.blink < 0.11 || this.joy > 0 ? 0.25 : this.wide ? 1.4 : 1, 1).multiplyScalar(Math.max(0.001, back(on))) })
    this.bar.visible = f < 0.12 && (f > 0 || Math.floor(this.t / 0.53) % 2 === 0); this.bar.scale.set(1, 1, 1)
  }
}
const o3 = (h) => h.o.traverse((x) => { x.frustumCulled = false })
// 彩色小方块：跑步扬尘、落地、庆祝都用它
const CANDY = ['#ff5fa0', '#ffc21f', '#27c9a0', '#4aa3ff', '#9c6bff', '#ff8a4c', '#ffffff'].map((c) => new THREE.Color(c))
export class Confetti extends THREE.InstancedMesh {
  constructor(n = 260) { super(new THREE.BoxGeometry(1, 1, 1), mat('#fff'), n); this.p = Array.from({ length: n }, () => ({ t: 9, l: 1 })); this.i = 0; this.frustumCulled = false; this.castShadow = true; this.up = new THREE.Vector3(0, 1, 0); const m = new THREE.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < n; i++) { this.setMatrixAt(i, m); this.setColorAt(i, CANDY[i % 7]) } this.live = 0 }
  burst(x, y, z, n, v = 4, size = 0.12, life = 0.7) {
    for (let k = 0; k < n; k++) { const q = this.p[(this.i = (this.i + 1) % this.p.length)], u = this.up; Object.assign(q, { x, y, z, vx: rnd(-v, v) + u.x * v, vy: rnd(-v, v) + u.y * v, vz: rnd(-v, v) * 0.6 + u.z * v, t: 0, l: life * rnd(0.6, 1.2), s: size * rnd(0.5, 1.2), r: rnd(6), w: rnd(-9, 9) }); this.setColorAt(this.i, CANDY[Math.floor(rnd(7))]) }
    this.instanceColor.needsUpdate = true; this.live = 2
  }
  update(dt) {
    if (this.live <= 0) return
    this.live -= dt; const m = new THREE.Matrix4(), e = new THREE.Euler(), g = 16 * dt
    this.p.forEach((q, i) => { if (q.t >= q.l + 0.1) return; q.t += dt; q.vx -= this.up.x * g; q.vy -= this.up.y * g; q.vz -= this.up.z * g; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; const s = q.s * clamp((q.l - q.t) / q.l * 2); m.makeRotationFromEuler(e.set(q.r + q.t * q.w, q.r, q.t * q.w)).scale(V.set(s, s, s)).setPosition(q.x, q.y, q.z); this.setMatrixAt(i, m); this.live = Math.max(this.live, 0.2) })
    this.instanceMatrix.needsUpdate = true
  }
}
