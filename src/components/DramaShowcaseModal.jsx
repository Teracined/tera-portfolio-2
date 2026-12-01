import { useState, useEffect, useCallback } from 'react'
import { playTileTick } from '../utils/uiSound'
import './DramaShowcaseModal.css'

export default function DramaShowcaseModal({ title, episodes = [], onClose }) {
  const [activeIndex, setActiveIndex] = useState(0)
  const total = episodes.length
  const current = episodes[activeIndex] || null

  const selectEpisode = useCallback(
    (idx) => {
      if (total === 0) return
      const next = (idx + total) % total
      if (next !== activeIndex) {
        playTileTick()
        setActiveIndex(next)
      }
    },
    [total, activeIndex]
  )

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowLeft') selectEpisode(activeIndex - 1)
      if (e.key === 'ArrowRight') selectEpisode(activeIndex + 1)
    }
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [onClose, selectEpisode, activeIndex])

  if (!current) return null

  const formatIdx = (n) => String(n).padStart(2, '0')

  return (
    <div
      className="drama-modal"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
    >
      {/* 当前剧集海报环境光晕背景 */}
      <div className="drama-modal__ambient" aria-hidden="true">
        {current.poster ? <img src={current.poster} alt="" /> : null}
      </div>

      <button
        type="button"
        className="drama-modal__close"
        aria-label="关闭短剧放映室"
        onClick={onClose}
      >
        <span aria-hidden="true">×</span>
      </button>

      <div className="drama-modal__panel" onClick={(e) => e.stopPropagation()}>
        {/* 左侧：9:16 竖屏影院放映区（仅加载当前 1 集 R2 视频） */}
        <div className="drama-modal__stage">
          <div className="drama-modal__phone">
            {current.video ? (
              <video
                key={current.id}
                className="drama-modal__video"
                src={current.video}
                poster={current.poster}
                controls
                autoPlay
                playsInline
                preload="metadata"
              />
            ) : (
              <div className="drama-modal__placeholder">
                {current.poster ? <img src={current.poster} alt={current.title} /> : null}
                <span>视频待接入</span>
              </div>
            )}
          </div>
        </div>

        {/* 右侧：剧集商业亮点 + 4×2 竖版海报切换墙 */}
        <div className="drama-modal__sidebar">
          <header className="drama-modal__info">
            <div className="drama-modal__meta">
              <span className="drama-modal__counter">
                <strong>{formatIdx(activeIndex + 1)}</strong>
                <em>/ {formatIdx(total)}</em>
              </span>
              <span className="drama-modal__pill drama-modal__pill--ep">EP 01</span>
              {current.genre ? (
                <span className="drama-modal__pill">{current.genre}</span>
              ) : null}
              {current.styleTag ? (
                <span className="drama-modal__pill drama-modal__pill--style">
                  {current.styleTag}
                </span>
              ) : null}
            </div>

            <h3 className="drama-modal__title">{current.title}</h3>
            {current.highlight ? (
              <p className="drama-modal__highlight">{current.highlight}</p>
            ) : null}
          </header>

          <div className="drama-modal__list-head">
            <span>海外投流精品首集片单（共 {total} 部）</span>
            <span className="drama-modal__hint">点击海报或按 ← / → 切换</span>
          </div>

          <div className="drama-modal__grid" role="tablist" aria-label="选择短剧">
            {episodes.map((ep, i) => {
              const isActive = i === activeIndex
              return (
                <button
                  key={ep.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  className={`drama-poster ${isActive ? 'is-active' : ''}`}
                  onClick={() => selectEpisode(i)}
                  title={ep.title}
                >
                  <span className="drama-poster__media">
                    {ep.poster ? (
                      <img src={ep.poster} alt={ep.title} loading="lazy" />
                    ) : null}
                    <span className="drama-poster__idx">{formatIdx(i + 1)}</span>
                    {ep.genre ? (
                      <span className="drama-poster__genre">{ep.genre}</span>
                    ) : null}
                    {isActive ? (
                      <span className="drama-poster__playing" aria-label="正在播放">
                        <span /><span /><span />
                      </span>
                    ) : null}
                  </span>
                  <span className="drama-poster__name">{ep.title}</span>
                </button>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}
