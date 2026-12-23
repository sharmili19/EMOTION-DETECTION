import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import './style.css'

const MOODS = { happy:['😊','#ffd166'], sad:['😢','#6ea8ff'], angry:['😠','#ff6b6b'], surprise:['😮','#ff9f68'], fear:['😨','#b794f6'], disgust:['🤢','#7ddf8a'], neutral:['😐','#c3c8e0'] }
const ERRORS = { NotAllowedError:'Camera permission was denied. Allow it from the address bar, then start again.', NotFoundError:'No camera was found.', NotReadableError:'The camera is in use by another app. Close it and try again.' }

function App() {
  const video = useRef(), overlay = useRef(), stream = useRef(), session = useRef(0)
  const [status, setStatus] = useState('Camera off')
  const [faces, setFaces] = useState([])
  const [error, setError] = useState('')

  function draw(list) {
    const c = overlay.current, v = video.current
    if (!c) return
    c.width = v.videoWidth; c.height = v.videoHeight
    const g = c.getContext('2d')
    g.lineWidth = 3; g.font = '600 20px sans-serif'
    for (const f of list) {
      const [x,y,w,h] = f.box, left = (1-x-w)*c.width
      g.strokeStyle = g.fillStyle = MOODS[f.emotion][1]
      g.strokeRect(left, y*c.height, w*c.width, h*c.height)
      g.fillText(`${f.emotion} ${Math.round(f.confidence*100)}%`, left, Math.max(22, y*c.height-8))
    }
  }

  function stop(message = 'Camera off') {
    session.current++
    stream.current?.getTracks().forEach(t => t.stop())
    stream.current = null
    if (video.current) video.current.srcObject = null
    setStatus(message); setFaces([]); draw([])
  }

  async function loop(id) {
    const small = document.createElement('canvas')
    while (id === session.current) {
      try {
        const v = video.current
        if (v.videoWidth) {
          small.width = 480; small.height = 480 * v.videoHeight / v.videoWidth
          small.getContext('2d').drawImage(v, 0, 0, small.width, small.height)
          const blob = await new Promise(r => small.toBlob(r, 'image/jpeg', 0.8))
          const res = await fetch('/api/analyze', { method:'POST', headers:{'Content-Type':'image/jpeg'}, body:blob, signal:AbortSignal.timeout(8000) })
          const data = await res.json().catch(() => ({}))
          if (id !== session.current) return
          if (!res.ok || !Array.isArray(data.faces)) throw new Error(data.error || 'Backend not responding. Check the backend window.')
          setFaces(data.faces); draw(data.faces); setError('')
        }
      } catch (e) {
        if (id !== session.current) return
        setFaces([]); draw([])
        setError(e.name === 'Error' ? e.message : 'Backend not responding. Check the backend window.')
      }
      await new Promise(r => setTimeout(r, 300))
    }
  }

  async function start() {
    stop('Waiting for permission'); setError('')
    const id = session.current
    if (!navigator.mediaDevices?.getUserMedia) return stop('This browser has no camera access')
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video:true, audio:false })
      if (id !== session.current) return s.getTracks().forEach(t => t.stop())
      stream.current = s
      s.getVideoTracks()[0].onended = () => stop('Camera disconnected')
      video.current.srcObject = s
      await video.current.play()
      setStatus('Camera on'); loop(id)
    } catch (e) { stop(); setError(ERRORS[e.name] || 'Could not open the camera.') }
  }

  useEffect(() => { const off = () => stop(); addEventListener('pagehide', off); return () => { removeEventListener('pagehide', off); off() } }, [])

  const main = faces[0], on = status === 'Camera on'
  return <>
    <header><b>◉ Facial Emotion Detection</b><nav><a href="#home">Home</a><a href="#detection">Detection</a><a href="#about">About</a></nav></header>
    <main id="home">
      <h1>Real-time facial emotion detection using AI</h1>
      <section id="detection">
        <div>
          <div className="stage"><video ref={video} muted playsInline/><canvas ref={overlay}/>{!on && <p>Press Start camera to begin</p>}</div>
          <div className="bar"><button onClick={start} disabled={status !== 'Camera off' && !status.includes('disconnected')}>Start camera</button><button onClick={() => stop()} disabled={!stream.current && status === 'Camera off'}>Stop camera</button><span>{status}</span></div>
          {error && <p role="alert">{error}</p>}
        </div>
        <aside style={{'--c': main ? MOODS[main.emotion][1] : '#8b90b5'}}>
          <h2>{main ? `${MOODS[main.emotion][0]} ${main.emotion}` : on ? 'No face detected' : 'Waiting'}</h2>
          <p>{main ? `${(main.confidence*100).toFixed(1)}% confidence, ${faces.length} face(s), scores for the largest` : 'No current prediction'}</p>
          {Object.entries(MOODS).map(([k,[icon,color]]) => { const s = main?.scores[k] || 0; return <div key={k} className={main?.emotion === k ? 'mood active' : 'mood'} style={{'--c':color}}><span>{icon} {k}</span><meter min="0" max="1" value={s}/><span>{Math.round(s*100)}%</span></div> })}
        </aside>
      </section>
      <section id="about" className="about">
        <div><h2>How it works</h2><p>Your browser sends small frames to a Python server on this laptop. YuNet finds faces and a MobileFaceNet model scores seven expressions. Built with React, Vite, Flask and OpenCV.</p></div>
        <div><h2>Privacy</h2><p>Frames are processed locally and never saved. The microphone is not used. Results describe visible expressions, not what a person actually feels, and can be wrong.</p></div>
      </section>
    </main>
  </>
}
createRoot(document.getElementById('root')).render(<App/>)
