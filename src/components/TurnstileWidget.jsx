import { useEffect, useRef, useState } from 'react'

let scriptReady
function loadTurnstile() {
  if (window.turnstile) return Promise.resolve(window.turnstile)
  if (!scriptReady) {
    scriptReady = new Promise((resolve, reject) => {
      const script = document.createElement('script')
      script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
      script.async = true
      script.onload = () => window.turnstile ? resolve(window.turnstile) : reject(new Error('Verification unavailable'))
      script.onerror = () => { script.remove(); scriptReady = undefined; reject(new Error('Verification unavailable')) }
      document.head.appendChild(script)
    })
  }
  return scriptReady
}

export default function TurnstileWidget({ onToken, onError, resetKey }) {
  const container = useRef(null)
  const [size, setSize] = useState('flexible')
  const callbacks = useRef({ onToken, onError })
  callbacks.current = { onToken, onError }
  useEffect(() => {
    // Cloudflare's horizontal widget requires at least 300px of space.
    const observer = new ResizeObserver(([entry]) => {
      setSize(entry.contentRect.width < 300 ? 'compact' : 'flexible')
    })
    observer.observe(container.current)
    return () => observer.disconnect()
  }, [])
  useEffect(() => {
    let disposed = false
    let widget
    const sitekey = import.meta.env.VITE_TURNSTILE_SITE_KEY
    if (!sitekey) return
    callbacks.current.onToken('')
    loadTurnstile().then(api => {
      if (disposed) return
      widget = api.render(container.current, {
        sitekey, action: 'contact', size, theme: 'light',
        callback: token => callbacks.current.onToken(token),
        'expired-callback': () => callbacks.current.onToken(''),
        'error-callback': () => { callbacks.current.onToken(''); callbacks.current.onError('Verification could not load. Please retry or contact us on WhatsApp.') },
      })
    }).catch(() => { if (!disposed) callbacks.current.onError('Verification could not load. Please retry or contact us on WhatsApp.') })
    return () => { disposed = true; if (widget !== undefined) window.turnstile?.remove(widget) }
  }, [resetKey, size])
  return <div className="contact-verification" ref={container} />
}
