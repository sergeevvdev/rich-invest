import { useEffect, useRef, useState } from 'react'

const COMPACT_THRESHOLD = 120

export function useCompactResult() {
  const [compact, setCompact] = useState(false)
  const dock = useRef<HTMLElement>(null)
  const comparison = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const tracks = comparison.current
    const banner = dock.current
    if (!tracks || !banner) return
    const root = document.documentElement
    let frame = 0

    const getTracksBottom = () => tracks.getBoundingClientRect().bottom

    function measure() {
      frame = 0
      setCompact(getTracksBottom() <= COMPACT_THRESHOLD)
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(measure)
    }
    const observer = new ResizeObserver(() => {
      root.style.setProperty(
        '--result-clearance',
        banner.offsetHeight + 20 + 'px',
      )
      schedule()
    })
    observer.observe(tracks)
    observer.observe(banner)
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    schedule()
    return () => {
      observer.disconnect()
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      cancelAnimationFrame(frame)
      root.style.removeProperty('--result-clearance')
    }
  }, [])

  return { compact, dock, comparison }
}
