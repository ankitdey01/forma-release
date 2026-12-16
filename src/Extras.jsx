import { useEffect, useState } from 'react'
import { ArrowUp, ArrowUpRight, Pause, Play, Plus } from 'lucide-react'
import { CoverflowCarousel } from '@/components/ui/coverflow-carousel'
import { GlassButton, GlassLink } from '@/components/ui/glass-button'
import { time } from './Player'
import release from '../release.json'

const song = release.type === 'single'
const albums = release.albums?.map(({ title, artist, src, url }) => ({
  title, subtitle: artist, src, url, alt: title + ' by ' + artist,
}))

export function AlbumPicks({ motion }) {
  if (!song || !albums?.length) return null
  return <section className="album-picks" aria-labelledby="albums-title">
    <h2 className="headline" id="albums-title">On rotation</h2>
    <CoverflowCarousel slides={albums} motion={motion} label="Album picks"
      className="moment-deck" cardClassName="moment-art" gap={0.075}
      cardWidth="clamp(156px, min(50vw, 33svh), 330px)" showNavigation showCaption
      onActivate={index => window.open(albums[index].url, '_blank', 'noopener,noreferrer')}
      renderAction={index => (
        <GlassLink tone="accent" className="primary" href={albums[index].url} target="_blank" rel="noopener noreferrer">
          Open album <ArrowUpRight size={17} />
        </GlassLink>
      )} />
  </section>
}

function useTrack(audio, moments) {
  const [active, setActive] = useState(-1)
  const [error, setError] = useState('')
  useEffect(() => {
    const el = audio.current
    if (!el) return
    function update() {
      setActive(el.paused ? -1 : moments.findLastIndex(m => el.currentTime >= m.seconds))
      if (!el.paused) setError('')
    }
    const events = ['play','pause','timeupdate']
    events.forEach(name => el.addEventListener(name, update))
    return () => events.forEach(name => el.removeEventListener(name, update))
  }, [audio, moments])
  async function start(index) {
    const el = audio.current
    if (active === index) return el.pause()
    setError('')
    if (Number.isFinite(el.duration) && moments[index].seconds >= el.duration) {
      setError('This timestamp is past the end of the track.')
      return
    }
    try {
      el.currentTime = moments[index].seconds
      el.muted = false
      await el.play()
    } catch (err) {
      if (err.name !== 'AbortError') setError('Could not play this moment. Try the main player.')
    }
  }
  return { active, error, start }
}

export function Notes({ audio, motion }) {
  const { title, body, moments } = release.notes
  const { active, error, start } = useTrack(audio, moments || empty)
  const hasMoments = song && moments?.length > 0
  const illustrated = moments?.length > 0 && moments.every(m => m.src && m.alt)
  const introduction = <p className="prose">{body}</p>
  if (illustrated) return <section id="notes" className="illustrated" aria-labelledby="notes-title">
    <div className="spread">
      <div>
        <p className="minor">{song ? 'Liner notes' : 'Film notes'}</p>
        <h2 className="headline" id="notes-title">{title}</h2>
      </div>
      {introduction}
    </div>
    <CoverflowCarousel slides={moments} motion={motion}
      className="moment-deck" cardClassName="moment-art"
      label={song ? 'Track moments' : 'Film stills'}
      cardWidth="clamp(156px, min(50vw, 33svh), 330px)"
      gap={0.075} showNavigation showCaption
      onActivate={song ? start : undefined}
      renderAction={song ? index => (
        <GlassButton tone="accent" className="primary" onClick={() => start(index)}>
          {active === index
            ? <><Pause size={16} fill="currentColor" /> Pause</>
            : <><Play size={16} fill="currentColor" /> Play from {time(moments[index].seconds)}</>}
        </GlassButton>
      ) : undefined} />
    {error && <p role="status">{error}</p>}
  </section>
  return <section id="notes" className="spread" aria-labelledby="notes-title">
    <div>
      <p className="minor">{song ? 'Liner notes' : 'Film notes'}</p>
      <h2 className="headline" id="notes-title">{title}</h2>
      {hasMoments && introduction}
    </div>
    {hasMoments ? <div className="moments">
      {moments.map(({title,seconds},i) =>
        <button className="moment press" key={seconds} onClick={() => start(i)} aria-pressed={active === i}>
          <span>{active === i ? <Pause size={14} fill="currentColor" /> : <Play size={14} fill="currentColor" />}</span>
          {title}<time>{time(seconds)}</time>
        </button>)}
      {error && <p role="status">{error}</p>}
    </div> : introduction}
  </section>
}

const empty = []
export function Questions() {
  return <section className="spread" id="faq" aria-labelledby="faq-title">
    <h2 className="headline" id="faq-title">Questions</h2>
    <div>{release.faq.map(({question,answer}) =>
      <details key={question}>
        <summary>{question}<Plus size={21} /></summary>
        <p className="prose">{answer}</p>
      </details>)}</div>
  </section>
}

export function MiniPlayer({ audio }) {
  const [playing, setPlaying] = useState(false)
  const [away, setAway] = useState(false)
  useEffect(() => {
    const el = audio.current
    const observer = new IntersectionObserver(([entry]) => setAway(entry.boundingClientRect.bottom <= 0))
    observer.observe(el.closest('.player'))
    function update() { setPlaying(!el.paused) }
    el.addEventListener('play', update)
    el.addEventListener('pause', update)
    return () => {
      observer.disconnect()
      el.removeEventListener('play', update)
      el.removeEventListener('pause', update)
    }
  }, [audio])
  if (!playing || !away) return null
  return <div className="mini glass">
    <GlassButton size="icon" tone="accent" onClick={() => audio.current.pause()} aria-label="Pause track"><Pause size={17} fill="currentColor"/></GlassButton>
    <a href="#release" aria-label="Return to player"><span>{release.title}</span><ArrowUp size={16}/></a>
  </div>
}
