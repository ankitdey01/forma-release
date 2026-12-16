import { useEffect, useState } from 'react'
import { TopographyBackground } from '@/components/ui/backgrounds-topography'
import release from '../release.json'
import { Artwork } from './Scene'

const [navy, text, accent] = release.palette || ['#040d2b', '#f5faff', '#fff9ef']
const contours = ['#36ffe5', accent, '#ff67db']
const palette = {
  '--sky': navy, '--ink': text, '--accent': accent,
  '--aqua': contours[0], '--pink': contours[2],
}

function usePlaying(audio) {
  const [playing, setPlaying] = useState(false)
  useEffect(() => {
    const track = audio.current
    if (!track) return
    function update() { setPlaying(!track.paused) }
    track.addEventListener('play', update)
    track.addEventListener('pause', update)
    return () => {
      track.removeEventListener('play', update)
      track.removeEventListener('pause', update)
    }
  }, [audio])
  return playing
}

export function RecordArt() {
  const photos = release.notes?.moments?.filter(item => item.src && item.alt) || []
  const film = release.type === 'film'
  const albums = !film && release.albums?.length >= 2 ? release.albums.slice(0, 2) : null
  const still = release.iris?.image || photos[0]
  return <div className="hero-art">
    {albums ? <div className="outtakes album-covers">
      {albums.map(album => <a href={album.url} key={album.url} target="_blank" rel="noopener noreferrer"
        title={album.title + ' — ' + album.artist}>
        <img src={album.src} alt={album.title + ' by ' + album.artist} />
      </a>)}
    </div> : photos.length > 1 && <div className="outtakes" aria-hidden="true">
      <img src={photos[0].src} alt="" />
      <img src={photos[1].src} alt="" />
    </div>}
    {film ?
      <div className="hero-still">
        {still ? <img src={still.src} alt={still.alt} /> : <Artwork scene="sunrise" lit />}
      </div> :
      <div className="hero-disc" role="img" aria-label={release.title + ' vinyl record'}>
        <div className="disc-label">
          {release.artwork ? <img src={release.artwork} alt="" /> : <Artwork scene={release.gallery?.[0]?.scene || 'sunrise'} lit />}
        </div>
      </div>}
  </div>
}

export function Sleeve({ audio, motion }) {
  const film = release.type === 'film'
  const playing = usePlaying(audio)

  return <div className={'edition enter' + (film ? ' poster' : '')} role="img"
    aria-label={release.title + (film ? ' film poster' : ' record sleeve and vinyl')}>
    {!film && <div className="vinyl" data-spin={playing && motion}>
      <div className="label"><span>{release.studio}</span><i />{release.date.slice(0,4)}</div>
    </div>}
    <div className="sleeve">
      <Artwork scene={release.cover || 'sunrise'} lit />
      <div className="print-title" style={{fontSize: Math.max(3, Math.min(14, (film ? 164 : 106) / release.title.length)) + 'cqw'}}>{release.title}</div>
      <div className="print-artist">{release.artist}</div>
    </div>
  </div>
}

export function ReleasePage({ motion, children, onClick }) {
  return <TopographyBackground fixed className="page" style={palette} data-motion={motion}
    onClick={onClick} lineGradient={contours}
    levels={21} scale={1.38} speed={.55} peak={.64} paused={!motion}>
    {children}
  </TopographyBackground>
}
