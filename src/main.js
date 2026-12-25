import { $, calm } from './kit.js'
import { Handmade, spans } from './handmade.js'
import { fit, view, fonts, measure, stageTop } from './page.js'
import * as snd from './sound.js'

// iOS 上点输入框会自动放大整页，这样能关掉；iOS 不理会它对双指缩放的限制，所以手动放大还能用。安卓会理会，就不加
if (/iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) document.querySelector('meta[name=viewport]').content += ', maximum-scale=1'
// 连点两下不放大：touch-action 在 iOS 和一些内置浏览器里不一定管用，所以再兜一层。
// 拦下第二下的默认动作，把这次点击补发出去，按钮和链接照样能连点。输入框不拦（连点是选词），双指缩放和滚动也不受影响
{
  let tap = null, last = -1e9
  const typing = (t) => t.closest?.('input, textarea')
  addEventListener('touchstart', (e) => { const t = e.changedTouches[0]; tap = e.touches.length > 1 ? null : { x: t.clientX, y: t.clientY, at: e.timeStamp, again: e.timeStamp - last < 400 } }, { passive: true, capture: true })
  addEventListener('touchend', (e) => {
    const t = e.changedTouches[0], a = tap; tap = null
    if (!a || e.touches.length || e.timeStamp - a.at > 500 || Math.hypot(t.clientX - a.x, t.clientY - a.y) > 12) return
    last = e.timeStamp
    if (!a.again || !e.cancelable || typing(e.target)) return
    e.preventDefault(); e.target.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, composed: true, view: window, detail: 1, clientX: t.clientX, clientY: t.clientY }))
  }, { passive: false, capture: true })
  addEventListener('dblclick', (e) => { if (!typing(e.target)) e.preventDefault() })
}
fit()
await fonts()
fit()
const data = measure()
document.body.classList.remove('boot')
const hm = new Handmade(view)
hm.start()
let game, loading, last = performance.now(), queue = []

// 立体世界有好几 MB，等人有意思要进去了才下载：碰到输入框、按住标题的字，或者滚到「进入 AI 时代」
const canGL = () => { const g = document.createElement('canvas').getContext('webgl2'); g?.getExtension('WEBGL_lose_context')?.loseContext(); return !!g }
const load = () => (loading ||= (async () => {
  if (!canGL()) throw Object.assign(new Error('WebGL2 unavailable'), { gl: true })
  const g = await (await import('./game.js')).boot(data)
  game = g; queue.forEach((i) => g.drop(i)); queue = []; if (import.meta.env.DEV) window.G = g; return g
})().catch((e) => { loading = null; throw e }))
// 提前下载失败了不打扰人，真要进去时会再试一次
const warm = () => { if (!game) load().catch(() => {}) }
for (const id of ['ask', 'enter']) for (const n of ['pointerenter', 'pointerdown', 'focusin']) $(id).addEventListener(n, warm)
$('h1').addEventListener('pointerdown', warm)
new IntersectionObserver((es, io) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); warm() } }).observe($('enter'))

const busy = (on) => document.body.classList.toggle('loading', on)
let oopsT
const oops = (e) => {
  console.error(e); const o = $('oops'); o.textContent = e.gl ? '这个浏览器打不开立体世界，换一个试试。这一页的作品都能照常看。' : '立体世界没有打开，再点一下试试。'
  o.classList.add('on'); clearTimeout(oopsT); oopsT = setTimeout(() => o.classList.remove('on'), 7000)
}
const drop = (i) => {
  if (game) return game.drop(i)
  queue.push(i); $('oops').classList.remove('on'); if (queue.length > 1) return
  busy(true); load().catch((e) => { queue = []; oops(e) }).finally(() => busy(false))
}
spans.forEach((s, i) => { let x, y; s.addEventListener('pointerdown', (e) => { x = e.clientX; y = e.clientY; snd.start() }); s.addEventListener('click', (e) => { if (Math.hypot(e.clientX - x, e.clientY - y) < 12) drop(i) }) })
const go = () => { if (game && game.fallen.length) return; snd.start(); const top = stageTop(); if (Math.abs(scrollY - top) > 4) scrollTo({ top, behavior: calm ? 'auto' : 'smooth' }); const t0 = performance.now(), t = setInterval(() => { if (Math.abs(scrollY - top) < 4 || performance.now() - t0 > 2500) { clearInterval(t); setTimeout(() => drop(5), 250) } }, 60) }
$('ask').addEventListener('submit', (e) => { e.preventDefault(); $('q').blur(); go() })
$('enter').addEventListener('click', go)
// 几秒没人碰，就松一个字下来晃着
setTimeout(() => { if (scrollY < 200 && !queue.length && !(game && game.fallen.length)) { spans[5].classList.add('loose'); snd.key?.(0.6) } }, 7000)
addEventListener('resize', () => { fit(); hm.rectsDirty() })

const loop = (n) => {
  const ms = n - last, dt = Math.min(0.05, ms / 1000); last = n
  if (!game || game.mode === 'page' || game.mode === 'wake' || game.mode === 'enter') { let left = Math.min(1.5, ms / 1000); do { hm.update(Math.min(0.05, left)); left -= 0.05 } while (left > 0) } else hm.on = false
  if (game && game.update(dt) && game.mode === 'play') game.stage.pace(ms)
  requestAnimationFrame(loop)
}
requestAnimationFrame(loop)
if (import.meta.env.DEV) window.T = { hm, view, data, load }
