import { $, calm } from './kit.js'
import { Handmade, spans } from './handmade.js'
import { fit, view, fonts, measure, stageTop } from './page.js'
import * as snd from './sound.js'

// iOS 上点输入框会自动放大整页，这样能关掉；iOS 不理会它对双指缩放的限制，所以手动放大还能用。安卓会理会，就不加
if (/iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) document.querySelector('meta[name=viewport]').content += ', maximum-scale=1'
fit()
await fonts()
fit()
const data = measure()
document.body.classList.remove('boot')
const hm = new Handmade(view)
hm.start()
let game, loading, last = performance.now(), queue = []

// 立体世界在后台悄悄准备好，不耽误看前半段
const load = () => (loading ||= import('./game.js').then((m) => m.boot(data)).then((g) => { game = g; queue.forEach((i) => g.drop(i)); queue = []; if (import.meta.env.DEV) window.G = g; return g }))
const idle = window.requestIdleCallback || ((f) => setTimeout(f, 300))
setTimeout(() => idle(() => load(), { timeout: 4000 }), 3600)

const drop = (i) => { if (game) game.drop(i); else { queue.push(i); load() } }
spans.forEach((s, i) => { let x, y; s.addEventListener('pointerdown', (e) => { x = e.clientX; y = e.clientY; snd.start() }); s.addEventListener('click', (e) => { if (Math.hypot(e.clientX - x, e.clientY - y) < 12) drop(i) }) })
const go = () => { if (game && game.fallen.length) return; snd.start(); const top = stageTop(); if (Math.abs(scrollY - top) > 4) scrollTo({ top, behavior: calm ? 'auto' : 'smooth' }); const t0 = performance.now(), t = setInterval(() => { if (Math.abs(scrollY - top) < 4 || performance.now() - t0 > 2500) { clearInterval(t); setTimeout(() => drop(5), 250) } }, 60) }
$('ask').addEventListener('submit', (e) => { e.preventDefault(); $('q').blur(); go() })
$('enter').addEventListener('click', go)
// 几秒没人碰，就松一个字下来晃着
setTimeout(() => load().then(() => { if (scrollY < 200 && !(game && game.fallen.length)) { spans[5].classList.add('loose'); snd.key?.(0.6) } }), 7000)
addEventListener('resize', () => { fit(); hm.rectsDirty() })

const loop = (n) => {
  const ms = n - last, dt = Math.min(0.05, ms / 1000); last = n
  if (!game || game.mode === 'page' || game.mode === 'wake' || game.mode === 'enter') { let left = Math.min(1.5, ms / 1000); do { hm.update(Math.min(0.05, left)); left -= 0.05 } while (left > 0) } else hm.on = false
  if (game && game.update(dt) && game.mode === 'play') game.stage.pace(ms)
  requestAnimationFrame(loop)
}
requestAnimationFrame(loop)
if (import.meta.env.DEV) window.T = { hm, view, data, load }
