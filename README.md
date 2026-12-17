<div align="center">

# Forma

**A one-page release site for a single or a short film.**

[![Vite 8](https://img.shields.io/badge/Vite-8-6945d6?logo=vite&logoColor=white)](vite.config.js)
[![React 19](https://img.shields.io/badge/React-19-182738?logo=react)](package.json)
[![Tailwind CSS 4](https://img.shields.io/badge/Tailwind_CSS-4-075985?logo=tailwindcss&logoColor=white)](src/styles.css)

[Run locally](#run-locally) · [Make it yours](#make-it-yours) · [Film example](CUSTOMIZING.md#short-film-example) · [Publish](#publish)

![Dawn by Sappheiros in Forma, with a vinyl record, album covers and a centered player over navy contour lines](.github/dawn.jpg)

</div>

Start with **Dawn** by Sappheiros. Press **Play track**, scroll to the liner notes and choose **A wider horizon** to jump to 1:24. The track keeps playing as you browse the gallery.

<p align="center">
  <img src=".github/seek.gif" width="528" alt="Seeking through Dawn at 0:21, 1:24 and 2:24 using the waveform">
</p>

## Run locally

Use **Node.js 22.12+ or 24**. The sample includes its audio, artwork, fonts and waveform.

```sh
git clone https://github.com/ankitdey01/forma-release.git
cd forma-release
npm ci
npm run dev
```

Open the local URL printed by Vite. The **Motion** switch pauses the contours and record. Visitors who prefer reduced motion get a still cover.

## Make it yours

1. Put your MP3 or MP4 in [public/](public/). A direct HTTPS media URL with byte-range support also works.
2. Edit [release.json](release.json). Replace the sample studio, title, artist or filmmaker, date (`YYYY-MM-DD`) and description. Include at least one link and one credit.
3. Choose a format below. Use filenames relative to `public/`. Put platform pages such as YouTube in `links`.

| | Single | Short film |
| --- | --- | --- |
| `type` | `"single"` | `"film"` |
| `media` | `"track.mp3"` | `"trailer.mp4"` |
| Optional extras | Square `artwork` for the record label and timed liner notes | WebVTT `captions` and illustrated stills |
| Starting point | [Dawn configuration](release.json) | [Complete film JSON](CUSTOMIZING.md#short-film-example) |

> [!TIP]
> For a new local track, install FFmpeg on your PATH and run Vite. Commit the generated [waveform.json](waveform.json) so your host can build without FFmpeg. Remote audio or a missing waveform falls back to a standard seek bar.

### Choose what appears on the page

Remove sample sections you don’t need. Forma updates the navigation when you omit `notes`, `events`, `gallery` or `faq`.

| To change… | Edit in `release.json` |
| --- | --- |
| Colors and hero | [`palette`](CUSTOMIZING.md#background-and-ui-setup) sets background, text and accent. Omit `cover` for the centered player. |
| Liner notes | [`notes.moments`](CUSTOMIZING.md#optional-sections) takes increasing timestamps in seconds for audio. Give every moment a photo and alt text for a carousel. |
| Photo reveal | [`iris`](components/ui/iris-scroll.tsx) reveals a photo as the visitor scrolls. |
| Artwork | Set [`gallery`](CUSTOMIZING.md#gallery) to `"albums"` to reuse the covers, or supply illustrated scenes with optional audio cues. |

> [!WARNING]
> The sample events and checkout are fictional. For real ticket sales, remove `events` and add your ticketing provider to `links`.

<details>
<summary><strong>Working on the UI?</strong></summary>

- [Cover.jsx](src/Cover.jsx) controls contour density, drift and pointer response. It uses WebGL with a 2D fallback.
- [Player.jsx](src/Player.jsx) handles audio controls and the film trailer.
- [Scene.jsx](src/Scene.jsx) draws the gallery illustrations.
- [Shared components](components/ui/) include glass buttons, the iris reveal and the cover carousel. See the [porting guide](CUSTOMIZING.md#porting-to-a-fresh-vite-react-project) to reuse them in another Vite project.

</details>

## Publish

Remove unused files from `public/` first. Vite copies the entire folder into the build.

```sh
npm run typecheck
npm run build
npm run preview
```

Check the title at phone width, try playback and test your outbound links. Deploy **`dist/`** to a static host. Give each release its own URL so older links keep working. The Share button uses the current page URL.

## Credits

[Dawn](https://sappheiros.bandcamp.com/track/dawn) by [Sappheiros](https://open.spotify.com/artist/5ZVHXQZAIn9WJXvy6qn9K0), provided by [BreakingCopyright](https://breakingcopyright.com/song/sappheiros-dawn) under [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). Keep the attribution visible if you retain the unchanged MP3.

The sample uses [photography by Yazid N](https://unsplash.com/photos/dancer-in-long-exposure-light-trails-kzKXu82wqY4) and [album covers from Apple Music](CUSTOMIZING.md#optional-sections). Check artwork permissions or replace the covers before publishing. The project includes adaptations of [Animate UI Topography](components/ui/animate-ui.LICENSE.md) and [Stageshow](src/stage/LICENSE).
