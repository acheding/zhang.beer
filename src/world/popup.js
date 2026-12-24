import * as THREE from 'three'
import { U, M, mesh, plate, rnd, clamp, damp, back } from '../kit.js'
import { solo, Text, line } from '../type.js'
import { mat } from '../kit.js'
import * as snd from '../sound.js'
import { pl } from './props.js'
const PL = new THREE.Plane(), N = new THREE.Vector3(), Q = new THREE.Vector3()
// 弹窗：飘在头顶跟着人，看准了就往下拍。点按钮或者让小人踩上去都能关掉；拍两次没人理它就自己走
export class Popup {
  constructor(G, kind = 0) {
    this.G = G; this.kind = kind; this.btn = []; this.n = 0; const w = (this.w = kind ? 7.4 : 8.6), h = (this.h = kind ? 4.4 : 5), g = (this.g = new THREE.Group()); G.world.g.add(g)
    mesh(pl(w, h, 0.4, 0.4), '#ffffff', g); mesh(plate(w, 0.95, [0.4, 0.4, 0, 0]), M(kind ? '#9c6bff' : '#ff4f93', 0.5), g, 0, h / 2 - 0.475, 0.4).scale.z = 0.06
    const W = new THREE.Color('#fff'), I = new THREE.Color('#35245c'), X = -w * 20 + 18, Y = -h * 20, t = kind ? ['您确定要关闭吗？', '关掉以后，它会很难过。', '再想想', '不关了'] : ['温馨提示', '本网站使用 Cookie。', '接受', '全部接受']
    const cs = [...line(t[0], '700', 20, X, Y + 26, W), ...line(t[1], '400', kind ? 19 : 21, X, Y + 84, I), ...(kind ? [] : line('您可以接受，也可以全部接受。', '400', 17, X, Y + 116, I))]
    const by = h / 2 - 0.85; [-1, 1].forEach((s, i) => { const x = s * w * 0.225, bm = mat(i ? '#ff4f93' : '#4aa3ff'); bm.emissive.set('#ffffff'); bm.emissiveIntensity = 0; this.btn.push(bm); mesh(pl(w * 0.4, 0.95, 0.47, 0.55), bm, g, x, -by + 0.1, 0); const l = line(t[2 + i], '700', 19, 0, 0, W); l.forEach((c) => { c.x += x * 40 - l.w / 2; c.y += (by - 0.1) * 40 + 7; c.z = 0.56 }); cs.push(...l) })
    const tx = new Text(cs, mat('#fff')); cs.forEach((c) => tx.put(c, c.z ?? (c.y < Y + 40 ? 0.46 : 0.4), 0.05)); g.add(tx)
    this.x = new THREE.Group(); mesh(pl(0.72, 0.72, 0.2, 0.2), M('#ffd23f', 1), this.x); const c = solo('700', '×', 34, 0.1, M('#35245c')); c.position.z = 0.24; this.x.add(c); this.x.position.set(w / 2 - 0.6, h / 2 - 0.475, 0.42); g.add(this.x)
    this.warn = mesh(plate(w, h, 0.4), new THREE.MeshBasicMaterial({ color: '#ff2f6d', transparent: true, opacity: 0, depthWrite: false }), G.world.g); this.warn.castShadow = this.warn.receiveShadow = false; this.warn.scale.z = 0.02; this.warn.renderOrder = 1
    this.S = { x0: 0, x1: 0, y0: 0, y1: 0, top: -9 }; G.world.solids.push(this.S)
    const p = G.p; this.px = p.x; this.py = p.y + 9; this.z = 26; this.vz = 0; this.st = 'in'; this.t = 0; g.position.set(this.px, this.py, this.z); snd.alert(); this.hint()
  }
  hint() { this.G.tip(this.kind ? '点一下就行' : '点一下接受，它就走', 4) }
  // 卡片上的一个位置是哪个按钮
  part(x, y) { const { w, h } = this, X = this.x.position; return Math.hypot(x - X.x, y - X.y) < 0.85 ? 'x' : y > -h / 2 && y < -h / 2 + 1.6 && Math.abs(x) < w / 2 ? (x < 0 ? 'a' : 'b') : null }
  hit(ray) { const g = this.g; g.updateMatrixWorld(); PL.setFromNormalAndCoplanarPoint(N.set(0, 0, 1).transformDirection(g.matrixWorld), Q.set(0, 0, 0.5).applyMatrix4(g.matrixWorld)); if (!ray.intersectPlane(PL, Q)) return null; g.worldToLocal(Q); return this.part(Q.x, Q.y) }
  tap(ray) { const k = this.st === 'leave' ? null : this.hit(ray); if (k) this.close(k === 'x' ? 'x' : 'ok'); return !!k }
  hold(p) { return p.x > this.S.x0 && p.x < this.S.x1 && p.y > this.S.y0 && p.y < this.S.y1 }
  update(dt, p) {
    this.t += dt; const W = this.G.world, g = this.g, fl = W.bandAt(this.py).z + 0.02, go = (n) => { this.st = n; this.t = 0 }
    if (this.st === 'in' || this.st === 'hunt') {
      const k = this.st === 'in' ? 3 : 2.6 + this.kind; this.px = damp(this.px, clamp(p.x, 2, W.W - 2), k, dt); this.py = damp(this.py, clamp(p.y + 0.4, -W.L + 3, -3), k, dt); this.z = damp(this.z, 7.2 + Math.sin(this.t * 3) * 0.25, 4, dt); g.rotation.set(Math.sin(this.t * 2.3) * 0.05, Math.sin(this.t * 1.9) * 0.06, 0)
      if (this.t > (this.st === 'in' ? 2.2 : 1.9)) { go('aim'); snd.tick(12) }
    } else if (this.st === 'aim') { g.rotation.set(rnd(-0.03, 0.03), rnd(-0.03, 0.03), 0); this.z = damp(this.z, 8.4, 8, dt); if (this.t > (this.kind ? 0.8 : 0.95)) { go('drop'); this.vz = -4 } } else if (this.st === 'drop') {
      this.vz -= 95 * dt; this.z += this.vz * dt; g.rotation.set(0, 0, 0)
      if (this.z <= this.floor(fl)) { this.z = this.floor(fl); go('rest'); this.n++; snd.thud(1.4); this.G.shake(0.4); W.ripple(this.px, this.py, 0.7); this.G.fx.burst(this.px, this.py - this.h / 2, fl + 0.3, 24, 5, 0.16); if (Math.abs(p.x - this.px) < this.w / 2 && Math.abs(p.y - this.py) < this.h / 2 && p.z < this.z + 0.6) this.G.flatten() }
    } else if (this.st === 'rest') {
      const S = this.S; Object.assign(S, { x0: this.px - this.w / 2, x1: this.px + this.w / 2, y0: this.py - this.h / 2, y1: this.py + this.h / 2, top: this.z + 0.4 })
      const k = this.t > 0.3 && p.ground && p.z > this.z && !(this.G.stun > 0) && this.hold(p) && this.part(p.x - this.px, p.y - this.py); if (k) return this.close(k === 'x' ? 'x' : 'ok')
      if (this.t > 1.5 && !this.told) { this.told = true; this.hint() }
      if (this.t > (this.hold(p) ? 4.2 : 2.9)) { S.top = -9; S.x0 = S.x1 = 0; go(this.n > 1 ? 'leave' : 'hunt'); this.vz = 0; if (Math.abs(p.x - this.px) < this.w / 2 && Math.abs(p.y - this.py) < this.h / 2) p.vz = 12 }
    } else if (this.st === 'leave') { this.vz += 26 * dt; this.z += this.vz * dt; g.rotation.set(0, Math.sin(this.t * 5) * 0.12, 0); if (this.t > 1.4) { this.clear(); return this.G.closed(this, 'bye') } }
    const ms = this.G.mouse, on = ms && ms.pointerType === 'mouse' && this.st !== 'leave' ? this.hit(this.G.stage.ray(ms.clientX, ms.clientY)) : null; this.G.stage.r.domElement.style.cursor = on ? 'pointer' : ''
    this.btn.forEach((b, i) => (b.emissiveIntensity = damp(b.emissiveIntensity, on === 'ab'[i] ? 0.28 : 0, 16, dt)))
    this.x.children[0].scale.z = 0.2 + (this.st === 'rest' ? Math.abs(Math.sin(this.t * 7)) * 0.12 : 0)
    g.position.set(this.px, this.py, this.z); const m = this.warn.material; m.opacity = damp(m.opacity, this.st === 'aim' || this.st === 'drop' ? 0.5 : this.st === 'rest' ? 0 : 0.14, 12, dt); this.warn.position.set(this.px, this.py, fl + 0.03)
  }
  // 停在底下最高的那块东西上
  floor(z) { for (const s of this.G.world.solids) if (s !== this.S && s.top < 4 && s.x1 > this.px - this.w / 2 && s.x0 < this.px + this.w / 2 && s.y1 > this.py - this.h / 2 && s.y0 < this.py + this.h / 2) z = Math.max(z, s.top); return z }
  // 拆成一地碎片
  clear() { const W = this.G.world; this.dead = true; W.solids.splice(W.solids.indexOf(this.S), 1); this.g.removeFromParent(); this.warn.removeFromParent(); this.G.stage.r.domElement.style.cursor = '' }
  close(how = 'ok') {
    const { G } = this, W = G.world, on = this.st === 'rest' && this.hold(G.p); this.clear(); snd.crash(); G.shake(0.3); G.fx.burst(this.px, this.py, this.z + 0.6, 60, 8, 0.2);
    const nx = 5, ny = 3; for (let i = 0; i < nx * ny; i++) { const o = new THREE.Group(), w = this.w / nx, h = this.h / ny; mesh(plate(w * 0.96, h * 0.96, 0.08, true), Math.floor(i / nx) === 0 ? (this.kind ? '#9c6bff' : '#ff4f93') : i % 4 ? '#ffffff' : '#4aa3ff', o, 0, 0, -0.18).scale.z = 0.36; Object.assign(o.userData, { hx: w * 0.48, hy: h * 0.48, hz: 0.18 }); o.position.set(this.px + ((i % nx) - 2) * w, this.py + (1 - Math.floor(i / nx)) * h, this.z + 0.4); W.g.add(o); G.phys.add(o, { v: [((i % nx) - 2) * 3 + rnd(-1, 1), (1 - Math.floor(i / nx)) * 3, rnd(7, 13)], w: [rnd(-8, 8), rnd(-8, 8), rnd(-3, 3)], life: rnd(5, 8) }) }
    if (on) { G.p.vz = 13; G.p.ground = false } G.closed(this, how)
  }
}
