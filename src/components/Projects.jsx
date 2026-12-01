import { useState, useEffect, useCallback, useRef, useMemo } from 'react'
import { createPortal } from 'react-dom'
import { projects, categories } from '../data/content'
import Icon from './Icon'
import GalleryModal from './GalleryModal'
import CertificateModal from './CertificateModal'
import DramaShowcaseModal from './DramaShowcaseModal'
import { playTileTick, playTabSwitch, playConfirm } from '../utils/uiSound'
import './Projects.css'

export default function Projects() {
  const [activeCategory, setActiveCategory] = useState(categories[0])
  const [activeIndex, setActiveIndex] = useState(0)
  const [preview, setPreview] = useState(null)
  const [gallery, setGallery] = useState(null)
  const [certificate, setCertificate] = useState(null)
  const [dramaCollection, setDramaCollection] = useState(null)
  const swipeRef = useRef({ startX: 0, startY: 0 })

  const filteredProjects = useMemo(
    () => projects.filter((p) => p.category === activeCategory),
    [activeCategory]
  )
  const total = filteredProjects.length
  const current = filteredProjects[activeIndex] || filteredProjects[0] || null

  // 统一取出可用于斜切海报墙 / 4 竖条拼贴的图源：
  // 短剧合集用 episodes[].poster，海报矩阵用 gallery[{src,title,genre}]
  const getWallPosters = (project) => {
    if (!project) return []
    if (project.episodes?.length) {
      return project.episodes
        .map((ep) => ({ key: ep.id, src: ep.poster }))
        .filter((item) => item.src)
    }
    if (project.galleryLayout === 'poster' && project.gallery?.length) {
      return project.gallery
        .map((item, idx) => ({
          key: `${project.id}-${idx}`,
          src: typeof item === 'string' ? item : item.src,
        }))
        .filter((item) => item.src)
    }
    return []
  }

  const switchCategory = (cat) => {
    if (cat === activeCategory) return
    playTabSwitch()
    setActiveCategory(cat)
    setActiveIndex(0)
  }

  const goToProject = useCallback(
    (index) => {
      if (total === 0) return
      const nextIdx = (index + total) % total
      if (nextIdx !== activeIndex) playTileTick()
      setActiveIndex(nextIdx)
    },
    [total, activeIndex]
  )

  const goPrev = useCallback(() => goToProject(activeIndex - 1), [activeIndex, goToProject])
  const goNext = useCallback(() => goToProject(activeIndex + 1), [activeIndex, goToProject])

  const closePreview = useCallback(() => setPreview(null), [])
  const closeGallery = useCallback(() => setGallery(null), [])
  const closeCertificate = useCallback(() => setCertificate(null), [])
  const closeDramaCollection = useCallback(() => setDramaCollection(null), [])

  useEffect(() => {
    if (!preview && !gallery && !certificate) return
    const onKey = (e) => {
      if (e.key === 'Escape') {
        if (preview) closePreview()
        if (gallery) closeGallery()
        if (certificate) closeCertificate()
      }
    }
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [preview, gallery, certificate, closePreview, closeGallery, closeCertificate])

  const handleStageKeyDown = (event) => {
    if (event.key === 'ArrowLeft') {
      event.preventDefault()
      goPrev()
    }
    if (event.key === 'ArrowRight') {
      event.preventDefault()
      goNext()
    }
  }

  const handleTouchStart = (e) => {
    swipeRef.current.startX = e.touches[0].clientX
    swipeRef.current.startY = e.touches[0].clientY
  }

  const handleTouchEnd = (e) => {
    const dx = e.changedTouches[0].clientX - swipeRef.current.startX
    const dy = e.changedTouches[0].clientY - swipeRef.current.startY
    if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 48) {
      if (dx > 0) goPrev()
      else goNext()
    }
  }

  const handlePrimaryAction = (project) => {
    if (!project) return
    playConfirm()
    if (project.episodes?.length) {
      setDramaCollection(project)
    } else if (project.video) {
      setPreview(project)
    } else if (project.gallery) {
      setGallery(project)
    } else if (project.href) {
      window.open(project.href, '_blank', 'noreferrer')
    }
  }

  const getPrimaryLabel = (project) => {
    if (!project) return ''
    if (project.episodes?.length) return '进入短剧放映室'
    if (project.video) return '观看正片'
    if (project.gallery) {
      return project.galleryLayout === 'poster' ? '进入海报展厅' : '查看摄影作品'
    }
    if (project.href) return '前往观看'
    return ''
  }

  const formatIdx = (n) => String(n).padStart(2, '0')

  return (
    <section
      id="projects"
      className="section projects projects--fullbleed"
      data-motion-section
      role="region"
      aria-label="精选作品 PS5 全屏展示台"
      tabIndex={0}
      onKeyDown={handleStageKeyDown}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {/* 整块板块级全幅动态背景层（100% 满宽铺满） */}
      <div className="ps5-stage-bg" aria-hidden="true">
        {filteredProjects.map((p, i) => {
          const isCurrent = i === activeIndex
          const wallPosters = getWallPosters(p)
          return (
            <div
              key={p.id}
              className={`ps5-stage-bg__layer ${isCurrent ? 'is-active' : ''}`}
              style={{ background: p.accent }}
            >
              {wallPosters.length > 0 ? (
                <div className="ps5-collage-wall">
                  {wallPosters.slice(0, 8).map((item) => (
                    <div key={item.key} className="ps5-collage-wall__item">
                      <img
                        src={item.src}
                        alt=""
                        loading={i === 0 ? 'eager' : 'lazy'}
                        onError={(e) => {
                          e.currentTarget.style.display = 'none'
                        }}
                      />
                    </div>
                  ))}
                </div>
              ) : p.backdropVideo ? (
                /* 仅在当前选中且未打开正片弹窗时播放，避免双视频并发解码 */
                isCurrent && !preview ? (
                  <video
                    className="ps5-stage-bg__video"
                    src={p.backdropVideo}
                    poster={p.cover || undefined}
                    autoPlay
                    muted
                    loop
                    playsInline
                    preload="metadata"
                  />
                ) : p.cover ? (
                  <img
                    src={p.cover}
                    alt=""
                    style={p.coverPosition ? { objectPosition: p.coverPosition } : undefined}
                  />
                ) : null
              ) : (
                <img
                  src={p.cover || `/work-${p.id}.jpg`}
                  alt=""
                  loading={i === 0 ? 'eager' : 'lazy'}
                  style={p.coverPosition ? { objectPosition: p.coverPosition } : undefined}
                  onError={(e) => {
                    e.currentTarget.style.display = 'none'
                  }}
                />
              )}
            </div>
          )
        })}
        <div className="ps5-stage-bg__scrim" />
      </div>

      {/* 上下边界暖沙金极细地平线光带 */}
      <div className="projects__seam projects__seam--top" aria-hidden="true" />
      <div className="projects__seam projects__seam--bottom" aria-hidden="true" />

      <div className="container projects__content">
        <div className="section-display projects__display" aria-hidden="true">
          SELECTED WORK
        </div>

        {/* 板块标题融入暗场影院氛围 */}
        <header className="projects__head motion-head">
          <div>
            <span className="eyebrow motion-copy">精选项目</span>
            <h2 className="section-title motion-copy">作品即名片</h2>
          </div>
          <p className="section-sub motion-copy">
            从动漫二创到商业广告与剧情短片 —— 这些项目记录了我在创意、AI 视觉与现场统筹上的实践与成果。
          </p>
        </header>

        {/* PS5 控制区与底部详情（无外框盒子，直接悬浮于全幅银幕上） */}
        <div className="ps5-stage-body">
          {/* 顶部栏：作品分类切换 */}
          <div className="ps5-showcase__topbar">
            <nav className="ps5-tabs" aria-label="作品分类">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  className={`ps5-tab ${cat === activeCategory ? 'is-active' : ''}`}
                  onClick={() => switchCategory(cat)}
                  aria-pressed={cat === activeCategory}
                >
                  {cat}
                </button>
              ))}
            </nav>
          </div>

          {/* PS5 横向缩略图轨 */}
          <div className="ps5-rail" role="tablist" aria-label="作品缩略图列表">
            {filteredProjects.map((p, i) => {
              const isCurrent = i === activeIndex
              const wallPosters = getWallPosters(p)
              return (
                <button
                  key={p.id}
                  type="button"
                  role="tab"
                  aria-selected={isCurrent}
                  className={`ps5-tile ${isCurrent ? 'is-active' : ''}`}
                  onClick={() => goToProject(i)}
                  title={p.title}
                >
                  <span className="ps5-tile__media" style={{ background: p.accent }}>
                    {wallPosters.length > 0 ? (
                      <span className="ps5-tile__collage">
                        {wallPosters.slice(0, 4).map((item) => (
                          <img
                            key={item.key}
                            src={item.src}
                            alt=""
                            loading="lazy"
                            onError={(e) => {
                              e.currentTarget.style.display = 'none'
                            }}
                          />
                        ))}
                      </span>
                    ) : !p.cover && p.video ? (
                      /* 无静态封面时用视频第 2 秒画面作为缩略图，零额外图片 */
                      <video
                        className="ps5-tile__video-thumb"
                        src={`${p.video}#t=2`}
                        muted
                        playsInline
                        preload="metadata"
                      />
                    ) : (
                      <img
                        src={p.cover || `/work-${p.id}.jpg`}
                        alt={p.title}
                        loading="lazy"
                        style={p.coverPosition ? { objectPosition: p.coverPosition } : undefined}
                        onError={(e) => {
                          e.currentTarget.style.display = 'none'
                        }}
                      />
                    )}
                    <span className="ps5-tile__index">{formatIdx(i + 1)}</span>
                  </span>
                  <span className="ps5-tile__name">{p.title}</span>
                </button>
              )
            })}
          </div>

          {/* 左下角 PS5 作品详情与操作中枢 */}
          {current ? (
            <div key={current.id} className="ps5-hero">
              <div className="ps5-hero__badges">
                {current.metric ? (
                  <span className="ps5-badge ps5-badge--metric">{current.metric}</span>
                ) : null}
                {current.platform ? (
                  <span className="ps5-badge ps5-badge--platform">{current.platform}</span>
                ) : current.video ? (
                  <span className="ps5-badge ps5-badge--platform">微电影</span>
                ) : null}
                {current.period ? (
                  <span className="ps5-badge ps5-badge--period">{current.period}</span>
                ) : null}
              </div>

              <h3 className="ps5-hero__title">{current.title}</h3>
              <p className="ps5-hero__role">{current.role}</p>
              <p className="ps5-hero__desc">{current.desc}</p>

              <div className="ps5-hero__actions">
                {getPrimaryLabel(current) ? (
                  <button
                    type="button"
                    className="ps5-btn ps5-btn--primary"
                    onClick={() => handlePrimaryAction(current)}
                  >
                    {current.video ? (
                      <span className="ps5-btn__play" aria-hidden="true">▶</span>
                    ) : null}
                    <span>{getPrimaryLabel(current)}</span>
                    {!current.video ? <Icon name="arrow" size={15} /> : null}
                  </button>
                ) : null}

                {current.certificate ? (
                  <button
                    type="button"
                    className="ps5-btn ps5-btn--ghost"
                    onClick={() => {
                      playConfirm()
                      setCertificate(current)
                    }}
                    aria-label={`查看${current.title}获奖证书`}
                  >
                    <span>{current.certificateLabel || '证书查看'}</span>
                    <Icon name="arrow" size={14} />
                  </button>
                ) : null}
              </div>

              {current.tags?.length ? (
                <div className="ps5-hero__tags">
                  {current.tags.map((t) => (
                    <span key={t} className="ps5-tag">
                      {t}
                    </span>
                  ))}
                </div>
              ) : null}
            </div>
          ) : (
            <div className="projects__empty">该分类暂无作品</div>
          )}
        </div>
      </div>

      {/* 保留原有三大弹窗：视频预览 / 摄影画廊 / 获奖证书 */}
      {preview
        ? createPortal(
            <div
              className="project-preview"
              role="dialog"
              aria-modal="true"
              aria-label={`预览：${preview.title}`}
              onClick={closePreview}
            >
              <button
                type="button"
                className="project-preview__close"
                aria-label="关闭预览"
                onClick={closePreview}
              >
                <span aria-hidden="true">×</span>
              </button>
              <div className="project-preview__inner" onClick={(e) => e.stopPropagation()}>
                <video
                  className="project-preview__video"
                  src={preview.video}
                  poster={preview.cover || undefined}
                  controls
                  autoPlay
                  playsInline
                  preload="metadata"
                />
                <div className="project-preview__meta">
                  <div className="project-preview__head">
                    <div>
                      <h3 className="project-preview__title">{preview.title}</h3>
                      <p className="project-preview__role">{preview.role}</p>
                    </div>
                    {preview.period ? (
                      <span className="project-preview__period">{preview.period}</span>
                    ) : null}
                  </div>

                  {preview.breakdown ? (
                    <div className="project-preview__breakdown">
                      <p className="project-preview__pipeline">
                        <strong>技术路线：</strong>
                        {preview.breakdown.pipeline}
                      </p>
                      {preview.breakdown.transitions?.length ? (
                        <div className="project-preview__transitions">
                          {preview.breakdown.transitions.map((t) => (
                            <div key={t.no} className="project-preview__tr">
                              <span className="project-preview__tr-no">{t.no}</span>
                              <div>
                                <strong>{t.name}</strong>
                                <em>{t.note}</em>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              </div>
            </div>,
            document.body
          )
        : null}

      {gallery
        ? createPortal(
            <GalleryModal
              images={gallery.gallery}
              title={gallery.title}
              layout={gallery.galleryLayout || 'photo'}
              onClose={closeGallery}
            />,
            document.body
          )
        : null}

      {certificate
        ? createPortal(
            <CertificateModal
              src={certificate.certificate}
              title={certificate.title}
              subtitle={certificate.metric}
              onClose={closeCertificate}
            />,
            document.body
          )
        : null}

      {dramaCollection
        ? createPortal(
            <DramaShowcaseModal
              title={dramaCollection.title}
              episodes={dramaCollection.episodes}
              onClose={closeDramaCollection}
            />,
            document.body
          )
        : null}
    </section>
  )
}
