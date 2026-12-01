import { useEffect, useMemo, useState } from 'react'
import Dock from './Dock'
import Weather from './Weather'
import { nav, profile } from '../data/content'
import './Navbar.css'

// 与 index.css 中 --nav-h 保持一致，用于判断深色区是否顶到顶栏底边
const NAV_H = 78

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false)
  const [active, setActive] = useState('hero')
  // 深色顶栏的判定独立于 active：只有当 Contact 区真正顶到顶栏下方时才变暗，
  // 避免 rootMargin 提前触发导致「暗色顶栏压在浅色区上」的断层
  const [overDark, setOverDark] = useState(false)

  useEffect(() => {
    let rafId
    let last = false
    const onScroll = () => {
      if (rafId) return
      rafId = requestAnimationFrame(() => {
        rafId = null
        const now = window.scrollY > 40
        if (now !== last) {
          last = now
          setScrolled(now)
        }
      })
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      cancelAnimationFrame(rafId)
    }
  }, [])

  const dockItems = useMemo(
    () =>
      nav
        .filter((item) => item.id !== 'contact')
        .map((item) => ({
          href: `#${item.id}`,
          label: item.label,
          active: active === item.id,
        })),
    [active]
  )

  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) setActive(e.target.id)
        })
      },
      { rootMargin: '-25% 0px -55% 0px' }
    )
    nav.forEach((n) => {
      const el = document.getElementById(n.id)
      if (el) io.observe(el)
    })
    return () => io.disconnect()
  }, [])

  // 深色区判定：以顶栏中心线（y = 40px）为准，判断该点是否落在深色板块内。
  // 用中心线而非边缘，可让三组胶囊与 Logo 在同一点切换，避免「半白半黑」的灰态。
  // 深色板块包括 #projects（全幅暗场）与 .contact-card（悬浮暗黑名片盒）。
  useEffect(() => {
    let rafId
    const check = () => {
      rafId = null
      const probeY = NAV_H / 2 // 顶栏垂直中心
      const darkEls = [
        document.getElementById('projects'),
        document.querySelector('.contact-card'),
      ].filter(Boolean)
      const hit = darkEls.some((el) => {
        const r = el.getBoundingClientRect()
        return r.top <= probeY && r.bottom >= probeY
      })
      setOverDark(hit)
    }
    const onScroll = () => {
      if (rafId) return
      rafId = requestAnimationFrame(check)
    }
    check()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      cancelAnimationFrame(rafId)
    }
  }, [])

  return (
    <header
      className={`nav ${scrolled ? 'nav--solid' : ''} ${overDark ? 'nav--dark' : ''}`}
    >
      <div className="nav__inner container">
        <a href="#hero" className="nav__logo">
          <span className="nav__logo-mark">
            <img src="/logo.png" alt="" className="nav__logo-img" />
          </span>
          <span className="nav__logo-text">
            {profile.penName}
            <em>{profile.role}</em>
          </span>
        </a>

        <nav className="nav__links" aria-label="主导航">
          <Dock
            items={dockItems}
            panelHeight={44}
            baseItemSize={44}
            magnification={48}
            distance={140}
          />
        </nav>

        <div className="nav__right">
          <Weather />
          <a
            href="#contact"
            className={`btn btn-primary nav__cta ${active === 'contact' ? 'is-active' : ''}`}
          >
            联系我
          </a>
        </div>
      </div>
    </header>
  )
}
