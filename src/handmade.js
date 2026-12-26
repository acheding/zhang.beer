// 前半段：不用任何动画库，全部手写
import { $, clamp, lerp, damp, rnd, calm, touch } from './kit.js'
import * as snd from './sound.js'
import { phones } from './phones.js'
const root = document.documentElement, page = $('page')
const CANDY = ['#ff6fa5', '#ff8f4c', '#ffbe1f', '#2fc49a', '#46a6ff', '#9273ff', '#ff6fa5', '#2fc49a'], DEEP = ['#d94f86', '#e06a2f', '#e29a00', '#1f9c79', '#2a82d6', '#6f4fe0', '#d94f86', '#1f9c79']
export const TITLE = [...'造点有意思的东西']
export const spans = TITLE.map((c, i) => { const s = document.createElement('span'); s.textContent = c; s.style.setProperty('--c', CANDY[i]); s.style.setProperty('--d', DEEP[i]); $('h1').append(s); return s })
const code = $('code'), lines = [...code.children]
for (const p of lines) p.innerHTML = [...p.textContent].map((c) => (c === ' ' ? ' ' : `<s>${c}</s>`)).join('')
const say = $('say'); say.innerHTML = say.textContent.match(/[A-Za-z0-9]+[，。]?|.[，。]?/gu).map((c) => `<span>${c}</span>`).join('')
// 标题和说明拆成一个个字，滚到眼前时依次浮上来。标点跟着前一个字走，不会掉到行首
const texts = [...document.querySelectorAll('.lead, h2, #page .sub, .site p, .app p')]
for (const el of texts) {
  let i = 0; el.classList.add('tx')
  for (const n of [...el.childNodes]) if (n.nodeType === 3) n.replaceWith(...n.data.split(/([A-Za-z0-9]+[，。、]?|[^\sA-Za-z0-9][，。、]?)/u).filter(Boolean).map((c) => { if (!c.trim()) return c; const s = document.createElement('span'); s.className = 'ch'; s.style.setProperty('--i', i++); s.textContent = c; return s }))
}
const ASKS = ['想让这个网页变成什么样？', '比如，下一场雪', '或者，来一头鲸鱼', '说一句，它就醒了']
{ const t = document.querySelector('.marquee > div'); t.innerHTML += t.innerHTML + t.innerHTML }

export class Handmade {
  constructor(view) {
    this.view = view; this.on = false; this.mx = 0.5; this.my = 0.4; this.ex = 0; this.ey = 1; this.t = 0
    this.L = spans.map((el, i) => ({ el, i, x: 0, y: calm ? 0 : -560, r: calm ? 0 : rnd(-40, 40), vx: 0, vy: 0, vr: 0, wait: 0.15 + i * 0.07, sq: 1, sv: 0 }))
    this.S = [...document.querySelectorAll('.sk')].map((el, i) => ({ el, z: +el.dataset.z, x: 0, y: 0, vx: 0, vy: 0, r: rnd(-8, 8), vr: 0, hx: 0, hy: 0, i }))
    this.mar = document.querySelector('.marquee > div'); this.mx0 = 0; this.skew = 0; this.sy = scrollY
    this.bind(); this.words(); this.type(); this.markdown(); this.apps(); this.reveal()
  }
  start() { this.on = true }
  rectsDirty() { this.pos = null }
  bind() {
    addEventListener('pointermove', (e) => { this.px = e.clientX; this.py = e.clientY; this.mx = e.clientX / innerWidth; this.my = e.clientY / innerHeight }, { passive: true })
    // 贴纸可以揪着玩
    for (const s of this.S) {
      s.el.addEventListener('pointerdown', (e) => { e.preventDefault(); s.el.setPointerCapture(e.pointerId); s.drag = { x: e.clientX, y: e.clientY, ox: s.x, oy: s.y }; s.el.style.cursor = 'grabbing'; snd.start(); snd.pop(s.i * 2) })
      s.el.addEventListener('pointermove', (e) => { if (s.drag) { const k = 1 / this.view.s, nx = s.drag.ox + (e.clientX - s.drag.x) * k, ny = s.drag.oy + (e.clientY - s.drag.y) * k; s.vr += (nx - s.x) * 0.6; s.x = nx; s.y = ny } })
      const up = () => { if (s.drag) { s.drag = null; s.el.style.cursor = ''; snd.jump() } }
      s.el.addEventListener('pointerup', up); s.el.addEventListener('pointercancel', up)
    }
    // 卡片跟着鼠标歪
    if (!touch) for (const c of document.querySelectorAll('.site')) {
      c.addEventListener('pointermove', (e) => { const b = c.getBoundingClientRect(), x = (e.clientX - b.left) / b.width - 0.5, y = (e.clientY - b.top) / b.height - 0.5; c.style.transition = 'transform .1s'; c.style.transform = `perspective(1300px) rotateY(${x * 9}deg) rotateX(${-y * 9}deg)` })
      c.addEventListener('pointerleave', () => { c.style.transition = 'transform .6s cubic-bezier(.2,1.8,.4,1)'; c.style.transform = '' })
    }
    for (const p of document.querySelectorAll('.phone')) p.addEventListener('click', () => { p.classList.toggle('back'); snd.start(); snd.tick(p.classList.contains('back') ? 5 : 0) })
    const sw = $('switch'); sw.addEventListener('click', () => { const f = $('scene').classList.toggle('fast'); sw.classList.toggle('switched', !f); sw.setAttribute('aria-pressed', f); snd.start(); snd.wood(); if (f) snd.whoosh(1.2) })
    for (const a of document.querySelectorAll('a[href^="#"]')) a.addEventListener('click', (e) => { e.preventDefault(); $(a.getAttribute('href').slice(1)).scrollIntoView({ behavior: calm ? 'auto' : 'smooth' }) })
    // 点哪里都蹦几个小方块
    addEventListener('pointerdown', (e) => {
      if (!this.on || calm) return
      const o = page.getBoundingClientRect(), s = this.view.s
      for (let i = 0; i < 7; i++) { const d = document.createElement('i'), a = rnd(Math.PI * 2), r = rnd(26, 64); d.className = 'ripple'; d.style.cssText = `left:${(e.clientX - o.left) / s}px;top:${(e.clientY - o.top) / s}px;background:${CANDY[i % 6]}`; page.append(d); d.animate([{ transform: 'scale(1.2)' }, { transform: `translate(${Math.cos(a) * r}px,${Math.sin(a) * r + 14}px) rotate(${rnd(200)}deg) scale(0)` }], { duration: rnd(420, 760), easing: 'cubic-bezier(.1,.7,.3,1)' }).onfinish = () => d.remove() }
    }, { passive: true })
  }
  words() {
    const o = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { o.unobserve(e.target); setTimeout(() => e.target.classList.add('on'), e.target.className.includes('lead') && !calm ? 900 : 0) } }), { threshold: 0.4 })
    texts.forEach((t) => o.observe(t))
    for (const h of document.querySelectorAll('h2.tx')) h.addEventListener('pointerdown', () => { if (calm) return; h.classList.remove('hop'); void h.offsetWidth; h.classList.add('hop'); snd.start(); snd.tick(3) })
    // 输入框里的提示自己换着说：退掉一句，再敲下一句。有人点进来或者演出开始就停
    const q = $('q'), wait = (ms) => new Promise((r) => setTimeout(r, ms)), idle = () => !q.readOnly && !q.value && document.activeElement !== q
    const run = async () => {
      for (let n = 0; ; n++) {
        await wait(3600); if (q.readOnly) return
        if (!idle() || !this.see.has('hero')) continue
        const a = ASKS[n % ASKS.length], b = ASKS[(n + 1) % ASKS.length]
        for (let i = a.length - 1; i >= 0; i--) { if (q.readOnly) return; q.placeholder = a.slice(0, i); await wait(28) }
        for (let i = 1; i <= b.length; i++) { if (q.readOnly) return; q.placeholder = b.slice(0, i); await wait(rnd(60, 130)) }
      }
    }
    if (!calm) run()
  }
  // 代码一个字一个字敲，敲完一段，右边就长出那一样东西
  type() {
    const scene = $('scene'), KEYS = ['sun', 'mountain', 'cloud', 'tree', 'windmill']
    const els = { sun: '.sun', mountain: '.mountain', cloud: '.cloud', tree: '.tree', windmill: '.windmill' }
    this.typeAll = () => { this.typed = true; code.querySelectorAll('s').forEach((s) => s.classList.add('on')); code.querySelector('.cur')?.classList.remove('cur'); KEYS.forEach((k) => scene.classList.add('has-' + k)) }
    this.typeRun = async () => {
      if (this.typed || this.typing) return
      this.typing = true
      if (calm) return this.typeAll()
      for (const [n, p] of lines.entries()) {
        for (const s of p.querySelectorAll('s')) { if (this.typed) return; code.querySelector('.cur')?.classList.remove('cur'); s.classList.add('on', 'cur'); await new Promise((r) => setTimeout(r, rnd(9, 26))) }
        if (p.textContent === '}') { const k = p.dataset.k; scene.classList.add('has-' + k); this.poke(els[k]) }
        if (n % 3 === 0) await new Promise((r) => setTimeout(r, 60))
      }
      this.typed = true; code.querySelector('.cur')?.classList.remove('cur')
    }
    this.poke = (q) => scene.querySelectorAll(q).forEach((e, i) => { e.classList.remove('poke'); void e.offsetWidth; e.style.animationDelay = ''; setTimeout(() => { e.classList.add('poke'); setTimeout(() => e.classList.remove('poke'), 620) }, i * 45) })
    code.addEventListener('click', (e) => { const p = e.target.closest('p'); if (p && this.typed) { this.poke(els[p.dataset.k]); snd.start(); snd.key() } })
  }
  markdown() {
    const src = $('md'), dst = $('mdv'), esc = (s) => s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]), inl = (s) => esc(s).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>'); let old = []
    const render = () => {
      const rows = src.value.split('\n').map((l) => (/^#\s/.test(l) ? `<h4>${inl(l.slice(2))}</h4>` : /^##\s/.test(l) ? `<h5>${inl(l.slice(3))}</h5>` : /^-\s/.test(l) ? `<li>${inl(l.slice(2))}</li>` : /^>\s?/.test(l) ? `<blockquote>${inl(l.replace(/^>\s?/, ''))}</blockquote>` : l ? `<p>${inl(l)}</p>` : '')).filter(Boolean)
      // 只换掉变了的那几行，没变的不重播动画
      rows.forEach((h, i) => { if (h === old[i]) return; const t = document.createElement('template'); t.innerHTML = h; const n = t.content.firstChild; if (old[i] && old[i].slice(0, 3) === h.slice(0, 3)) n.style.animation = 'none'; dst.children[i] ? dst.children[i].replaceWith(n) : dst.append(n) })
      while (dst.children.length > rows.length) dst.lastChild.remove()
      old = rows
    }
    src.addEventListener('input', () => { this.mdTouched = true; render() }); src.addEventListener('focus', () => (this.mdTouched = true))
    const TXT = '# 今天\n- 写了一个动画\n- 修好了三个 `bug`\n> 其中两个是我写的\n**明天继续**'
    this.mdRun = async () => {
      if (this.mdGo) return
      this.mdGo = true
      if (calm) { src.value = TXT; return render() }
      while (!this.mdTouched && this.on) {
        for (let i = 1; i <= TXT.length && !this.mdTouched; i++) { src.value = TXT.slice(0, i); render(); await new Promise((r) => setTimeout(r, TXT[i - 1] === '\n' ? 300 : rnd(50, 110))) }
        for (let i = 0; i < 50 && !this.mdTouched; i++) await new Promise((r) => setTimeout(r, 100))
        if (!this.mdTouched) { src.value = ''; render(); await new Promise((r) => setTimeout(r, 500)) }
      }
    }
  }
  apps() { this.wave = phones() }
  reveal() {
    this.see = new Set()
    this.io = new IntersectionObserver((es) => es.forEach((e) => { e.target.classList.toggle('off', !e.isIntersecting); if (e.isIntersecting) this.see.add(e.target.id); else this.see.delete(e.target.id) }), { rootMargin: '80px' })
    document.querySelectorAll('#page section').forEach((s) => this.io.observe(s))
    const once = (el, fn, th) => { const o = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { o.disconnect(); fn() } }, { threshold: th }); o.observe(el) }
    once(code, () => this.typeRun(), 0.25); once($('mdv'), () => this.mdRun(), 0.3)
    const sp = [...say.children]
    this.sayUp = () => { const b = say.getBoundingClientRect(), k = clamp((innerHeight * 0.92 - b.top) / (innerHeight * 0.42)), n = Math.ceil(k * sp.length); if (n !== this.sn) { this.sn = n; sp.forEach((s, i) => s.classList.toggle('on', calm || i < n)) } }
  }
  update(dt) {
    if (!this.on) return
    this.t += dt
    const v = this.view, sy = scrollY, vel = (sy - this.sy) / Math.max(dt, 0.008); this.sy = sy
    this.ex = damp(this.ex, (0.5 - this.mx) * 2, 6, dt); this.ey = damp(this.ey, touch ? 1 : clamp(0.35 + (0.75 - this.my) * 1.3, -0.4, 1.2), 6, dt)
    if (sy < 900 * v.s) {
      const h = $('h1'); h.style.setProperty('--lx', this.ex.toFixed(3)); h.style.setProperty('--ly', this.ey.toFixed(3))
      if (!this.pos) this.pos = this.L.map((l) => ({ x: l.el.offsetLeft + l.el.offsetWidth / 2 + h.offsetLeft, y: l.el.offsetTop + l.el.offsetHeight / 2 + h.offsetTop + 72 }))
      const cx = this.px === undefined ? -999 : (this.px - v.ox) / v.s, cy = this.px === undefined ? -999 : (this.py + sy) / v.s
      for (const l of this.L) {
        if ((l.wait -= dt) > 0) { l.el.style.transform = `translateY(-900px)`; continue }
        // 每个字都是一个弹簧，鼠标靠近会被顶开，邻居跟着晃
        const p = this.pos[l.i], dx = p.x + l.x - cx, dy = p.y + l.y - cy, d = Math.hypot(dx, dy), f = Math.max(0, 1 - d / 190)
        let ax = -l.x * 190, ay = -l.y * 190, ar = -l.r * 170
        if (f > 0) { ax += (dx / (d || 1)) * f * 5200; ay += (dy / (d || 1)) * f * 4200; ar += dx * f * 14 }
        const n1 = this.L[l.i - 1], n2 = this.L[l.i + 1]; if (n1) ay += (n1.y - l.y) * 26; if (n2) ay += (n2.y - l.y) * 26
        l.vx += (ax - l.vx * 13) * dt; l.vy += (ay - l.vy * 13) * dt; l.vr += (ar - l.vr * 9) * dt; l.x += l.vx * dt; l.y += l.vy * dt; l.r += l.vr * dt
        const st = clamp(Math.abs(l.vy) / 3800, 0, 0.22)
        l.el.style.transform = `translate(${l.x.toFixed(2)}px,${l.y.toFixed(2)}px) rotate(${l.r.toFixed(2)}deg) scale(${(1 - st).toFixed(3)},${(1 + st).toFixed(3)})`
      }
      for (const s of this.S) {
        const bx = (this.mx - 0.5) * s.z, by = (this.my - 0.5) * s.z - sy * s.z * 0.004 + Math.sin(this.t * 1.1 + s.i * 1.7) * 7
        if (!s.drag) { s.vx += (-s.x * 120 - s.vx * 9) * dt; s.vy += (-s.y * 120 - s.vy * 9) * dt; s.x += s.vx * dt; s.y += s.vy * dt }
        s.vr += (-s.r * 60 - s.vr * 4) * dt; s.r += s.vr * dt
        s.el.style.transform = `translate(${(s.x + bx).toFixed(2)}px,${(s.y + by).toFixed(2)}px) rotate(${(s.r + Math.sin(this.t * 0.8 + s.i) * 6).toFixed(2)}deg) scale(${s.drag ? 1.12 : 1})`
      }
    }
    // 跑马灯：滚得越快，跑得越快、歪得越多
    this.skew = damp(this.skew, clamp(vel / 160, -16, 16), 8, dt); const w = this.mar.scrollWidth / 3
    this.mx0 = (this.mx0 + dt * (70 + Math.abs(vel) * 0.35)) % w; this.mar.style.transform = `translateX(${-this.mx0}px) skewX(${-this.skew}deg)`
    if (this.see.has('mini')) this.wave(this.t)
    if (this.see.has('about')) this.sayUp()
  }
}
