# Customizing Forma

[Back to the README](README.md) · [Release settings](#change-the-release) · [Optional sections](#optional-sections) · [Gallery](#gallery) · [Film example](#short-film-example)

## Run locally

Use Node 22.12+ or Node 24. Run `npm ci` and `npm run dev`. The sample waveform is included. For a new local track, Vite uses FFmpeg on your PATH to update `waveform.json` automatically. Include this small file with the project so your hosting provider can build without FFmpeg. For remote audio or a track without a matching waveform or FFmpeg, the player uses a standard progress bar.

## Background and UI setup

The whole site uses the `palette` in `release.json`. The three colors set the background, text and primary accent in that order. The defaults are navy `#040d2b`, ice white `#f5faff` and warm ivory `#fff9ef`. Keep the first color dark and the other two bright for readability. The cyan and pink highlights come from `src/Cover.jsx`. The gallery artwork has its own scene colors in `src/Scene.jsx`.

The page shares one fixed, viewport-sized contour canvas from the hero through the footer. In `src/Cover.jsx`, `levels` controls contour density, `scale` sets the size of the hills, `speed` controls drift and `peak` sets the pointer response. The Motion switch pauses the background and record. Reduced motion gives visitors a still cover. The canvas uses WebGL when available and falls back to 2D.

TypeScript, Tailwind CSS and shadcn paths are configured. Run `npm run typecheck` and `npm run build` to verify changes. The shared folder `components/ui/` keeps shadcn installs and imports like `@/components/ui/backgrounds-topography` in sync. The alias `@` resolves to the project root. See `components.json` for paths, `lib/utils.ts` for the class helper and `src/styles.css` for global styles. This page loads Tailwind's theme and utilities separately to preserve the existing resets.

Import `GlassButton` for actions and `GlassLink` for destinations or downloads from `@/components/ui/glass-button`. Both use the release palette, accept `size` values of `sm`, `default`, `lg` or `icon`, and take `tone="accent"` for primary actions. Give icon-only controls an accessible name. The shared styles live in `components/ui/glass-button.css` and the examples in `components/ui/glass-button/demo.tsx`.

The background adapts [Animate UI Topography](https://animate-ui.com/docs/components/backgrounds/topography). See `components/demo.tsx` for the standalone example and `components/ui/animate-ui.LICENSE.md` for the license.

### Porting to a fresh Vite React project

1. Install the tooling with `npm install -D typescript @types/react @types/react-dom @types/node tailwindcss @tailwindcss/vite`. Install the component dependencies with `npm install cn motion @animate-ui/react`.
2. Register `tailwindcss()` in Vite's plugins and add `@import "tailwindcss";` to the global stylesheet. Match the TypeScript paths and Vite alias in this project.
3. On the new project, run `npx shadcn@latest init` using the [shadcn Vite guide](https://ui.shadcn.com/docs/installation/vite). Set the UI alias to `@/components/ui` and copy the component and its license there. This project already has a shadcn configuration, so skip initialization here.

## Change the release

1. Put a browser-playable MP3 or MP4 in `public/`. Remove unused media from this folder before publishing, since Vite copies everything inside it.
2. Edit **release.json**. Set `type` to `single` or `film`. Set `media` to the file name relative to `public/`, such as `next.mp3`, or a direct HTTPS media URL. Hosted media should support byte ranges. YouTube and other platform pages go in `links`.
3. Replace the studio name, title, artist (or filmmaker), release date (YYYY-MM-DD), description, links and credits. Include at least one link and credit. Each credit URL is optional. The artist, year and description also feed the footer or sharing metadata. Leave out `cover` for a centered title and player over the animated contours. To show a separate record sleeve or film poster, set `cover` to a gallery scene name such as `"sunrise"`. Remove or replace the example notes, events, questions and gallery when changing releases.
4. Run `npm run build` and `npm run preview`. Publish the contents of `dist/` at a new URL for each release to keep older links working. Share uses the page's current URL.

Set `artwork` to a square cover file in `public/` for the vinyl label. With no artwork, the label uses the first gallery scene or sunrise. The centered hero shows the first two album covers when available, then falls back to illustrated moments. A film uses the iris photo or the first illustrated moment as its still. The waveform and volume control appear when playback starts. The player reads duration from the file. For long titles, check the wrapping at a phone width. Use the exact labels Spotify, Apple Music, SoundCloud, YouTube and Bandcamp for built-in platform icons. Other names work as text links.

### Optional sections

- Add `notes` with a `title` and `body`. For audio, list `moments` in ascending order with a title and a start time in seconds. Playback continues while visitors explore. A compact pause button brings the track controls within reach when the main player scrolls away.
- Add `src` and descriptive `alt` text to **every** entry in `notes.moments` for a Coverflow carousel. Use square photos from `public/` or direct HTTPS URLs. For example, `{ "title": "Opening notes", "seconds": 0, "src": "albums/dawn.jpg", "alt": "Orange sky reflected in a lake at dusk" }`. Visitors can drag, tap a side photo or use arrow keys. Selecting a photo leaves playback alone until they tap the centered photo, press Enter or choose Play. Omit the photos for a compact audio cue list. For a film, supply illustrated moments without `seconds` to show stills.
- Use `iris` for a scroll-driven photo reveal between the notes and gallery. Set `text` to a short line, `image.src` to a file name relative to `public/` or an HTTPS URL, and `image.alt` to a description. The circle appears before word `at` (counting from zero, defaulting to the last word). Set `length` in screen heights, normally 2. A length of 0, Motion Off or reduced motion shows the photo immediately. Edit `title` and `caption` for the final frame. Remove `iris` to skip the section.
- Add question and answer pairs to `faq`. Omitting `notes`, `events`, `gallery` or `faq` also removes the corresponding navigation link.
- The sample `events` are fictional. Set a program title, description, three-letter currency code, duration in minutes and a list of dates. For each show use an ISO time with UTC offset, matching IANA time zone, city, venue and price in major currency units. Past events stop accepting demo orders.

**Demo checkout only.** Pick 1–6 tickets, review the total and simulate payment with the fixed test card. No card data is collected or transmitted. Visitors can save a text pass and a calendar entry. Reopen a pass from its event to remove it. One pass per show is kept in local storage on this browser, or just in memory when storage is blocked. For actual ticket sales, omit `events` and include a link to your ticketing provider in `links`.

The sample photo is by [Yazid N on Unsplash](https://unsplash.com/photos/dancer-in-long-exposure-light-trails-kzKXu82wqY4). Update the Photography credit when changing the shot. The reusable component lives in `components/ui/iris-scroll.tsx`. Its standalone example in `components/ui/iris-scroll/demo.tsx` uses remote demo assets. The release serves its own photo and fonts locally.

The carousel component is in `components/ui/coverflow-carousel.tsx` and its standalone demo is in `components/ui/coverflow-carousel/demo.tsx`. The optional `albums` list powers the On rotation carousel. Each entry takes a `title`, `artist`, a square `src` and an HTTPS `url`. Reorder the list to change the two hero covers. Removing the list leaves the main player and timestamps intact.

The sample uses artwork from Apple Music for [Dawn by Sappheiros](https://music.apple.com/us/album/dawn-single/1454017948), [Gunkali by Kaavish](https://music.apple.com/us/album/gunkali-original-score/1575202456), [Rockstar by A.R. Rahman](https://music.apple.com/us/album/rockstar-original-motion-picture-soundtrack/1123241840), [Suno by Bayaan](https://music.apple.com/us/album/suno/1498390969), [Nautanki by Hasan Raheem](https://music.apple.com/us/album/nautanki/1785827693), [Aalas Ka Pedh by The Local Train](https://music.apple.com/us/album/aalas-ka-pedh/1710464344). The covers are stored in `public/albums/`. Confirm artwork permissions before publishing or replace them with your own licensed covers.

### Gallery

Set `gallery` to `"albums"` to reuse the release artwork and the covers in `albums`. The viewer plays the featured track and links other covers to their own releases. No separate gallery image files are required.

The optional `gallery` list in `release.json` controls the artwork and its reading order. Each item needs a short title and one of the five built-in scene names. Choose `sunrise`, `helix`, `tides`, `bloom` or `eclipse`. The browser draws these scenes without image files. Remove the list or set it to `[]` to hide the gallery and its navigation.

For a song, set `seconds` to a moment within the new audio file. For example, `{ "title": "Resonance", "scene": "helix", "seconds": 29 }` lets listeners start at 0:29. Leave out `seconds` for a visual-only scene. Film mode ignores song timings. Opening or browsing artwork leaves the existing player alone. The viewer supports swipes, arrow keys and Escape.

The staging runtime in `src/stage/` is adapted from the MIT-licensed Stageshow kit. Its license is included in that folder.

### Short film example

Replace release.json with your own version of the following. Change all example addresses and add the trailer file. The captions object is optional and accepts a WebVTT track.

```json
{
  "studio": "Forma",
  "title": "Low Tide",
  "artist": "Mira Vale",
  "date": "2026-11-18",
  "type": "film",
  "media": "trailer.mp4",
  "captions": { "src": "trailer.en.vtt", "language": "en", "label": "English" },
  "palette": ["#040d2b", "#f5faff", "#fff9ef"],
  "description": "A lighthouse keeper hears a voice at low tide.",
  "links": [
    { "label": "Watch film", "url": "https://example.com/low-tide" }
  ],
  "credits": [
    { "role": "Director", "name": "Mira Vale" },
    { "role": "Sound", "name": "Arun Lee" }
  ]
}
```

## Sample audio credit

[Dawn](https://sappheiros.bandcamp.com/track/dawn) by [Sappheiros](https://open.spotify.com/artist/5ZVHXQZAIn9WJXvy6qn9K0), provided by [BreakingCopyright](https://breakingcopyright.com/song/sappheiros-dawn) under [Creative Commons Attribution 3.0](https://creativecommons.org/licenses/by/3.0/). The downloaded MP3 is unchanged. Keep attribution visible if you retain the sample. The example is an independent template demonstration.
