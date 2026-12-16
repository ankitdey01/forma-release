import { useEffect } from 'react'
import { useLenis } from 'lenis/react'

export function useDialogScrollLock() {
  const lenis = useLenis()
  useEffect(() => {
    lenis?.stop()
    return () => lenis?.start()
  }, [lenis])
}

export function useSectionNavigation() {
  const lenis = useLenis()
  return event => {
    if (!lenis || event.defaultPrevented || event.button || event.metaKey ||
        event.ctrlKey || event.shiftKey || event.altKey) return
    const hash = event.target.closest('a[href^="#"]')?.hash
    const section = hash && document.getElementById(hash.slice(1))
    if (!section) return

    // Update the URL without a native jump. Let the mobile menu release its lock first.
    event.preventDefault()
    if (location.hash !== hash) history.pushState(null, '', hash)
    requestAnimationFrame(() => {
      lenis.scrollTo(section, { duration: .85, immediate: event.detail === 0 })
    })
  }
}
