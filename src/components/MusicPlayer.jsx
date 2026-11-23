import { useRef, useState, useEffect, useCallback } from 'react'
import './MusicPlayer.css'

const TARGET_VOL = 0.1
const FADE_MS = 500
const DISC_SIZE = 48
const EDGE = 24

// 底部安全距离：小屏 Hero 信息条更高（约 190px），需按视口高度动态避让
const safeBottom = () => {
  const vh = window.innerHeight
  if (vh < 700) return 210
  if (vh < 900) return 180
  return 128
}

const safeOrigin = () => ({
  x: EDGE,
  y: Math.max(EDGE, window.innerHeight - DISC_SIZE - safeBottom()),
})

export default function MusicPlayer() {
  const audioRef = useRef(null)
  const fadeRef = useRef(null)
  const dragRef = useRef(null)
  const [playing, setPlaying] = useState(false)
  const [ready, setReady] = useState(false)
  const [expanded, setExpanded] = useState(false)
  const [pos, setPos] = useState(safeOrigin)

  // 音频初始化
  useEffect(() => {
    const audio = new Audio('/bgm.mp3')
    audio.loop = true
    audio.volume = 0
    audio.preload = 'auto'
    audioRef.current = audio

    const onCanPlay = () => setReady(true)
    const onEnded = () => setPlaying(false)

    audio.addEventListener('canplaythrough', onCanPlay)
    audio.addEventListener('ended', onEnded)

    return () => {
      audio.removeEventListener('canplaythrough', onCanPlay)
      audio.removeEventListener('ended', onEnded)
      if (fadeRef.current) cancelAnimationFrame(fadeRef.current)
      audio.pause()
      audio.src = ''
    }
  }, [])

  // 视口变化时防止播放器越界
  useEffect(() => {
    const onResize = () => {
      setPos((p) => ({
        x: Math.min(Math.max(p.x, 0), Math.max(0, window.innerWidth - DISC_SIZE)),
        y: Math.min(Math.max(p.y, 0), Math.max(0, window.innerHeight - DISC_SIZE)),
      }))
      setExpanded(false)
    }
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  const fade = useCallback((from, to, onDone) => {
    const audio = audioRef.current
    if (!audio) { onDone?.(); return }
    const start = performance.now()
    const step = (now) => {
      const t = Math.min((now - start) / FADE_MS, 1)
      audio.volume = from + (to - from) * t
      if (t < 1) {
        fadeRef.current = requestAnimationFrame(step)
      } else {
        fadeRef.current = null
        onDone?.()
      }
    }
    fadeRef.current = requestAnimationFrame(step)
  }, [])

  const toggle = useCallback((e) => {
    e?.stopPropagation()
    const audio = audioRef.current
    if (!audio) return

    if (fadeRef.current) cancelAnimationFrame(fadeRef.current)
    fadeRef.current = null

    if (playing) {
      fade(audio.volume, 0, () => {
        audio.pause()
        setPlaying(false)
      })
    } else {
      audio.volume = 0
      audio.play().then(() => {
        setPlaying(true)
        fade(0, TARGET_VOL)
      }).catch(() => {})
    }
  }, [playing, fade])

  // 触屏/键盘：点击圆钮既切歌也展开面板；首次点击时先展开
  const handleDiscClick = useCallback((e) => {
    e.stopPropagation()
    if (!expanded && window.matchMedia('(hover: none)').matches) {
      setExpanded(true)
      return
    }
    toggle(e)
  }, [expanded, toggle])

  // 拖动 — 仅从非交互区域拖拽（Mouse 事件，避免 Pointer Capture 干扰点击）
  const dragging = useRef(false)
  const offset = useRef({ x: 0, y: 0 })

  const onMouseDown = useCallback((e) => {
    if (e.button !== 0) return
    // 点击按钮或唱片时不启动拖动
    if (e.target.closest('.mini-player__btn') || e.target.closest('.mini-player__disc')) return
    dragging.current = true
    const rect = dragRef.current.getBoundingClientRect()
    offset.current = {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    }
    e.preventDefault()
  }, [])

  useEffect(() => {
    const el = dragRef.current
    if (!el) return

    const onMove = (e) => {
      if (!dragging.current) return
      setPos({
        x: e.clientX - offset.current.x,
        y: e.clientY - offset.current.y,
      })
    }
    const onUp = () => { dragging.current = false }

    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)

    // 触屏支持
    const elTouch = el
    const onTouchStart = (e) => {
      if (e.target.closest('.mini-player__btn') || e.target.closest('.mini-player__disc')) return
      dragging.current = true
      const touch = e.touches[0]
      const rect = elTouch.getBoundingClientRect()
      offset.current = {
        x: touch.clientX - rect.left,
        y: touch.clientY - rect.top,
      }
    }
    const onTouchMove = (e) => {
      if (!dragging.current) return
      const touch = e.touches[0]
      setPos({
        x: touch.clientX - offset.current.x,
        y: touch.clientY - offset.current.y,
      })
    }
    const onTouchEnd = () => { dragging.current = false }

    elTouch.addEventListener('touchstart', onTouchStart, { passive: true })
    elTouch.addEventListener('touchmove', onTouchMove, { passive: true })
    elTouch.addEventListener('touchend', onTouchEnd)

    return () => {
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', onUp)
      elTouch.removeEventListener('touchstart', onTouchStart)
      elTouch.removeEventListener('touchmove', onTouchMove)
      elTouch.removeEventListener('touchend', onTouchEnd)
    }
  }, [])

  return (
    <div
      ref={dragRef}
      className={`mini-player ${playing ? 'is-playing' : ''} ${expanded ? 'is-expanded' : ''}`}
      style={{ left: pos.x, top: pos.y }}
      onMouseDown={onMouseDown}
      onMouseEnter={() => setExpanded(true)}
      onMouseLeave={() => setExpanded(false)}
      onFocus={() => setExpanded(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setExpanded(false)
      }}
      role="group"
      aria-label="音乐播放器"
    >
      {/* 黑胶唱片圆钮 */}
      <button
        type="button"
        className="mini-player__disc"
        onClick={handleDiscClick}
        aria-label={playing ? '暂停背景音乐' : '播放背景音乐'}
        aria-expanded={expanded}
      >
        <img src="/bgm-cover.jpg" alt="" className="mini-player__cover" />
        <span className="mini-player__disc-hole" aria-hidden="true" />
        <span className="mini-player__pulse" aria-hidden="true" />
      </button>

      {/* 展开后的曲目信息与控制 */}
      <div className="mini-player__panel">
        <div className="mini-player__info">
          <div className="mini-player__title">《Flower Dance》</div>
          <div className="mini-player__sub">背景音乐</div>
        </div>

        <button
          type="button"
          className="mini-player__btn"
          onClick={toggle}
          disabled={!ready}
          aria-label={playing ? '暂停' : '播放'}
        >
          {playing ? (
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <rect x="2" y="3" width="4" height="10" rx="1" fill="currentColor" />
              <rect x="10" y="3" width="4" height="10" rx="1" fill="currentColor" />
            </svg>
          ) : (
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path d="M5 3L13 8L5 13V3Z" fill="currentColor" />
            </svg>
          )}
        </button>

        <span className="mini-player__bars" aria-hidden="true">
          <span /><span /><span />
        </span>
      </div>
    </div>
  )
}
