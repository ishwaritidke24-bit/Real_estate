import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { createRoot } from 'react-dom/client'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { routes } from './routes'
import './style.css'

gsap.registerPlugin(ScrollTrigger)
function App() {
 const [routeId, setRouteId] = useState(routes[0].id)
 const route = routes.find(r => r.id === routeId)!
 const video = useRef<HTMLVideoElement>(null), audio = useRef<HTMLAudioElement>(null)
 const section = useRef<HTMLElement>(null), trigger = useRef<ScrollTrigger | null>(null)
 const [duration, setDuration] = useState(0), [ready, setReady] = useState(false)
 const [error, setError] = useState(false), [busy, setBusy] = useState(false)
 const [progress, setProgress] = useState(0), [sound, setSound] = useState(false), [audioError, setAudioError] = useState(false)
 const fade = useRef<gsap.core.Tween | null>(null), soundWanted = useRef(false)
 // Scroll offsets are rounded to CSS pixels; allow one source frame at boundaries.
 const chapter = route.chapters.reduce((found, item, i) => progress * duration + 1 / route.fps >= item.time ? i : found, 0)
 useEffect(() => {
  if (!duration || error) return
  const el = video.current!
  let target = 0, position = 0, raf = 0, last = 0, waiting: ReturnType<typeof setTimeout> | undefined
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  const end = Math.max(0, duration - 1 / route.fps)
  function tick(now: number) {
   raf = 0
   const dt = last ? Math.min(now - last, 64) : 16
   last = now
   position = reduced ? target : position + (target - position) * (1 - Math.exp(-dt / 110))
   if (Math.abs(target - position) < 1 / route.fps / 2) position = target
   const frame = Math.min(end, Math.round(position * route.fps) / route.fps)
   if (!el.seeking && el.readyState >= 2 && Math.abs(el.currentTime - frame) >= 1 / route.fps / 2) el.currentTime = frame
   if (Math.abs(el.currentTime - target) >= 1 / route.fps || position !== target) raf = requestAnimationFrame(tick)
   else last = 0
  }
  function wake() { if (!raf) raf = requestAnimationFrame(tick) }
  function seekStart() { clearTimeout(waiting); waiting = setTimeout(() => setBusy(true), 250) }
  function seekEnd() { clearTimeout(waiting); setBusy(false); wake() }
  el.addEventListener('seeking', seekStart)
  el.addEventListener('seeked', seekEnd)
  el.addEventListener('canplay', seekEnd)
  trigger.current = ScrollTrigger.create({
   trigger: section.current, pin: true, start: 'top top', end: () => '+=' + Math.max(6000, innerHeight * 9),
   invalidateOnRefresh: true,
   onUpdate: self => { target = self.progress * end; setProgress(self.progress); wake() },
  })
  target = trigger.current.progress * end
  setProgress(trigger.current.progress)
  wake()
  return () => { trigger.current?.kill(); trigger.current = null; cancelAnimationFrame(raf); clearTimeout(waiting); el.removeEventListener('seeking', seekStart); el.removeEventListener('seeked', seekEnd); el.removeEventListener('canplay', seekEnd) }
 }, [duration, error, route])
 useEffect(() => {
  const stop = () => { if (document.hidden) { fade.current?.kill(); audio.current?.pause(); soundWanted.current = false; setSound(false) } }
  document.addEventListener('visibilitychange', stop)
  return () => { document.removeEventListener('visibilitychange', stop); fade.current?.kill() }
 }, [])
 function go(p: number) { const t = trigger.current; if (t) window.scrollTo({ top: t.start + p * (t.end - t.start), behavior: 'instant' }) }
 async function toggleSound() {
  const el = audio.current!
  fade.current?.kill()
  soundWanted.current = !soundWanted.current
  if (!soundWanted.current) {
   setSound(false)
   fade.current = gsap.to(el, { volume: 0, duration: .65, onComplete: () => el.pause() })
   return
  }
  try {
   el.volume = 0
   await el.play()
   if (!soundWanted.current) { el.pause(); return }
   setSound(true); setAudioError(false)
   fade.current = gsap.to(el, { volume: .8, duration: 1.2 })
  } catch { soundWanted.current = false; setSound(false); setAudioError(true) }
 }
 function retry() { setError(false); setReady(false); setBusy(false); setDuration(0); video.current?.load() }
 return <>
  <a className="skip-link" href="#controls">Skip to journey controls</a>
  <main ref={section} className="cinema" aria-label="Three Leaves cinematic experience">
   <header>
    <button className="brand" onClick={() => go(0)} aria-label="Three Leaves, return to exterior"><svg viewBox="0 0 44 48" fill="none" aria-hidden="true"><path d="M22 44C5 32 2 21 5 16c11 4 17 15 17 28Zm0 0c17-12 20-23 17-28-11 4-17 15-17 28Zm0 0C11 26 15 9 22 3c7 6 11 23 0 41Z" stroke="currentColor"/></svg><span>THREE LEAVES<small>LUXURY RESIDENCES</small></span></button>
    <div className="edition">A QUIETER KIND OF EXTRAORDINARY</div>
    <button className="sound" onClick={toggleSound} aria-pressed={sound}>{sound ? 'Sound on' : 'Sound off'} <span aria-hidden="true">{sound ? 'Ⅱ' : '♪'}</span></button>
   </header>
   <div className="film">
    <video ref={video} src={route.video} poster={route.poster} muted playsInline preload="auto" disablePictureInPicture aria-label="Scroll-controlled architectural concept walkthrough" onLoadedMetadata={e => { const d = e.currentTarget.duration; if (Number.isFinite(d) && d > 0) setDuration(d); else setError(true) }} onLoadedData={() => setReady(true)} onWaiting={() => setBusy(true)} onCanPlay={() => setBusy(false)} onError={() => setError(true)} />
    {(!ready || error) && <div className="loading-panel" role="status"><span className="eyebrow">THREE LEAVES · THE FILM</span><h1>{error ? 'Your journey awaits.' : 'Preparing your arrival.'}</h1><p>{error ? 'The film could not load. Check your connection and try again.' : 'An architectural journey, at your pace.'}</p>{error ? <button onClick={retry}>Retry film ↗</button> : <span className="loading-line"/>}</div>}
    {ready && busy && !error && <span className="buffering" role="status">Preparing frame…</span>}
   </div>
   <div className="controls" id="controls">
    <div className="journey-meta"><div className="chapter-title"><span className="chapter-number">0{chapter + 1}</span><h2>{route.chapters[chapter].label}</h2></div><label className="route-picker"><span>THE RESIDENCES</span><span className="route-value" aria-hidden="true">{route.label} <span>&#8964;</span></span><select aria-label="Walkthrough route" value={routeId} onChange={e => { go(0); setDuration(0); setReady(false); setError(false); soundWanted.current = false; audio.current?.pause(); fade.current?.kill(); setSound(false); setRouteId(e.target.value) }}>{routes.map(r => <option key={r.id} value={r.id}>{r.label}</option>)}</select></label></div>
    <nav aria-label="Film chapters">{route.chapters.map((c, i) => <button key={c.label} disabled={!duration || error} aria-current={chapter === i ? 'step' : undefined} onClick={() => go(c.time / duration)}><span>0{i + 1}</span>{c.label}</button>)}</nav>
    <div className="timeline"><input aria-label="Journey progress" type="range" min="0" max="1000" step="1" value={Math.round(progress * 1000)} disabled={!duration || error} onChange={e => go(Number(e.target.value) / 1000)} style={{ '--progress': `${progress * 100}%` } as CSSProperties}/><span>{Math.round(progress * 100).toString().padStart(2, '0')}%</span></div>
    <div className="footnote"><div className="journey-actions"><button type="button" disabled={!duration || error || progress >= 1} onClick={() => go(chapter < route.chapters.length - 1 ? route.chapters[chapter + 1].time / duration : 1)}>SCROLL TO EXPLORE <span aria-hidden="true">&darr;</span></button><button type="button" disabled={!duration || error || progress <= 0} onClick={() => go(0)}>REVERSE TO RETURN <span aria-hidden="true">&uarr;</span></button></div><span>Concept film &middot; One continuous apartment journey</span></div>
    {audioError && <p className="audio-error" role="status">Sound could not start. Use Sound off to try again.</p>}
   </div>
   <audio ref={audio} src={route.audio} preload="none" loop onError={() => { soundWanted.current = false; setSound(false); setAudioError(true) }}/>
  </main>
 </>
}
createRoot(document.getElementById('root')!).render(<App />)
