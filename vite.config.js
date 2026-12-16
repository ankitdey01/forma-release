import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { readFileSync, existsSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { resolve } from 'node:path'

function getRelease() {
  const item = JSON.parse(readFileSync('release.json', 'utf8'))
  if (!['single', 'film'].includes(item.type) || !item.title || !item.artist || !item.studio ||
      !item.media || !item.links?.length || !item.credits?.length || !Number.isFinite(Date.parse(item.date)))
    throw new Error('Check release.json. Set studio, title, artist, date, type (single or film), media, credits and links.')
  if (!/^https?:\/\//.test(item.media) && !existsSync(resolve('public', item.media)))
    throw new Error('Add the release media to public/ or update media in release.json.')
  if (item.albums != null && (!Array.isArray(item.albums) || item.albums.some(album =>
    !album?.title || !album.artist || !album.src || !/^https:\/\//.test(album.url))))
    throw new Error('Each album in release.json needs a title, artist, src and HTTPS url.')
  for (const src of [item.artwork, ...(item.albums || []).map(album => album.src)]) {
    if (src && !/^https?:\/\//.test(src) && !existsSync(resolve('public', src)))
      throw new Error(`Missing artwork. Add public/${src} or edit release.json.`)
  }
  const moments = item.notes?.moments
  if (moments?.length) {
    const illustrated = moments.every(moment => moment.src && moment.alt)
    for (const [index, moment] of moments.entries()) {
      if (!moment.title || (item.type === 'single' && (!Number.isFinite(moment.seconds) ||
          moment.seconds < 0 || (index > 0 && moment.seconds <= moments[index - 1].seconds))))
        throw new Error('Set a title on every notes.moments entry and use increasing, nonnegative seconds for audio.')
      if (illustrated && !/^https?:\/\//.test(moment.src) && !existsSync(resolve('public', moment.src)))
        throw new Error(`Missing carousel photo. Add public/${moment.src} or edit notes.moments in release.json.`)
    }
  }
  if (item.iris != null) {
    const { text, image, length = 2, at = 0 } = item.iris
    if (![text, image?.src, image?.alt].every(value => typeof value === 'string' && value.trim()) ||
        !Number.isFinite(length) || length < 0 || !Number.isInteger(at) || at < 0)
      throw new Error('Check iris in release.json. Provide text, image.src and image.alt. Use a nonnegative length and a whole number for at.')
    if (!/^https?:\/\//.test(image.src) && !existsSync(resolve('public', image.src)))
      throw new Error('Add the iris photo to public/ or update iris.image.src in release.json.')
  }
  if (item.palette != null && (!Array.isArray(item.palette) || item.palette.length !== 3 ||
      !item.palette.every(color => /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(color))))
    throw new Error('Set palette in release.json to three hex colors, for example ["#040d2b", "#f5faff", "#fff9ef"].')
  if (item.events?.dates?.length) {
    const { dates, title, currency, duration } = item.events
    if (!title || !Number.isFinite(duration) || duration <= 0 || !/^[A-Z]{3}$/.test(currency) ||
        !Array.isArray(dates) || dates.some(show => !show.city || !show.venue || !show.zone ||
          !Number.isFinite(show.price) || show.price < 0 || !Number.isFinite(Date.parse(show.start)) ||
          !/(Z|[+-]\d{2}:\d{2})$/.test(show.start)))
      throw new Error('Check events in release.json. Use a title, currency, duration in minutes and complete show details with a timezone offset.')
    for (const show of dates) new Intl.DateTimeFormat('en', { timeZone: show.zone })
  }
  return item
}

// Analyze local audio once, without shipping an audio decoder or downloading it on page load.
function peaks(item) {
  if (item.type !== 'single' || /^https?:/.test(item.media)) return []
  const path = resolve('public', item.media)
  const sha256 = createHash('sha256').update(readFileSync(path)).digest('hex')
  if (existsSync('waveform.json')) {
    const saved = JSON.parse(readFileSync('waveform.json', 'utf8'))
    if (saved.sha256 === sha256) return saved.bars
  }
  let bars
  try {
    const samples = execFileSync('ffmpeg', [
      '-v', 'error', '-i', path, '-vn', '-ac', '1',
      '-ar', '4000', '-f', 's16le', 'pipe:1',
    ], { maxBuffer: 64 * 1024 * 1024, windowsHide: true })
    const pcm = new Int16Array(samples.buffer, samples.byteOffset, samples.length / 2)
    const bins = 144
    const values = Array.from({ length: bins }, (_, k) => {
      // Sample a 40 ms window per bar to preserve the attack of individual notes.
      const start = Math.floor((k + .5) * pcm.length / bins)
      const end = Math.min(pcm.length, start + 160)
      let power = 0
      for (let i = start; i < end; i++) power += pcm[i] ** 2
      return Math.sqrt(power / (end - start))
    })
    const max = Math.max(...values)
    bars = values.map(n => Math.round(100 * (n / (max || 1)) ** .78))
  } catch {
    console.warn('Install FFmpeg for a waveform. Using a linear seek bar.')
    return []
  }
  try {
    writeFileSync('waveform.json', JSON.stringify({ sha256, bars }) + '\n')
  } catch {
    console.warn('The waveform is ready, but could not be saved for future builds.')
  }
  return bars
}

export default defineConfig({
  base: './',
  resolve: { alias: { '@': resolve('.') } },
  plugins: [
    react(),
    tailwindcss(),
    {
      name: 'release',
      generateBundle() {
        const notices = ['components/ui/animate-ui.LICENSE.md', 'src/stage/LICENSE']
        this.emitFile({
          type: 'asset',
          fileName: 'third-party-notices.txt',
          source: notices.map(path => readFileSync(path, 'utf8')).join('\n\n'),
        })
      },
      async handleHotUpdate({ file, server }) {
        if (resolve(file) === resolve('release.json') ||
            (resolve(file).startsWith(resolve('public')) && resolve(file) === resolve('public', getRelease().media))) {
          await server.restart()
          return []
        }
      },
      resolveId(id) {
        if (id === 'virtual:waveform') return '\0waveform'
      },
      load(id) {
        if (id === '\0waveform') return 'export default ' + JSON.stringify(peaks(getRelease()))
      },
      transformIndexHtml(html) {
        const data = getRelease()
        const name = [data.title, data.artist, data.studio].join(' — ')
        const type = data.type === 'film' ? 'video.movie' : 'music.song'
        const description = data.description || name
        const tags = [{ name: 'theme-color', content: data.palette?.[0] || '#040d2b' },
          { name: 'description', content: description },
          { property: 'og:title', content: name }, { property: 'og:type', content: type },
          { property: 'og:description', content: description }]
        const title = name.replaceAll('&', '&amp;').replaceAll('<', '&lt;')
        return {
          html: html.replace('<title>Release</title>', () => '<title>' + title + '</title>'),
          tags: tags.map(attrs => ({ tag: 'meta', attrs, injectTo: 'head' })),
        }
      },
    },
  ],
})
