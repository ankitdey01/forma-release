import { useEffect, useRef } from 'react'

// Immediate aim point, with an independently damped halo for pointer feedback.
export default function Cursor({ enabled }) {
  const ref = useRef(null)
  useEffect(() => {
    const query = matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)')
    if (!enabled) return
    const el = ref.current
    let x, y, tx, ty, frame, last
    function move(now) {
      const amount = 1 - Math.exp(-Math.max(1, now - last) / 48)
      last = now
      x += (tx - x) * amount
      y += (ty - y) * amount
      el.firstChild.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0)'
      frame = Math.hypot(tx - x, ty - y) > .1 ? requestAnimationFrame(move) : null
    }
    function hide() {
      document.documentElement.classList.remove('custom')
      cancelAnimationFrame(frame)
      frame = null
      x = y = undefined
    }
    function track(e) {
      if (!query.matches || e.pointerType !== 'mouse' || document.querySelector('dialog[open]')) return hide()
      tx = e.clientX
      ty = e.clientY
      x ??= tx
      y ??= ty
      if (!frame) {
        last = performance.now() - 16
        move(performance.now())
      }
      document.documentElement.classList.add('custom')
      el.lastChild.style.transform = 'translate3d(' + tx + 'px,' + ty + 'px,0)'
      el.dataset.active = !!e.target.closest('button,a,input,summary')
      el.dataset.view = !!e.target.closest('.scene,.album-tile')
      el.dataset.drag = !!e.target.closest('[data-coverflow-frame]')
      el.dataset.precise = !!e.target.closest('input')
    }
    document.addEventListener('pointermove', track, { passive: true })
    document.documentElement.addEventListener('pointerleave', hide)
    window.addEventListener('blur', hide)
    query.addEventListener('change', hide)
    return () => {
      document.removeEventListener('pointermove', track)
      document.documentElement.removeEventListener('pointerleave', hide)
      window.removeEventListener('blur', hide)
      query.removeEventListener('change', hide)
      hide()
    }
  }, [enabled])
  return <div ref={ref} aria-hidden="true" className="cursor"><i /><b /></div>
}
