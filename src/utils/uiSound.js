// 轻量级 PS5 风格微交互音效（Web Audio API 实时合成，0 外部文件依赖）
// 如需替换为实录音频，可将 USE_CUSTOM_FILES 设为 true，并把 mp3 放入 public/sfx/

const USE_CUSTOM_FILES = false
const CUSTOM_FILES = {
  tick: '/sfx/ps5-tick.mp3',
  tab: '/sfx/ps5-tab.mp3',
  confirm: '/sfx/ps5-confirm.mp3',
}

let audioCtx = null

function getCtx() {
  if (typeof window === 'undefined') return null
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext
    if (!AudioContextClass) return null
    audioCtx = new AudioContextClass()
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {})
  }
  return audioCtx
}

function playCustomFile(type, volume = 0.16) {
  const src = CUSTOM_FILES[type]
  if (!src) return
  try {
    const audio = new Audio(src)
    audio.volume = volume
    audio.play().catch(() => {})
  } catch {
    // 忽略浏览器自动播放策略拦截
  }
}

/** 切换缩略图卡片：极轻柔的 PS5 磨砂玻璃短叩声 (~55ms) */
export function playTileTick() {
  if (USE_CUSTOM_FILES) return playCustomFile('tick', 0.14)
  const ctx = getCtx()
  if (!ctx) return

  const now = ctx.currentTime
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()

  osc.type = 'sine'
  osc.frequency.setValueAtTime(520, now)
  osc.frequency.exponentialRampToValueAtTime(280, now + 0.05)

  gain.gain.setValueAtTime(0.0001, now)
  gain.gain.linearRampToValueAtTime(0.055, now + 0.008)
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.058)

  osc.connect(gain)
  gain.connect(ctx.destination)
  osc.start(now)
  osc.stop(now + 0.065)
}

/** 切换作品分类：轻盈柔和的微上扬玻璃音 (~75ms) */
export function playTabSwitch() {
  if (USE_CUSTOM_FILES) return playCustomFile('tab', 0.15)
  const ctx = getCtx()
  if (!ctx) return

  const now = ctx.currentTime
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()

  osc.type = 'triangle'
  osc.frequency.setValueAtTime(360, now)
  osc.frequency.exponentialRampToValueAtTime(640, now + 0.065)

  gain.gain.setValueAtTime(0.0001, now)
  gain.gain.linearRampToValueAtTime(0.045, now + 0.01)
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.08)

  osc.connect(gain)
  gain.connect(ctx.destination)
  osc.start(now)
  osc.stop(now + 0.085)
}

/** 点击主按钮 / 证书按钮：沉稳通透的双音确认共鸣 (~130ms) */
export function playConfirm() {
  if (USE_CUSTOM_FILES) return playCustomFile('confirm', 0.18)
  const ctx = getCtx()
  if (!ctx) return

  const now = ctx.currentTime
  const freqs = [440, 659.25] // 柔和纯五度共鸣

  freqs.forEach((freq, idx) => {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    const start = now + idx * 0.025

    osc.type = 'sine'
    osc.frequency.setValueAtTime(freq, start)

    gain.gain.setValueAtTime(0.0001, start)
    gain.gain.linearRampToValueAtTime(idx === 0 ? 0.05 : 0.04, start + 0.012)
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.12)

    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start(start)
    osc.stop(start + 0.13)
  })
}
