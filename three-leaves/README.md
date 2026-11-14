# Three Leaves — cinematic concept walkthrough

The Google Flow film is the visual experience. React, TypeScript, Vite and GSAP ScrollTrigger drive a pinned HTML video; no Three.js canvas or provisional models load in the application.

## Run

```sh
npm install
npm run dev
```

Production: `npm run build` produces `dist/`. Serve it through HTTP with MP4 byte-range support. `node validation.mjs` runs browser checks using installed Edge against port 5173.

## Film and soundtrack

- `public/videos/three-leaves-flow-walkthrough.mp4`: unchanged supplied master, SHA-256 `2FAAEB3E39A00204481E87473A5708A017794BA48FB5B5C9F528E80FDFABBB2C`.
- Master: 12,961,527 bytes; 24.04-second container; 1280 × 720, 16:9, H.264 High, 24 fps. AAC LC stereo at 48 kHz, approximately 128 kbps.
- `three-leaves-flow-web.mp4`: 17,140,185-byte visual-only derivative, 24 seconds (576 frames), original resolution and frame rate. H.264 CRF 17, GOP 6, faststart. The master has keyframes at 0, 9.333 and 16.875 seconds; the derivative places one every 0.25 seconds to reduce random-seek decode work. No frames are intentionally removed or reordered.
- `three-leaves-flow-soundtrack.m4a`: original AAC stream copied without re-encoding. Plays independently only after Sound on; fades in/out, loops, and pauses when the tab is hidden. It does not follow video seeks. No replacement music.
- `three-leaves-flow-poster.jpg`: first frame of the supplied film, displayed with a charcoal loading treatment.

The screen recording is reference only. Frame contact sheets and keyframe inspection are in `references/flow/`.

## Interaction and routes

Metadata must load before pinning and scroll mapping initialize. Scroll progress maps to the visual track, with time-based interpolation and source-frame quantization. Only one seek runs at a time; the latest target supersedes intermediate targets. Animation work sleeps after reaching the target. Forward and reverse scrolling, chapter buttons and the keyboard-accessible range control all use the same scroll position. There is no visual autoplay. Reduced-motion preferences disable interpolation.

The video uses `object-fit: contain`; letterboxing preserves all architecture on portrait and wide screens. Header and chapter controls sit outside the video. Loading, delayed-seek and retry states use dark surfaces.

`src/routes.ts` is the route registry. Only **Featured concept walkthrough** is exposed. No floor number, apartment configuration or availability is asserted. Add routes only with their own verified or explicitly conceptual footage and chapter timings. Chapters were checked against the supplied frames: exterior 0s, separation 4.5s, living/dining 9.4s, kitchen 17.1s, bedroom 19.5s, balcony 23s.

The earlier Blender models and source files remain available for archival use; they are not imported into the active experience.

## Validation

`validation.mjs` checks loaded metadata, no 3D canvas, one route, forward/reverse seeks, endpoint handling, held frames, chapter navigation, keyboard progress, explicit audio start and fades, independent audio during reverse seeks, desktop/mobile layouts, simulated video failure and retry, and delayed loading/poster state. Results and screenshots are saved in ignored `validation/`.

Browser automation verifies playback state and volume ramps, not speaker output. Device testing is emulated Edge viewports, not physical iOS/Safari. Performance depends on the device and network. The web derivative is larger than the master to trade transfer size for faster seeking.

Reproduce media preparation with FFmpeg:

```sh
ffmpeg -i public/videos/three-leaves-flow-walkthrough.mp4 -map 0:v:0 -c:v libx264 -preset slow -crf 17 -g 6 -keyint_min 6 -sc_threshold 0 -an -movflags +faststart public/videos/three-leaves-flow-web.mp4
ffmpeg -i public/videos/three-leaves-flow-walkthrough.mp4 -vn -c:a copy public/videos/three-leaves-flow-soundtrack.m4a
ffmpeg -i public/videos/three-leaves-flow-walkthrough.mp4 -frames:v 1 -q:v 2 public/videos/three-leaves-flow-poster.jpg
```
