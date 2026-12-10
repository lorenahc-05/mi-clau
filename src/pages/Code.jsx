import { useCallback, useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import styles from './Code.module.css'

const PIN = '7734'
const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'clear', '0', 'del']

// Pitidos del aparato (sin archivos de audio)
let audioCtx
function beep(freq, duration = 0.08, delay = 0) {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext
    audioCtx ??= new Ctx()
    const t = audioCtx.currentTime + delay
    const osc = audioCtx.createOscillator()
    const gain = audioCtx.createGain()
    osc.type = 'square'
    osc.frequency.value = freq
    gain.gain.setValueAtTime(0.05, t)
    gain.gain.exponentialRampToValueAtTime(0.001, t + duration)
    osc.connect(gain).connect(audioCtx.destination)
    osc.start(t)
    osc.stop(t + duration)
  } catch {
    // sin sonido no pasa nada
  }
}

export default function Code() {
  const navigate = useNavigate()
  const [code, setCode] = useState('')
  // idle | error | granted | opening | open
  const [status, setStatus] = useState('idle')
  const timers = useRef([])

  const later = (fn, ms) => timers.current.push(setTimeout(fn, ms))
  useEffect(() => () => timers.current.forEach(clearTimeout), [])

  const press = useCallback(
    (key) => {
      if (status !== 'idle') return

      if (key === 'del' || key === 'clear') {
        beep(420)
        setCode((c) => (key === 'del' ? c.slice(0, -1) : ''))
        return
      }
      if (code.length >= PIN.length) return

      const next = code + key
      setCode(next)
      beep(880)
      if (next.length < PIN.length) return

      if (next === PIN) {
        setStatus('granted')
        beep(660, 0.1, 0.15)
        beep(880, 0.1, 0.27)
        beep(1320, 0.22, 0.39)
        later(() => setStatus('opening'), 800)
        later(() => setStatus('open'), 2100)
      } else {
        setStatus('error')
        beep(160, 0.18, 0.12)
        beep(130, 0.3, 0.34)
        navigator.vibrate?.([80, 50, 120])
        later(() => {
          setCode('')
          setStatus('idle')
        }, 1100)
      }
    },
    [code, status],
  )

  // También con el teclado del ordenador
  useEffect(() => {
    const onKey = (e) => {
      if (/^[0-9]$/.test(e.key)) press(e.key)
      else if (e.key === 'Backspace') press('del')
      else if (e.key === 'Escape') press('clear')
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [press])

  const lock = () => {
    setCode('')
    setStatus('idle')
  }

  const unlocked = status === 'granted' || status === 'opening'
  const label = status === 'error' ? 'PIN incorrecto' : unlocked ? 'Abierto' : 'Introduce el PIN'

  return (
    <div className={styles.page} data-open={status === 'open'}>
      <button className={styles.back} onClick={() => navigate('/')}>← volver</button>

      <AnimatePresence mode="wait">
        {status !== 'open' ? (
          <motion.div
            key="box"
            className={styles.stage}
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.25 }}
            transition={{ duration: 0.4 }}
          >
            <motion.div
              className={styles.safe}
              animate={status === 'error' ? { x: [0, -14, 14, -10, 10, -5, 0] } : { x: 0 }}
              transition={{ duration: 0.5 }}
            >
              {/* Interior que se ve al abrirse la puerta */}
              <div className={styles.inside} aria-hidden>
                <span>13:00</span>
              </div>

              <div className={styles.door} data-open={status === 'opening'}>
                <i className={styles.screw} />
                <i className={styles.screw} />
                <i className={styles.screw} />
                <i className={styles.screw} />

                <div className={styles.header}>
                  <span className={styles.brand}>caja secreta</span>
                  <span className={styles.led} data-state={unlocked ? 'ok' : status} />
                </div>

                <div className={styles.screen} data-state={unlocked ? 'ok' : status} role="status">
                  <span className={styles.screenLabel}>{label}</span>
                  <div className={styles.slots} aria-label={`${code.length} de 4 números`}>
                    {Array.from({ length: PIN.length }, (_, i) => (
                      <span key={i} className={styles.slot} data-filled={i < code.length} />
                    ))}
                  </div>
                </div>

                <div className={styles.pad}>
                  {KEYS.map((k) => (
                    <button
                      key={k}
                      className={styles.key}
                      data-kind={k.length > 1 ? k : 'num'}
                      onClick={() => press(k)}
                      aria-label={k === 'del' ? 'Borrar' : k === 'clear' ? 'Borrar todo' : k}
                    >
                      {k === 'del' ? '⌫' : k === 'clear' ? 'C' : k}
                    </button>
                  ))}
                </div>

                <div className={styles.hazard} aria-hidden />
              </div>
            </motion.div>
          </motion.div>
        ) : (
          <motion.div
            key="reveal"
            className={styles.reveal}
            initial={{ opacity: 0, scale: 0.6 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ type: 'spring', stiffness: 200, damping: 18 }}
          >
            <p className={styles.kicker}>a las</p>
            <h1 className={styles.time}>13:00</h1>
            <p className={styles.plan}>tenemos excursión de quads</p>

            <motion.figure
              className={styles.photo}
              initial={{ opacity: 0, y: 40, rotate: 8 }}
              animate={{ opacity: 1, y: 0, rotate: -2.5 }}
              transition={{ type: 'spring', stiffness: 160, damping: 14, delay: 0.25 }}
            >
              <img
                src="/photos/quad.jpg"
                alt="Excursión de quads"
                onError={(e) => (e.currentTarget.parentElement.hidden = true)}
              />
            </motion.figure>

            <button className={styles.lock} onClick={lock}>cerrar la caja</button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
