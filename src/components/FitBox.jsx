// Remplit exactement la hauteur restante de l'écran : ascenseurs internes, aucun sur la page
import { useEffect, useRef } from 'react'

export default function FitBox({ children }) {
  const ref = useRef(null)
  useEffect(() => {
    const fit = () => {
      const el = ref.current
      if (!el) return
      let top = 0
      for (let n = el; n; n = n.offsetParent) top += n.offsetTop
      const ui = parseFloat(getComputedStyle(el.closest('.app') || el).zoom) || 1
      el.style.height = Math.max(380, window.innerHeight / ui - top - 18) + 'px'
    }
    fit()
    window.addEventListener('resize', fit)
    return () => window.removeEventListener('resize', fit)
  })
  return <div className="nuit-fit" ref={ref}>{children}</div>
}
