// 三台手机里的画面，照着三个小程序真实的样子画，自己会动
import { $, calm } from './kit.js'
const all = (s) => [...document.querySelectorAll(s)]
// 图标是百宝箱里自己画的那一套线条
const ICON = {
  trend: '<path d="M3 17.5 9 11l4 4 7.5-8"/><path d="M15.5 7h5v5"/>',
  fuel: '<path d="M4 22V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v17"/><path d="M3 22h12"/><path d="M5.5 9.5h7"/><path d="M14 12h1.5a2 2 0 0 1 2 2v3.5a1.75 1.75 0 0 0 3.5 0V10l-2.5-3"/>',
  swap: '<path d="M4 10a8 8 0 0 1 13.6-3.7"/><path d="M18 2.5V7h-4.5"/><path d="M20 14a8 8 0 0 1-13.6 3.7"/><path d="M6 21.5V17h4.5"/>',
  zap: '<path d="M13 2 4.5 14H11l-1 8 8.5-12H12Z"/>',
  tile: '<rect x="5" y="3" width="14" height="18" rx="2"/><circle cx="12" cy="12" r="4"/>',
  ball: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="9.5" r="3.2"/>',
  poker: '<path d="M8.5 6.5H6.5A1.5 1.5 0 0 0 5 8v11a1.5 1.5 0 0 0 1.5 1.5H14a1.5 1.5 0 0 0 1.5-1.5v-1.5"/><rect x="8.5" y="3.5" width="11" height="14" rx="1.5"/>',
  racket: '<circle cx="12" cy="15.5" r="3.5"/><path d="M8 3.5 12 12l4-8.5"/><path d="M10 3.5 12 8l2-4.5"/>',
  day: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4M16 3v4M3 11h18"/>',
  timer: '<circle cx="12" cy="13.5" r="7.5"/><path d="M12 13.5V9.5"/><path d="M10 2.5h4M12 2.5V6"/>',
  dice: '<rect x="3.5" y="3.5" width="17" height="17" rx="3"/><path d="M8.5 8.5h.01M15.5 8.5h.01M12 12h.01M8.5 15.5h.01M15.5 15.5h.01"/>',
  ear: '<path d="M4 18v-5a8 8 0 0 1 16 0v5"/><path d="M4 14.5h1.5A1.5 1.5 0 0 1 7 16v3a1.5 1.5 0 0 1-1.5 1.5H4Z"/><path d="M20 14.5h-1.5A1.5 1.5 0 0 0 17 16v3a1.5 1.5 0 0 0 1.5 1.5H20Z"/>',
  bill: '<path d="M4 2v20l2-2 2 2 2-2 2 2 2-2 2 2 2-2 2 2V2l-2 2-2-2-2 2-2-2-2 2-2-2-2 2Z"/><path d="M16 8h-6M16 12h-6"/>',
  calc: '<rect x="4.5" y="3" width="15" height="18" rx="2"/><path d="M8 7.5h8M8.5 12h.01M12 12h.01M15.5 12h.01M8.5 16h.01M12 16h.01M15.5 16h.01"/>',
}
const TOOLS = [['计分板', 'tile 麻将计分', 'ball 台球计分', 'poker 棋牌计分', 'racket 球拍计分'], ['每日行情', 'trend 金价排行榜', 'fuel 今日油价', 'swap 汇率换算', 'zap 居民电价'], ['效率自律', 'day 倒数日', 'timer 专注番茄钟'], ['趣味互动', 'dice 聚会决定器', 'ear 瞬间听力测试'], ['实用工具', 'bill 分账本', 'calc 单位换算']]
const ROUNDS = [[24, -8, -8, -8], [-4, -4, 12, -4], [-16, 48, -16, -16], [-2, -2, -2, 6]], SEAT = [...'东南西北']
const KEYS = '123456789c0k'
export function phones() {
  // 瞬间听力：报一串数字，再在键盘上按出来，按对了就长一位
  document.querySelector('.a5 .front').innerHTML = `<span class="hear"><em>当前长度 <b id="hl">7</b></em><span class="seg"><i>舒缓</i><i class="on">正常</i><i>急促</i></span><span class="bars">${'<i></i>'.repeat(5)}</span><span id="ht">3805216</span><span class="keys">${[...KEYS].map((k) => (k === 'c' ? '<i class="act">清空</i>' : k === 'k' ? '<i class="act">确认</i>' : `<i>${k}</i>`)).join('')}</span><span class="go">重新播放</span></span>`
  // 零碎百宝箱：首页就是一格一格的工具，按用途分组
  const groups = TOOLS.map(([n, ...t]) => `<b>${n}</b><span class="grid">${t.map((s) => { const [i, name] = s.split(' '); return `<i><svg viewBox="0 0 24 24">${ICON[i]}</svg>${name}</i>` }).join('')}</span>`).join('')
  document.querySelector('.a6 .front').innerHTML = `<span class="box"><strong>零碎百宝箱</strong><small>小工具，大用处</small><span class="roll"><span>${groups}</span><span>${groups}</span></span></span>`
  // 计了么：上面是每个人的总分，下面一局一局往里记
  const seats = (a) => a.map((v, i) => `<i><u>${SEAT[i]}</u><b class="${v < 0 ? 'dn' : ''}">${v}</b></i>`).join('')
  document.querySelector('.a4 .front').innerHTML = '<span class="mj"><span class="sum"></span><span class="recs"></span><span class="ops"><i class="dark" id="mr"></i><i class="qr"></i><i>结算</i></span></span>'
  const sum = document.querySelector('.sum'), recs = document.querySelector('.recs'), mr = $('mr')
  const score = (k) => {
    sum.innerHTML = seats(SEAT.map((_, i) => ROUNDS.slice(0, k).reduce((a, r) => a + r[i], 0))); mr.textContent = `第 ${k + 1} 局`
    recs.innerHTML = ROUNDS.slice(0, k).map((r, i) => `<span class="${i === k - 1 ? 'new' : ''}"><em>第 ${i + 1} 局</em><span>${seats(r)}</span></span>`).reverse().join('')
  }
  score(3); if (calm) return () => {}
  const keys = all('.keys i'), bars = all('.bars i'), ht = $('ht'), hl = $('hl'); let len = 7, num = '', t0 = 0, n, k0 = 3
  const deal = (t) => { num = Array.from({ length: len }, () => Math.floor(Math.random() * 10)).join(''); t0 = t; n = -1; ht.textContent = ''; hl.textContent = len; keys.forEach((k) => k.classList.remove('on')) }
  return (t) => {
    if (!num) deal(t)
    const a = t - t0, say = 0.6 + len * 0.26, i = Math.max(-1, Math.floor((a - say - 0.5) / 0.32))
    bars.forEach((b, j) => (b.style.transform = `scaleY(${a < say ? 0.25 + 0.75 * Math.abs(Math.sin(t * 7 + j * 1.3)) : 0.16})`))
    if (i !== n) { n = i; const on = i < 0 ? -1 : i < len ? KEYS.indexOf(num[i]) : i === len ? 11 : -1; keys.forEach((k, j) => k.classList.toggle('on', j === on)); if (i >= 0) ht.textContent = num.slice(0, i + 1); if (i > len + 2) { len = len > 8 ? 7 : len + 1; deal(t) } }
    const k = Math.floor(t / 2.4) % 5; if (k !== k0) score((k0 = k))
  }
}
