import { rnd } from './kit.js'
let R
const G_STATIC = 0x0001, G_BIT = 0x0002, G_HERO = 0x0004, grp = (a, b) => (a << 16) | b
// 只管会乱滚的东西：掉下来的字、碎片。小人自己的走跳另算，这样手感才干脆
export class Phys {
  static async load() { R = (await import('@dimforge/rapier3d-compat')).default; await R.init(); return new Phys() }
  constructor() { this.w = new R.World({ x: 0, y: -30, z: 0 }); this.bits = []; this.fixed = null; this.hero = null }
  gravity(x, y, z) { this.w.gravity = { x, y, z }; for (const b of this.bits) b.rb.wakeUp() }
  statics(list) {
    if (this.fixed) this.w.removeRigidBody(this.fixed)
    this.fixed = this.w.createRigidBody(R.RigidBodyDesc.fixed()); this.map = new Map()
    for (const s of list) {
      const c = this.w.createCollider(R.ColliderDesc.cuboid((s.x1 - s.x0) / 2, (s.y1 - s.y0) / 2, (s.z1 - s.z0) / 2).setTranslation((s.x0 + s.x1) / 2, (s.y0 + s.y1) / 2, (s.z0 + s.z1) / 2).setFriction(0.7).setRestitution(0.15).setCollisionGroups(grp(G_STATIC, G_BIT)), this.fixed)
      if (s.key) this.map.set(s.key, c)
    }
    for (const b of this.bits) b.rb.wakeUp()
  }
  drop(key) { const c = this.map?.get(key); if (c) { this.w.removeCollider(c, true); this.map.delete(key) } }
  add(o, { v = [0, 0, 0], w = [0, 0, 0], bounce = 0.25, life = 1e9, density = 1 } = {}) {
    const { hx, hy, hz } = o.userData, p = o.position, q = o.quaternion
    const rb = this.w.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(p.x, p.y, p.z).setRotation(q).setLinvel(...v).setAngvel({ x: w[0], y: w[1], z: w[2] }).setCcdEnabled(true).setAngularDamping(0.4))
    const r = Math.min(hx, hy, hz) * 0.25
    this.w.createCollider(R.ColliderDesc.roundCuboid(Math.max(0.01, hx - r), Math.max(0.01, hy - r), Math.max(0.01, hz - r), r).setDensity(density).setRestitution(bounce).setFriction(0.55).setCollisionGroups(grp(G_BIT, G_STATIC | G_BIT | G_HERO)), rb)
    const b = { o, rb, life, t: 0, s: o.scale.x }; this.bits.push(b); return b
  }
  remove(b, kill = true) { const i = this.bits.indexOf(b); if (i < 0) return; this.bits.splice(i, 1); b.dead = true; this.w.removeRigidBody(b.rb); if (kill) b.o.removeFromParent() }
  heroAt(x, y, z, half = 0.5) {
    if (!this.hero) { this.hero = this.w.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(x, y, z)); this.hc = this.w.createCollider(R.ColliderDesc.ball(half).setCollisionGroups(grp(G_HERO, G_BIT)).setFriction(0.2), this.hero) }
    this.hero.setNextKinematicTranslation({ x, y, z })
  }
  ghost(v) { if (this.hc && this.hc.isEnabled() === v) this.hc.setEnabled(!v) }
  // 往外推一把
  blast(x, y, z, r, k, up = [0, 1, 0]) {
    for (const b of this.bits) {
      const p = b.rb.translation(), dx = p.x - x, dy = p.y - y, dz = p.z - z, d = Math.hypot(dx, dy, dz) || 1
      if (d > r) continue
      const f = k * (1 - d / r) * b.rb.mass()
      b.rb.applyImpulse({ x: (dx / d + up[0]) * f, y: (dy / d + up[1]) * f, z: (dz / d + up[2]) * f }, true); b.rb.applyTorqueImpulse({ x: rnd(-1, 1) * f * 0.06, y: rnd(-1, 1) * f * 0.06, z: rnd(-1, 1) * f * 0.06 }, true)
    }
  }
  get busy() { return this.bits.some((b) => !b.rb.isSleeping()) }
  step(dt) {
    if (!this.bits.length) return
    this.w.timestep = Math.min(dt, 1 / 30); this.w.step()
    for (let i = this.bits.length - 1; i >= 0; i--) {
      const b = this.bits[i], p = b.rb.translation(); b.o.position.set(p.x, p.y, p.z); b.o.quaternion.copy(b.rb.rotation()); b.t += dt
      if (b.t > b.life) b.o.scale.setScalar(Math.max(0.001, b.s * (1 - (b.t - b.life) * 2.5)))
      if (b.t > b.life + 0.4 || p.z < -7 || Math.abs(p.y + 50) > 90 || Math.abs(p.x - 15) > 60) this.remove(b)
    }
  }
}
