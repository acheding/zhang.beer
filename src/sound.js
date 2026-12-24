import { rnd } from './kit.js'
let C, out, mus, lp, noise, on = true, timer, step = 0, next = 0
export const mood = { night: 0, lift: 0 }
export function start() {
  voice(); if (C) return C.resume?.()
  try { C = new (window.AudioContext || window.webkitAudioContext)() } catch { return }
  out = C.createDynamicsCompressor(); out.threshold.value = -14; const g = C.createGain(); g.gain.value = 0.8; out.connect(g).connect(C.destination); out.master = g
  lp = C.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 9000; mus = C.createGain(); mus.gain.value = 0; mus.connect(lp).connect(out)
  noise = C.createBuffer(1, C.sampleRate, C.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
}
// 报数和报分：用浏览器自带的中文语音，没有就返回 false，由画面来提示
let vox
const voice = () => { const s = window.speechSynthesis; if (!s) return null; if (!vox) { const v = s.getVoices().filter((q) => /^(zh|cmn)/i.test(q.lang) && !/HK|yue/i.test(q.lang)); vox = v.find((q) => q.localService) || v[0] } return vox }
export function say(t, rate = 1) { const v = on && C && voice(); if (!v) return false; const u = new SpeechSynthesisUtterance(t); u.voice = v; u.lang = v.lang; u.rate = rate; u.volume = 0.9; speechSynthesis.speak(u); return true }
export const hush = () => window.speechSynthesis?.cancel()
export function mute(v) { on = !v; if (v) hush(); if (out) out.master.gain.setTargetAtTime(on ? 0.8 : 0, C.currentTime, 0.03) }
function tone(f0, f1, dur, vol, type = 'sine', t = C?.currentTime || 0, dst = out) {
  if (!C) return
  const o = C.createOscillator(), g = C.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur)
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g).connect(dst); o.start(t); o.stop(t + dur + 0.02)
}
function hiss(f, q, dur, vol, type = 'bandpass', t = C?.currentTime || 0, f1 = f, dst = out) {
  if (!C) return
  const s = C.createBufferSource(), b = C.createBiquadFilter(), g = C.createGain(); s.buffer = noise; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(f1, t + dur)
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(b).connect(g).connect(dst); s.start(t, Math.random() * 0.8, dur + 0.02)
}
// 脚步就是打字声
export const key = (v = 1) => { hiss(rnd(2600, 3600), 1.4, 0.035, 0.22 * v); tone(rnd(190, 230), 120, 0.05, 0.12 * v, 'triangle') }
export const thud = (v = 1) => { tone(170, 48, 0.2, 0.5 * v); hiss(700, 0.7, 0.09, 0.28 * v) }
export const wood = (v = 1) => { tone(rnd(420, 560), 260, 0.09, 0.3 * v, 'triangle'); hiss(1800, 1, 0.04, 0.16 * v) }
export const jump = () => tone(330, 700, 0.13, 0.14, 'triangle')
export const pop = (n = 0) => tone(520 * 2 ** (n / 12), 900 * 2 ** (n / 12), 0.09, 0.2)
export const tick = (n = 0) => { tone(700 * 2 ** (n / 12), 700 * 2 ** (n / 12), 0.12, 0.13, 'triangle'); hiss(4200, 2, 0.02, 0.1) }
export const crash = () => { hiss(2400, 0.5, 0.35, 0.5, 'highpass'); thud(1); for (let i = 0; i < 5; i++) tone(rnd(900, 2600), rnd(700, 1800), 0.18, 0.06, 'triangle', C?.currentTime + i * 0.03) }
export const err = () => { tone(440, 440, 0.12, 0.2, 'square'); tone(311, 311, 0.2, 0.2, 'square', C?.currentTime + 0.12) }
export const alert = () => { tone(784, 784, 0.35, 0.22); tone(1046, 1046, 0.5, 0.2, 'sine', C?.currentTime + 0.12) }
export const whoosh = (d = 0.9) => hiss(300, 0.8, d, 0.5, 'bandpass', undefined, 2600)
export const rewind = () => tone(1200, 200, 0.4, 0.1, 'sawtooth')
export const good = () => [0, 4, 7, 12].forEach((n, i) => tone(523 * 2 ** (n / 12), 523 * 2 ** (n / 12), 0.4, 0.18, 'triangle', C?.currentTime + i * 0.08))
export const power = () => { tone(90, 240, 0.7, 0.3, 'triangle'); [0, 7, 12, 16].forEach((n, i) => tone(392 * 2 ** (n / 12), 392 * 2 ** (n / 12), 1.1, 0.1, 'sine', C?.currentTime + 0.25 + i * 0.09)) }
// 轻快的小配乐：木琴 + 圆润低音 + 沙锤，即时合成
const CH = [[0, 4, 7, 11], [9, 12, 16, 19], [5, 9, 12, 16], [7, 11, 14, 17]], RIFF = [0, -1, 2, 3, -1, 2, 1, -1, 3, -1, 2, -1, 1, 2, -1, 3]
export function music(v) {
  if (!C) return
  mus.gain.setTargetAtTime(v, C.currentTime, 0.6)
  if (timer || !v) return
  next = C.currentTime + 0.1
  timer = setInterval(() => {
    if (document.hidden) { next = C.currentTime + 0.1; return }
    lp.frequency.setTargetAtTime(mood.lift ? 900 : mood.night ? 3200 : 9000, C.currentTime, 0.2)
    const s16 = 60 / (mood.night ? 88 : 112) / 4
    while (next < C.currentTime + 0.25) {
      const bar = (step >> 4) % 4, i = step % 16, c = CH[bar], base = 261.6, sw = i % 2 ? s16 * 0.18 : 0, t = next + sw, n = RIFF[(i + bar * 3) % 16]
      if (n >= 0) { const f = base * (mood.night ? 1 : 2) * 2 ** (c[n] / 12); tone(f, f, 0.32, 0.16, 'sine', t, mus); tone(f * 4, f * 4, 0.05, 0.05, 'sine', t, mus) }
      if (i === 0 || i === 6 || i === 10) { const f = (base / 4) * 2 ** (c[i === 6 ? 2 : 0] / 12); tone(f, f, 0.34, 0.34, 'triangle', t, mus) }
      if (!mood.night && i % 2 === 0) hiss(7000, 0.8, 0.03, i % 4 === 2 ? 0.1 : 0.045, 'highpass', t, 7000, mus)
      if (!mood.night && (i === 4 || i === 12)) hiss(1900, 0.9, 0.08, 0.13, 'bandpass', t, 1500, mus)
      next += s16; step++
    }
  }, 60)
}
