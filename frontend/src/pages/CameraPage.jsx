import { useRef, useState } from 'react'

const BACKEND_PORT = 8000

export default function CameraPage() {
  const videoRef = useRef(null)
  const canvasRef = useRef(null)
  const wsRef = useRef(null)
  const intervalRef = useRef(null)

  const [storeName, setStoreName] = useState('Dokon1')
  const [connected, setConnected] = useState(false)
  const [stats, setStats] = useState({ in_count: 0, out_count: 0, detections: 0 })
  const [error, setError] = useState('')

  async function startStreaming() {
    setError('')
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
        audio: false,
      })
      videoRef.current.srcObject = stream

      const wsProtocol = window.location.protocol === 'https:' ? 'wss' : 'ws'
      const ws = new WebSocket(
        `${wsProtocol}://${window.location.hostname}:${BACKEND_PORT}/ws/stream/${encodeURIComponent(storeName)}`,
      )
      ws.onopen = () => setConnected(true)
      ws.onclose = () => setConnected(false)
      ws.onerror = () => setError('Serverga ulanishda xatolik. Backend ishga tushganini tekshiring.')
      ws.onmessage = (event) => setStats(JSON.parse(event.data))
      wsRef.current = ws

      const canvas = canvasRef.current
      const ctx = canvas.getContext('2d')

      intervalRef.current = setInterval(() => {
        if (ws.readyState !== WebSocket.OPEN || !videoRef.current.videoWidth) return
        canvas.width = videoRef.current.videoWidth
        canvas.height = videoRef.current.videoHeight
        ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height)
        canvas.toBlob(
          (blob) => {
            if (blob && ws.readyState === WebSocket.OPEN) {
              blob.arrayBuffer().then((buf) => ws.send(buf))
            }
          },
          'image/jpeg',
          0.6,
        )
      }, 300)
    } catch (err) {
      setError(err.message)
    }
  }

  function stopStreaming() {
    clearInterval(intervalRef.current)
    if (wsRef.current) {
      wsRef.current.close()
      wsRef.current = null
    }
    if (videoRef.current?.srcObject) {
      videoRef.current.srcObject.getTracks().forEach((track) => track.stop())
      videoRef.current.srcObject = null
    }
    setConnected(false)
  }

  return (
    <div className="page">
      <h2>Kamera oqimi</h2>
      <label className="field">
        Do'kon nomi:
        <input value={storeName} onChange={(e) => setStoreName(e.target.value)} disabled={connected} />
      </label>
      <div className="actions">
        {!connected ? (
          <button onClick={startStreaming}>Boshlash</button>
        ) : (
          <button onClick={stopStreaming}>To'xtatish</button>
        )}
      </div>
      {error && <p className="error">{error}</p>}
      <video ref={videoRef} autoPlay playsInline muted className="preview" />
      <canvas ref={canvasRef} style={{ display: 'none' }} />
      <div className="stats">
        <p>Holat: {connected ? 'ulangan' : 'ulanmagan'}</p>
        <p>Kirganlar: {stats.in_count}</p>
        <p>Chiqganlar: {stats.out_count}</p>
        <p>Hozir aniqlangan odamlar: {stats.detections}</p>
      </div>
    </div>
  )
}
