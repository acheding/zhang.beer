import * as THREE from 'three'
import { $, U, PW } from './kit.js'
import { metric } from './type.js'
const root = document.documentElement, page = $('page')
export const view = { s: 1, ox: 0, vw: 0, vh: 0 }
// 三种排版宽度：桌面 1200、平板 760、手机 400，再整体缩放铺满
export function fit() {
  const vw = root.clientWidth, vh = innerHeight, w = vw >= 960 ? 1200 : vw >= 600 ? 760 : 400, s = w === 1200 ? Math.max(vw / 1200 < 1 ? vw / 1200 : 1, Math.min(1.7, vw / 1440)) : vw / w
  Object.assign(view, { s, w, ox: (vw - w * s) / 2, vw, vh })
  page.style.width = w + 'px'; page.style.transform = `translate(${view.ox}px,0) scale(${s})`; view.h = page.offsetHeight
  if (!document.body.classList.contains('world')) document.body.style.height = view.h * s + 'px'
}
// 演出时该滚到哪：默认最顶上，屏幕矮到看不见输入框时，往下让一点
export const stageTop = () => Math.max(0, Math.ceil($('ask').getBoundingClientRect().bottom + scrollY + 28 * view.s - innerHeight))
export const fonts = () => Promise.allSettled([document.fonts.load('400 16px P', '字'), document.fonts.load('700 16px P', '字'), document.fonts.load('100px D', '造')])

const col = (s) => { const m = s.match(/[\d.]+/g).map(Number); return new THREE.Color().setRGB(m[0] / 255, m[1] / 255, m[2] / 255, THREE.SRGBColorSpace) }
// 把真实网页按桌面排版量一遍，立体世界完全照着它长
export function measure() {
  const keep = page.style.cssText, bk = document.body.className
  document.body.classList.add('boot'); root.classList.add('fun'); page.style.width = PW + 'px'; page.style.transform = 'none'
  const O = page.getBoundingClientRect(), rect = (el) => { const b = el.getBoundingClientRect(); return { x: b.left - O.left, y: b.top - O.top, w: b.width, h: b.height } }
  const bands = [...page.querySelectorAll('[data-band]')].map((el) => ({ id: el.dataset.band, ...rect(el), color: col(getComputedStyle(el, '::before').backgroundColor) }))
  const boxes = [...page.querySelectorAll('[data-box]')].map((el) => { const cs = getComputedStyle(el), r = rect(el), ph = el.classList.contains('phone'); return { id: el.id || el.className.split(' ')[0], cls: el.className, ...r, top: +el.dataset.box, color: ph ? new THREE.Color('#35245c') : col(cs.backgroundColor), r: Math.min(ph ? 42 : parseFloat(cs.borderTopLeftRadius) || 0, r.h / 2) / U } })
  const st = {}; for (const el of page.querySelectorAll('[data-st]')) st[el.dataset.st] = rect(el.querySelector('.phone') || el)
  const show = [...page.querySelectorAll('.show')].map(rect), sw = rect($('switch')), main = rect(page.querySelector('.main'))
  const chars = [], heads = [], rg = document.createRange(), skip = '[data-skip],.phone,.marquee,script', tw = document.createTreeWalker(page, NodeFilter.SHOW_TEXT); let n
  while ((n = tw.nextNode())) {
    const p = n.parentElement
    if (p.closest(skip)) continue
    const cs = getComputedStyle(p), fs = parseFloat(cs.fontSize), h = p.closest('h1,h2'), d = /^"?D\b/.test(cs.fontFamily), w = d ? 'd' : +cs.fontWeight >= 600 ? '700' : '400', [a, de] = metric(w), color = col(cs.color)
    for (let i = 0; i < n.data.length; i++) {
      const ch = n.data[i]
      if (ch <= ' ') continue
      rg.setStart(n, i); rg.setEnd(n, i + 1); const b = rg.getBoundingClientRect()
      if (!b.width) continue
      const c = { ch, w, fs, x: b.left - O.left, y: b.top - O.top + (b.height * a) / (a + de), adv: b.width, color }
      if (h) heads.push({ ...c, h1: h.id === 'h1' }); else chars.push(c)
    }
  }
  page.style.cssText = keep; document.body.className = bk; root.classList.remove('fun')
  return { bands, boxes, chars, heads, st, show, sw, main, H: O.height }
}
