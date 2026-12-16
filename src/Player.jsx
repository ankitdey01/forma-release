import { useEffect, useState } from 'react'
import { Play, Pause, Volume2, VolumeX, RotateCw } from 'lucide-react'
import peaks from 'virtual:waveform'
import { GlassButton } from '@/components/ui/glass-button'
import release from '../release.json'

export const time = n => Math.floor(n / 60) + ':' + String(Math.floor(n % 60)).padStart(2, '0')

const bars = peaks.map((value, i) => <i key={i} style={{ height: Math.max(6, value) + '%' }} />)

export function AudioPlayer({ audio }) {
  const [playing, setPlaying] = useState(false)
  const [started, setStarted] = useState(false)
  const [muted, setMuted] = useState(false)
  const [duration, setDuration] = useState(0)
  const [position, setPosition] = useState(0)
  const [error, setError] = useState(false)
  const [waiting, setWaiting] = useState(false)

  async function toggle() {
    const el = audio.current
    if (error) {
      setError(false)
      el.load()
    }
    if (!el.paused) return el.pause()
    try {
      await el.play()
    } catch (err) {
      if (err.name !== 'AbortError') setError(true)
    }
  }

  useEffect(() => {
    function shortcut(e) {
      if (e.code === 'Space' && e.target === document.body && !e.repeat) {
        e.preventDefault()
        audio.current.paused ? audio.current.play().catch(() => setError(true)) : audio.current.pause()
      }
    }
    window.addEventListener('keydown', shortcut)
    return () => window.removeEventListener('keydown', shortcut)
  }, [])

  return <div className="player">
    <audio ref={audio} src={release.media} preload="metadata"
      onDurationChange={e => setDuration(Number.isFinite(e.target.duration) ? e.target.duration : 0)}
      onTimeUpdate={e => setPosition(e.target.currentTime)}
      onPlay={() => { setStarted(true); setPlaying(true) }}
      onPause={() => { setWaiting(false); setPlaying(false) }}
      onWaiting={() => setWaiting(true)}
      onPlaying={() => setWaiting(false)}
      onVolumeChange={e => setMuted(e.target.muted)}
      onError={() => setError(true)}
      onEnded={e => { setStarted(false); setPlaying(false); e.target.currentTime = 0 }} />
    <GlassButton tone="accent" className="play" onClick={toggle}>
      {error ? <RotateCw size={17} /> : <span className="swap" data-alt={playing}>
        <Play size={17} fill="currentColor" />
        <Pause size={17} fill="currentColor" />
      </span>}
      {error ? 'Retry' : playing ? 'Pause' : position > 0 ? 'Resume' : 'Play track'}
    </GlassButton>
    {started && <div className="audio-player">
      <div className="timeline">
        <span className="elapsed">{time(position)}</span>
        <div className="seek" style={{'--progress': (position / (duration || 1)) * 100 + '%'}}>
          <div className={peaks.length ? 'wave' : 'rail'} aria-hidden="true">{bars}</div>
          <div className={peaks.length ? 'wave played' : 'rail played'} aria-hidden="true">{bars}</div>
          <input aria-label="Seek" type="range" min="0" max={duration} step="0.1" value={position}
            aria-valuetext={time(position) + ' of ' + time(duration)} disabled={!duration}
            onChange={e => {
              audio.current.currentTime = e.target.valueAsNumber
              setPosition(e.target.valueAsNumber)
            }} />
        </div>
        <span className="duration">{duration ? time(duration) : '–:––'}</span>
      </div>
      <button type="button" className="sound press" aria-label={muted ? 'Unmute' : 'Mute'}
        onClick={() => { audio.current.muted = !audio.current.muted }}>
        <span className="swap" data-alt={muted}><Volume2 /><VolumeX /></span>
      </button>
    </div>}
    {(error || waiting) && <span role="status" className="player-status">
      {error ? 'Audio unavailable. Press retry to reconnect.' : 'Buffering…'}
    </span>}
  </div>
}

export function Trailer({ onOpen }) {
  return <GlassButton tone="accent" className="trailer" onClick={onOpen}>
    <Play fill="currentColor" size={20} /> Watch trailer
  </GlassButton>
}

export function FilmPlayer() {
  const [failed, setFailed] = useState(false)
  if (failed) return <p>Trailer unavailable. <a href={release.media}>Open video directly</a></p>
  return <video controls autoPlay playsInline src={release.media}
    onError={() => setFailed(true)} aria-label={release.title + ' trailer'}>
    {release.captions && <track kind="captions" src={release.captions.src}
      srcLang={release.captions.language} label={release.captions.label} default />}
  </video>
}
