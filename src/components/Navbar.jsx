import { useState, useEffect, useRef } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import Container from './Container'
import { navigation } from '../data/siteData'

function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false)
  const headerRef = useRef(null)
  const menuButtonRef = useRef(null)
  const location = useLocation()

  const closeMenu = () => setMenuOpen(false)

  // Automatically close menu when the route changes
  useEffect(() => {
    setMenuOpen(false)
  }, [location.pathname])

  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 1025px)')
    const handleResize = () => { if (desktop.matches) setMenuOpen(false) }
    desktop.addEventListener('change', handleResize)
    return () => desktop.removeEventListener('change', handleResize)
  }, [])

  // Automatically close menu when clicking outside or pressing Escape
  useEffect(() => {
    if (!menuOpen) return

    const handlePointerDown = (event) => {
      if (headerRef.current && !headerRef.current.contains(event.target)) {
        setMenuOpen(false)
      }
    }

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setMenuOpen(false)
        menuButtonRef.current?.focus()
      }
    }

    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [menuOpen])

  return (
    <header className="header" ref={headerRef}>
      <Container className="nav">
        <Link className="logo" to="/" onClick={closeMenu} aria-label="Adora Solution">
          <img src="/logo-icon.png" alt="" className="logo-img" />
          <span>Adora<span>Solution</span></span>
        </Link>
        <button
          ref={menuButtonRef}
          type="button"
          className={`menu-button ${menuOpen ? 'is-active' : ''}`}
          onClick={() => setMenuOpen(!menuOpen)}
          aria-expanded={menuOpen}
          aria-controls="primary-navigation"
          aria-label="Toggle navigation"
        >
          <span className="hamburger-icon" aria-hidden="true">
            <span className="hamburger-line line-1" />
            <span className="hamburger-line line-2" />
            <span className="hamburger-line line-3" />
          </span>
        </button>
        <nav id="primary-navigation" aria-label="Main navigation" data-lenis-prevent className={`nav-links ${menuOpen ? 'open' : ''}`}>
          {navigation.map(item => (
            <NavLink key={item.path} to={item.path} onClick={closeMenu}>
              {item.label}
            </NavLink>
          ))}
          <Link className="nav-cta" to="/contact" onClick={closeMenu}>
            Let's talk <span aria-hidden="true">↗</span>
          </Link>
        </nav>
      </Container>
    </header>
  )
}

export default Navbar

