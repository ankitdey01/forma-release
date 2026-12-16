import { useEffect, useRef, useState } from 'react'
import { ArrowUpRight, ChevronLeft, ChevronRight, Pause, Play, X } from 'lucide-react'
import release from '../release.json'
import { GlassButton, GlassLink } from '@/components/ui/glass-button'
import { time } from './Player'
import Scene from './Scene'
import { useDialogScrollLock } from './scroll'
import './gallery.css'

const albumMode = release.gallery === 'albums'
const items = albumMode ? [
  ...(release.artwork ? [{
    title: release.title, artist: release.artist, src: release.artwork, seconds: 0,
    url: release.type === 'film' ? release.links[0].url : undefined,
  }] : []),
  ...(release.albums || []),
] : release.gallery || []
export const hasGallery = items.length > 0
const hasCue = item => release.type === 'single' && Number.isFinite(item.seconds)

function Viewer({ start, close, audio }) {
  useDialogScrollLock()
  const dialog = useRef(null)
  const touch = useRef(null)
  const [index, setIndex] = useState(start)
  const [playing, setPlaying] = useState(() => audio.current && !audio.current.paused)
  const [cue, setCue] = useState(null)
  const [error, setError] = useState('')
  const item = items[index]
  const browse = items.length > 1

  useEffect(() => {
    const el = dialog.current
    el.showModal()
    const track = audio.current
    function update() {
      setPlaying(!track.paused)
      if (track.ended) setCue(null)
    }
    track?.addEventListener('play', update)
    track?.addEventListener('pause', update)
    return () => {
      track?.removeEventListener('play', update)
      track?.removeEventListener('pause', update)
      el.close()
    }
  }, [audio])

  function step(by) {
    setIndex(prev => (prev + by + items.length) % items.length)
    setError('')
  }
  async function listen() {
    const track = audio.current
    if (playing && index === cue) return track.pause()
    setError('')
    try {
      if (index !== cue || track.ended) track.currentTime = item.seconds
      track.muted = false
      await track.play()
      setCue(index)
    } catch (err) {
      if (err.name !== 'AbortError') setError('Could not start audio. Try again.')
    }
  }
  function keyboard(e) {
    if (e.key === 'ArrowRight') step(1)
    if (e.key === 'ArrowLeft') step(-1)
  }
  function swipe(e) {
    if (!touch.current) return
    const dx = e.changedTouches[0].clientX - touch.current.clientX
    const dy = e.changedTouches[0].clientY - touch.current.clientY
    touch.current = null
    if (Math.abs(dx) > Math.max(40, Math.abs(dy)*1.4)) step(dx > 0 ? -1 : 1)
  }
  const pause = cue === index && playing
  return <dialog data-lenis-prevent="" ref={dialog} className={albumMode ? 'viewer album-viewer' : 'viewer'} aria-label="Gallery viewer"
    onKeyDown={keyboard} onCancel={close} onClick={e => { if (e.target === e.currentTarget) close() }}>
    <div className="frame" onTouchStart={e => { touch.current = e.touches.length === 1 ? e.touches[0] : null }}
      onTouchEnd={swipe} onTouchCancel={() => { touch.current = null }}>
      {albumMode
        ? <img key={item.src} className="full-cover" src={item.src} alt={item.title + ' by ' + item.artist} />
        : <div key={index} className="full-scene" aria-hidden="true"><Scene item={item} large /></div>}
      <GlassButton size="icon" className="dismiss" onClick={close} aria-label="Close gallery"><X /></GlassButton>
      <div className="scene-info">
        <div className="scene-label" aria-live="polite" aria-atomic="true">
          <span>{albumMode ? item.artist : `${index+1} / ${items.length}`}</span>
          <h3>{item.title}</h3>
        </div>
        <div className="viewer-tools">
          {albumMode && item.url && <GlassLink className="listen-cue" tone="accent"
            href={item.url} target="_blank" rel="noopener noreferrer">
            {release.type === 'film' && item.src === release.artwork ? 'Watch' : 'Open album'} <ArrowUpRight size={16} />
          </GlassLink>}
          {hasCue(item) && <GlassButton tone="accent" className="listen-cue" onClick={listen}>
            {pause ? <Pause fill="currentColor" size={16}/> : <Play fill="currentColor" size={16} />}
            {pause ? 'Pause' : cue === index ? 'Resume' : albumMode ? 'Play track' : 'Play from ' + time(item.seconds)}
          </GlassButton>}
          {browse && <div className="arrows glass">
            <button className="press" aria-label={albumMode ? 'Previous cover' : 'Previous scene'} onClick={() => step(-1)}><ChevronLeft /></button>
            <button className="press" aria-label={albumMode ? 'Next cover' : 'Next scene'} onClick={() => step(1)}><ChevronRight /></button>
          </div>}
        </div>
        {error && <span role="status">{error}</span>}
      </div>
    </div>
  </dialog>
}

export default function Gallery({ motion, audio }) {
  const [start, setStart] = useState(null)
  return <section id="gallery" aria-labelledby="gallery-heading">
    <h2 id="gallery-heading">Gallery</h2>
    <div className={albumMode ? 'album-grid' : 'scene-grid'}>
      {items.map((item,index) => {
        if (albumMode) return <button key={item.src} className="album-tile press"
          aria-haspopup="dialog" onClick={() => setStart(index)}>
          <img src={item.src} alt="" loading="lazy" />
          <strong>{item.title}</strong>
          <span>{item.artist}</span>
        </button>
        const wide = items.length % 3 === 2 && index === 0
        return <button key={item.title + index} className={'scene' + (wide ? ' wide' : '')}
          aria-haspopup="dialog" onClick={() => setStart(index)}>
          <Scene item={item} index={index} motion={motion} />
          <span className="expand glass"><ArrowUpRight size={22} /></span>
          <span className="scene-label">
            {hasCue(item) && <span>{time(item.seconds)}</span>}
            <strong>{item.title}</strong>
          </span>
        </button>
      })}
    </div>
    {start !== null && <Viewer start={start} close={() => setStart(null)} audio={audio} />}
  </section>
}
