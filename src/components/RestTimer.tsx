import { useEffect, useRef, useState } from 'react'
import { mmss } from '../lib/format'
import { Button } from './ui'

// Automatic rest countdown. Vibrates (and beeps) when it reaches 0.
export default function RestTimer({
  seconds,
  onClose,
}: {
  seconds: number
  onClose: () => void
}) {
  const [remaining, setRemaining] = useState(seconds)
  const [running, setRunning] = useState(true)
  const endRef = useRef<number>(Date.now() + seconds * 1000)
  const firedRef = useRef(false)

  useEffect(() => {
    endRef.current = Date.now() + seconds * 1000
    firedRef.current = false
    setRemaining(seconds)
    setRunning(true)
  }, [seconds])

  useEffect(() => {
    if (!running) return
    const id = setInterval(() => {
      const left = Math.max(0, (endRef.current - Date.now()) / 1000)
      setRemaining(left)
      if (left <= 0 && !firedRef.current) {
        firedRef.current = true
        fin()
      }
    }, 200)
    return () => clearInterval(id)
  }, [running])

  function fin() {
    try {
      navigator.vibrate?.([400, 150, 400])
    } catch {
      /* noop */
    }
    beep()
  }

  function beep() {
    try {
      const Ctx = window.AudioContext || (window as any).webkitAudioContext
      if (!Ctx) return
      const ctx = new Ctx()
      const o = ctx.createOscillator()
      const g = ctx.createGain()
      o.frequency.value = 880
      o.connect(g)
      g.connect(ctx.destination)
      g.gain.setValueAtTime(0.0001, ctx.currentTime)
      g.gain.exponentialRampToValueAtTime(0.3, ctx.currentTime + 0.02)
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.5)
      o.start()
      o.stop(ctx.currentTime + 0.5)
    } catch {
      /* noop */
    }
  }

  function add(sec: number) {
    endRef.current += sec * 1000
    setRemaining(Math.max(0, (endRef.current - Date.now()) / 1000))
    if (remaining <= 0) {
      firedRef.current = false
      setRunning(true)
    }
  }

  const done = remaining <= 0
  const pct = Math.min(100, (1 - remaining / seconds) * 100)

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/80 backdrop-blur-sm p-6 safe-bottom">
      <div className="text-muted mb-2 text-lg">Repos</div>
      <div
        className={`text-7xl font-bold tabular-nums mb-6 ${done ? 'text-good animate-pop' : 'text-week'}`}
      >
        {done ? 'GO !' : mmss(remaining)}
      </div>
      <div className="w-full max-w-xs h-2 rounded-full bg-card2 overflow-hidden mb-8">
        <div
          className={`h-full ${done ? 'bg-good' : 'bg-week'} transition-all`}
          style={{ width: `${done ? 100 : pct}%` }}
        />
      </div>
      <div className="w-full max-w-xs grid grid-cols-2 gap-3 mb-3">
        <Button variant="ghost" onClick={() => add(-15)}>
          −15 s
        </Button>
        <Button variant="ghost" onClick={() => add(15)}>
          +15 s
        </Button>
      </div>
      <div className="w-full max-w-xs">
        <Button variant={done ? 'good' : 'primary'} onClick={onClose}>
          {done ? 'Série suivante' : 'Passer le repos'}
        </Button>
      </div>
    </div>
  )
}
