import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { ReactLenis } from 'lenis/react'
import 'lenis/dist/lenis.css'
import { useDialogScrollLock, useSectionNavigation } from './scroll'
import { ArrowDown, ArrowUp, ArrowUpRight, Check, ChevronDown, Copy, Ellipsis, Menu, Orbit, Share, X } from 'lucide-react'
import Spotify from '@icons-pack/react-simple-icons/icons/SiSpotify'
import Apple from '@icons-pack/react-simple-icons/icons/SiApple'
import Youtube from '@icons-pack/react-simple-icons/icons/SiYoutube'
import SoundCloud from '@icons-pack/react-simple-icons/icons/SiSoundcloud'
import Bandcamp from '@icons-pack/react-simple-icons/icons/SiBandcamp'
import '@fontsource/syncopate/latin-700.css'
import '@fontsource-variable/dm-sans'
import '@fontsource-variable/fraunces/full-italic.css'
import release from '../release.json'
import { ReleasePage, Sleeve, RecordArt } from './Cover'
import Cursor from './Cursor'
import { AudioPlayer, Trailer, FilmPlayer } from './Player'
import { IrisScroll } from '@/components/ui/iris-scroll'
import { GlassButton, GlassLink } from '@/components/ui/glass-button'
import './styles.css'
import Gallery, { hasGallery } from './Gallery'
import { AlbumPicks, Notes, Questions, MiniPlayer } from './Extras'
import { Events, Checkout, hasEvents } from './Tickets'
import './extras.css'

const iris = release.iris
const services = { Spotify, 'Apple Music': Apple, YouTube: Youtube, SoundCloud, Bandcamp }
const film = release.type === 'film'
const platformTitle = film ? 'Watch on' : 'Listen on'
const date = new Date(release.date + 'T00:00:00Z')
const formattedDate = date.toLocaleDateString('en-US', { dateStyle: 'long', timeZone: 'UTC' })
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const sections = [
  ['release','Release'],
  release.notes && ['notes', film ? 'Film notes' : 'Liner notes'],
  hasGallery && ['gallery','Gallery'],
  hasEvents && ['events','Events'],
  release.faq?.length && ['faq','FAQ'],
  ['credits','Credits'],
].filter(Boolean)

function Brand() {
  return <a className="brand press" href="#release" aria-label={release.studio + ' home'}>
    <span aria-hidden="true" className="mark"><i /><i /><i /><i /></span>
    {release.studio}
  </a>
}

function Platforms({ duplicate = false }) {
  return release.links.map(({label, url}) => {
    const Logo = services[label]
    return <a href={url} key={url} target="_blank" rel="noopener noreferrer"
      tabIndex={duplicate ? -1 : 0}>
      {Logo && <Logo size={30} aria-hidden="true" />}
      <span>{label}</span>
      <ArrowUpRight size={22} aria-hidden="true" />
    </a>
  })
}

function Marquee() {
  if (release.links.length === 1) return <div className="marquee single-link" role="region" aria-label={platformTitle}>
    <Platforms />
  </div>
  const copies = Math.max(1, Math.ceil(7 / release.links.length))
  return <div className="marquee" role="region" aria-label={platformTitle}>
    <div className="belt">
      {[0,1].map(k => <div key={k} className="reel" aria-hidden={k === 1}>
        {Array.from({ length: copies }, (_, i) =>
          <Platforms key={i} duplicate={!!(i || k)} />)}
      </div>)}
    </div>
  </div>
}

function SharePanel() {
  const url = location.href.split('#')[0]
  const input = useRef(null)
  const [status, setStatus] = useState('')
  async function copy() {
    try {
      await navigator.clipboard.writeText(url)
      setStatus('Copied')
    } catch {
      input.current.select()
      setStatus('Select and copy the link above')
    }
  }
  return <>
    <p>{release.title} — {release.artist}</p>
    <input ref={input} type="text" readOnly value={url} aria-label="Release link"
      onFocus={e => e.target.select()} />
    <GlassButton tone="accent" className="copy" onClick={copy} aria-live="polite">
      {status === 'Copied' ? <Check /> : <Copy />} {status === 'Copied' ? 'Copied' : 'Copy link'}
    </GlassButton>
    {status && status !== 'Copied' && <span role="status">{status}</span>}
  </>
}

function Panel({ title, close, children }) {
  useDialogScrollLock()
  const ref = useRef(null)
  useEffect(() => {
    const dialog = ref.current
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return <dialog data-lenis-prevent="" className={title === 'Trailer' ? 'cinema' : title === 'Share release' ? 'share-panel' : ''} ref={ref}
    aria-labelledby="panel-title" onCancel={close} onClick={e => {
      if (e.target === e.currentTarget) close()
    }}>
    <div className="inside">
      <div className="panel-heading">
        <h2 id="panel-title">{title}</h2>
        <GlassButton size="icon" aria-label="Close" onClick={close}><X /></GlassButton>
      </div>
      {children}
    </div>
  </dialog>
}

function Credits() {
  return <section className="details" id="credits" aria-labelledby="credits-heading">
    <div>
      <div className="minor">{film ? 'Short film' : 'Single'} · {formattedDate}</div>
      <h2>{release.title}</h2>
      <p>{release.description}</p>
    </div>
    <div>
      <h2 className="minor" id="credits-heading">Credits</h2>
      <dl>
        {release.credits.map(({role, name, url}) => <div key={role + name}>
          <dt>{role}</dt>
          <dd>{url ? <a target="_blank" rel="noopener noreferrer" href={url}>
            {name} <ArrowUpRight size={17} />
          </a> : name}</dd>
        </div>)}
      </dl>
    </div>
  </section>
}

function App() {
  const navigate = useSectionNavigation()
  const audio = useRef(null)
  const [panel, setPanel] = useState('')
  const [selected, setSelected] = useState(null)
  const [motion, setMotion] = useState(!reduced.matches)
  const [compact, setCompact] = useState(false)
  const [active, setActive] = useState('release')
  const close = () => setPanel('')
  useEffect(() => {
    function onChange() { setMotion(!reduced.matches) }
    function scroll() {
      setCompact(window.scrollY > 64)
      const atBottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2
      const threshold = window.innerHeight * .42
      const current = sections.findLast(([id]) => document.getElementById(id).getBoundingClientRect().top <= threshold)
      setActive(atBottom ? 'credits' : current?.[0] || 'release')
    }
    scroll()
    reduced.addEventListener('change', onChange)
    window.addEventListener('scroll', scroll, {passive:true})
    window.addEventListener('resize', scroll)
    return () => {
      reduced.removeEventListener('change', onChange)
      window.removeEventListener('scroll', scroll)
      window.removeEventListener('resize', scroll)
    }
  }, [])
  async function share() {
    if (navigator.share && location.protocol !== 'file:' && matchMedia('(pointer: coarse)').matches) {
      try {
        await navigator.share({title: document.title, url: location.href.split('#')[0]})
        return
      } catch (err) {
        if (err.name === 'AbortError') return
      }
    }
    setPanel('Share release')
  }
  function navLink([id, label]) {
    return <a key={id} href={'#' + id} onClick={close} aria-current={active === id ? 'location' : undefined}>{label}</a>
  }
  const primarySections = sections.filter(([id]) => id !== 'faq' && id !== 'credits')
  const platforms = release.links.length === 1
    ? <GlassLink className="platform-button" target="_blank" rel="noopener noreferrer" href={release.links[0].url}>
      {release.links[0].label} <ArrowUpRight size={17} />
    </GlassLink>
    : <GlassButton className="platform-button" onClick={() => setPanel(platformTitle)} aria-haspopup="dialog">
    {platformTitle} <ChevronDown size={17} />
  </GlassButton>
  return <ReleasePage motion={motion} onClick={navigate}>
    {motion && <ReactLenis root options={{ lerp: .12 }} />}
    <Cursor enabled={motion && !panel} />
    <header className={compact ? 'compact' : ''}>
      <Brand />
      <nav aria-label="Main">
        {primarySections.map(([id, label]) => navLink([id, id === 'notes' ? 'Notes' : id === 'events' ? 'Tickets' : label]))}
        <button aria-label="More sections" onClick={() => setPanel('Menu')} aria-haspopup="dialog"><Ellipsis size={19}/></button>
      </nav>
      <div className="actions">
        <GlassButton size="icon" className="share" onClick={share} aria-label="Share release" title="Share release">
          <Share size={18} />
        </GlassButton>
        <GlassButton size="icon" className="mobile" aria-label="Menu" aria-haspopup="dialog"
          onClick={() => setPanel('Menu')}><Menu /></GlassButton>
      </div>
    </header>
    <main>
      <section id="release" aria-label="Release">
        <div className={release.cover ? 'hero' : 'hero showcase'}>
          <div className={release.cover ? 'center with-art' : 'center'}>
            {release.cover && <Sleeve audio={audio} motion={motion} />}
            <div className="record-info">
              <h1 className="enter" style={{'--length': Math.min(8, Math.max(4, release.title.length))}}>
                {release.title}
              </h1>
              <p className="artist enter">{release.artist}</p>
              <div className="release-actions enter">
                {film ? <Trailer onOpen={() => setPanel('Trailer')} /> : <AudioPlayer audio={audio} />}
                {platforms}
              </div>
            </div>
          </div>
          {!release.cover && <RecordArt />}
          <div className="utilities">
            <button className="press" aria-pressed={motion} aria-label="Motion" title={motion ? 'Turn motion off' : 'Turn motion on'} onClick={() => setMotion(!motion)}>
              <Orbit size={20} />
            </button>
            <a href={'#' + sections[1][0]} aria-label="Explore"><ArrowDown size={21} /></a>
          </div>
        </div>
        <Marquee />
      </section>
      {release.notes && <Notes audio={audio} motion={motion} />}
      <AlbumPicks motion={motion} />
      {iris && <IrisScroll className="release-iris" text={iris.text} at={iris.at} image={iris.image}
        length={iris.length} ground="transparent" ink="var(--accent)" weight={500} motion={motion}>
        <div className="iris-caption">
          <h2 className="headline">{iris.title || release.title}</h2>
          {iris.caption && <p>{iris.caption}</p>}
          {hasGallery && <GlassLink href="#gallery" tone="accent" className="primary">View gallery <ArrowDown size={17} /></GlassLink>}
        </div>
      </IrisScroll>}
      {hasGallery && <Gallery motion={motion} audio={audio} />}
      {hasEvents && <Events open={event => { setSelected(event); setPanel('Tickets') }} />}
      {!!release.faq?.length && <Questions />}
      <Credits />
    </main>
    {!film && <MiniPlayer audio={audio} />}
    <footer>
      <span>© {date.getUTCFullYear()} {release.artist}</span>
      <a href="#release">Back to top <ArrowUp size={16}/></a>
    </footer>
    {panel && <Panel title={panel} close={close}>
      {panel === 'Menu' && <nav aria-label="All sections">{sections.map(navLink)}{platforms}</nav>}
      {panel === 'Tickets' && <Checkout event={selected} close={close} />}
      {panel === platformTitle && <div className="platforms"><Platforms /></div>}
      {panel === 'Share release' && <SharePanel />}
      {panel === 'Trailer' && <FilmPlayer />}
    </Panel>}
  </ReleasePage>
}

createRoot(document.getElementById('root')).render(<App />)
