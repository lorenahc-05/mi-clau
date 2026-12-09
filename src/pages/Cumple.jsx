import { useCallback, useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import styles from './Cumple.module.css'

// ── Config ────────────────────────────────────────────────────────────────────
const CANDLES = [
  { x: 31.25, hue: '#ff10c8' },
  { x: 40.6, hue: '#4455ee' },
  { x: 50, hue: '#ff5500' },
  { x: 59.4, hue: '#00ccff' },
  { x: 68.75, hue: '#7755dd' },
]
const N = CANDLES.length
// Orden en el que se apagan: de fuera hacia dentro, la del centro la última
const ORDER = [0, 4, 1, 3, 2]
const STEP = 0.3 // "aire" necesario por cada vela
const MAX_BREATH = N * STEP + 0.4
const DECAY = 0.55 // el aire se escapa si no sigues soplando

const COLORS = ['#ff10c8', '#ff5500', '#4455ee', '#d4f060', '#00ccff', '#7755dd']
const CONFETTI = Array.from({ length: 70 }, (_, i) => ({
  left: Math.random() * 100,
  delay: Math.random() * 2,
  dur: 3 + Math.random() * 2.6,
  size: 6 + Math.random() * 9,
  drift: (Math.random() - 0.5) * 160,
  color: COLORS[i % COLORS.length],
  round: i % 3 === 0,
}))
const HEARTS = Array.from({ length: 16 }, (_, i) => ({
  left: 4 + Math.random() * 92,
  delay: Math.random() * 5,
  dur: 5 + Math.random() * 4,
  size: 14 + Math.random() * 22,
  color: COLORS[(i * 2) % COLORS.length],
}))

const clamp = (v, a, b) => Math.min(b, Math.max(a, v))

// ── Tarta ─────────────────────────────────────────────────────────────────────
function CakeSvg() {
  const scallops = 'a10 10 0 0 1 -20 0 '.repeat(13)
  return (
    <svg className={styles.cakeSvg} viewBox="0 0 320 300" aria-hidden>
      <defs>
        <linearGradient id="shade" x1="0" x2="1">
          <stop offset="0" stopColor="#000" stopOpacity="0.16" />
          <stop offset="0.25" stopColor="#000" stopOpacity="0" />
          <stop offset="0.75" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.18" />
        </linearGradient>
      </defs>

      {/* plato */}
      <ellipse cx="160" cy="268" rx="152" ry="20" fill="#f4eaff" />
      <ellipse cx="160" cy="264" rx="152" ry="20" fill="#ffffff" />
      <ellipse cx="160" cy="264" rx="128" ry="13" fill="#ece0ff" />

      {/* piso de abajo */}
      <rect x="30" y="170" width="260" height="92" rx="16" fill="#ff10c8" />
      <rect x="30" y="170" width="260" height="92" rx="16" fill="url(#shade)" />
      {/* guirnalda de puntitos */}
      {Array.from({ length: 11 }, (_, i) => (
        <circle key={i} cx={52 + i * 21.6} cy="244" r="4" fill={i % 2 ? '#ffe27a' : '#fff'} />
      ))}
      {/* corazones */}
      {[70, 160, 250].map((cx) => (
        <path
          key={cx}
          transform={`translate(${cx} 222) scale(1.1)`}
          d="M0 -3 C-5 -11 -14 -2 0 8 C14 -2 5 -11 0 -3Z"
          fill="#fff"
          opacity="0.92"
        />
      ))}
      {/* nata del piso de abajo */}
      <path d={`M290 170 V190 ${scallops} V170 Z`} fill="#fff" />
      <rect x="30" y="170" width="260" height="6" rx="3" fill="#fff" />

      {/* piso de arriba */}
      <rect x="70" y="110" width="180" height="62" rx="14" fill="#ffd84d" />
      <rect x="70" y="110" width="180" height="62" rx="14" fill="url(#shade)" />
      {/* sprinkles */}
      {[
        [92, 146, -30, '#ff10c8'],
        [116, 156, 40, '#4455ee'],
        [140, 142, 10, '#ff5500'],
        [166, 156, -50, '#7755dd'],
        [190, 144, 30, '#00ccff'],
        [214, 156, -20, '#ff10c8'],
        [232, 143, 55, '#4455ee'],
      ].map(([x, y, r, c], i) => (
        <rect key={i} x={x} y={y} width="12" height="4.5" rx="2.2" fill={c} transform={`rotate(${r} ${x + 6} ${y + 2})`} />
      ))}
      {/* nata del piso de arriba */}
      <path
        d={`M250 110 V126 ${'a9 9 0 0 1 -18 0 '.repeat(10)} V110 Z`}
        fill="#fff"
      />
      <rect x="70" y="110" width="180" height="6" rx="3" fill="#fff" />
      {/* cerezas */}
      {[88, 160, 232].map((cx) => (
        <g key={cx}>
          <circle cx={cx} cy="107" r="6" fill="#e0003a" />
          <circle cx={cx - 2} cy="105" r="1.7" fill="#fff" opacity="0.75" />
        </g>
      ))}
    </svg>
  )
}

// ── Vela ──────────────────────────────────────────────────────────────────────
function Candle({ x, hue, out, i }) {
  return (
    <div className={styles.candle} style={{ left: `${x}%` }} data-out={out}>
      <div
        className={styles.wax}
        style={{
          background: `repeating-linear-gradient(-55deg, ${hue} 0 7px, #fff 7px 14px)`,
        }}
      />
      <div className={styles.wick} />

      {!out && (
        <div className={styles.flameWrap}>
          <svg
            className={styles.flame}
            viewBox="0 0 20 36"
            style={{ animationDelay: `${i * -0.37}s` }}
          >
            <path
              d="M10 0 C14 10 20 16 20 26 A10 10 0 0 1 0 26 C0 16 6 10 10 0Z"
              fill="#ff8a1f"
            />
            <path
              d="M10 11 C13 18 16 21 16 27 A6 6 0 0 1 4 27 C4 21 7 18 10 11Z"
              fill="#ffd84d"
            />
            <path
              d="M10 20 C12 24 13 26 13 29 A3 3 0 0 1 7 29 C7 26 8 24 10 20Z"
              fill="#fffbe8"
            />
          </svg>
          <div className={styles.flameGlow} />
        </div>
      )}

      {out && (
        <div className={styles.smoke} aria-hidden>
          <span /> <span /> <span />
        </div>
      )}
    </div>
  )
}

// ── Mensaje ───────────────────────────────────────────────────────────────────
function Letters({ text, className, delay = 0, step = 0.045 }) {
  const words = text.split(' ')
  let n = 0
  return (
    <span className={className} aria-label={text}>
      {words.map((w, wi) => (
        <span key={wi} className={styles.word} aria-hidden>
          {[...w].map((ch, ci) => {
            const d = delay + step * n++
            return (
              <motion.span
                key={ci}
                className={styles.letter}
                initial={{ opacity: 0, y: 26, scale: 0.4, rotate: -8 }}
                animate={{ opacity: 1, y: 0, scale: 1, rotate: 0 }}
                transition={{ type: 'spring', stiffness: 260, damping: 14, delay: d }}
              >
                {ch}
              </motion.span>
            )
          })}
        </span>
      ))}
    </span>
  )
}

// ── Página ────────────────────────────────────────────────────────────────────
export default function Cumple() {
  const navigate = useNavigate()
  const [out, setOut] = useState(0) // velas apagadas
  const [done, setDone] = useState(false)
  const [mic, setMic] = useState('idle') // idle | on | denied | unsupported

  const pageRef = useRef(null)
  const meterRef = useRef(null)
  const breathRef = useRef(0)
  const outRef = useRef(0)
  const micRef = useRef(null)
  const lastPtr = useRef(null)

  const blow = useCallback((amount) => {
    if (outRef.current >= N) return
    breathRef.current = clamp(breathRef.current + amount, 0, MAX_BREATH)
  }, [])

  // Bucle: el aire se escapa, las llamas se inclinan, se apagan las velas
  useEffect(() => {
    let raf
    let last = performance.now()
    const tick = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now

      // micrófono
      const m = micRef.current
      if (m && outRef.current < N) {
        m.an.getFloatTimeDomainData(m.buf)
        let sum = 0
        for (let k = 0; k < m.buf.length; k++) sum += m.buf[k] * m.buf[k]
        const rms = Math.sqrt(sum / m.buf.length)
        if (m.frames < 25) {
          m.base = (m.base * m.frames + rms) / (m.frames + 1)
          m.frames++
        } else {
          const level = clamp((rms - (m.base + 0.09)) / 0.2, 0, 1)
          if (level > 0) breathRef.current = clamp(breathRef.current + level * dt * 2, 0, MAX_BREATH)
        }
      }

      breathRef.current = Math.max(0, breathRef.current - DECAY * dt)
      const b = breathRef.current

      const target = Math.min(N, Math.floor(b / STEP))
      if (target > outRef.current) {
        outRef.current = target
        setOut(target)
      }

      const wind = outRef.current >= N ? 0 : clamp(b / 1.0, 0, 1)
      pageRef.current?.style.setProperty('--wind', wind.toFixed(3))
      if (meterRef.current) {
        meterRef.current.style.transform = `scaleX(${clamp(b / (N * STEP), 0, 1).toFixed(3)})`
      }

      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [])

  // Cuando se apagan todas → esperar un instante a oscuras → ¡luces!
  useEffect(() => {
    if (out < N) return
    const t = setTimeout(() => setDone(true), 1300)
    return () => clearTimeout(t)
  }, [out])

  // Limpieza del micro
  const stopMic = useCallback(() => {
    const m = micRef.current
    if (!m) return
    micRef.current = null
    m.stream.getTracks().forEach((t) => t.stop())
    m.ctx.close().catch(() => {})
  }, [])
  useEffect(() => stopMic, [stopMic])

  // Al terminar ya no hace falta el micro
  useEffect(() => {
    if (done) stopMic()
  }, [done, stopMic])

  const startMic = async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setMic('unsupported')
      return
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
      })
      const Ctx = window.AudioContext || window.webkitAudioContext
      const ctx = new Ctx()
      const src = ctx.createMediaStreamSource(stream)
      const an = ctx.createAnalyser()
      an.fftSize = 1024
      src.connect(an)
      micRef.current = { stream, ctx, an, buf: new Float32Array(an.fftSize), base: 0.01, frames: 0 }
      setMic('on')
    } catch {
      setMic('denied')
    }
  }

  const onPointerMove = (e) => {
    const p = { x: e.clientX, y: e.clientY }
    const l = lastPtr.current
    lastPtr.current = p
    if (!l) return
    const dist = Math.hypot(p.x - l.x, p.y - l.y)
    blow(Math.min(0.22, dist / 500))
  }

  const replay = () => {
    breathRef.current = 0
    outRef.current = 0
    setOut(0)
    setDone(false)
  }

  const phase = done ? 'done' : 'dark'
  const lit = (N - out) / N
  const outSet = new Set(ORDER.slice(0, out))

  return (
    <div ref={pageRef} className={styles.page} data-phase={phase} style={{ '--wind': 0 }}>
      <div className={styles.glow} style={{ opacity: done ? 0 : 0.15 + lit * 0.85 }} aria-hidden />

      <button className={styles.back} onClick={() => navigate('/')}>← volver</button>

      {/* Texto de arriba */}
      <div className={styles.top}>
        <AnimatePresence mode="wait">
          {!done ? (
            <motion.div
              key="hint"
              className={styles.hint}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: out >= N ? 0 : 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.5 }}
            >
              <span className={styles.kicker}>hoy es tu día</span>
              <h1 className={styles.hintTitle}>Pide un deseo…</h1>
              <p className={styles.hintSub}>y sopla las velas 🕯️</p>
            </motion.div>
          ) : (
            <motion.div
              key="msg"
              className={styles.message}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.6 }}
              role="status"
            >
              <Letters text="Feliz cumpleaños" className={styles.msgTitle} delay={0.2} />
              <Letters text="amorcito de mi vida" className={styles.msgSub} delay={1.1} step={0.05} />
              <motion.div
                className={styles.msgHeart}
                initial={{ opacity: 0, scale: 0 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ type: 'spring', stiffness: 200, damping: 12, delay: 2.4 }}
                aria-hidden
              >
                <span className={styles.beat}>♥</span>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Tarta */}
      <div
        className={styles.stage}
        data-done={done}
        onPointerMove={onPointerMove}
        onPointerLeave={() => (lastPtr.current = null)}
      >
        <div className={styles.cake}>
          <CakeSvg />
          {CANDLES.map((c, i) => (
            <Candle key={i} i={i} x={c.x} hue={c.hue} out={outSet.has(i)} />
          ))}
        </div>
      </div>

      {/* Controles */}
      <div className={styles.controls} data-hidden={out >= N}>
        <div className={styles.meter} aria-hidden>
          <div ref={meterRef} className={styles.meterFill} />
        </div>

        <div className={styles.btns}>
          <motion.button
            className={styles.micBtn}
            onClick={startMic}
            disabled={mic === 'on'}
            whileTap={{ scale: 0.94 }}
          >
            {mic === 'on' ? '🎤 te escucho… ¡sopla!' : '🎤 soplar con el micro'}
          </motion.button>
          <motion.button
            className={styles.puffBtn}
            onPointerDown={() => blow(0.28)}
            whileTap={{ scale: 0.88, rotate: -8 }}
            aria-label="Soplar a toques"
          >
            💨
          </motion.button>
        </div>

        <p className={styles.tip}>
          {mic === 'denied'
            ? 'Sin micro no pasa nada: toca 💨 muy rápido o desliza el dedo sobre las velas'
            : mic === 'unsupported'
              ? 'Tu navegador no deja usar el micro: toca 💨 muy rápido o desliza el dedo sobre las velas'
              : 'Sopla al micro, desliza el dedo sobre las velas o toca 💨 muy rápido'}
        </p>
      </div>

      {done && (
        <>
          <div className={styles.fx} aria-hidden>
            {CONFETTI.map((c, i) => (
              <i
                key={i}
                className={styles.confetti}
                style={{
                  left: `${c.left}%`,
                  width: c.size,
                  height: c.round ? c.size : c.size * 0.45,
                  borderRadius: c.round ? '50%' : 2,
                  background: c.color,
                  animationDelay: `${c.delay}s`,
                  animationDuration: `${c.dur}s`,
                  '--drift': `${c.drift}px`,
                }}
              />
            ))}
            {HEARTS.map((h, i) => (
              <span
                key={i}
                className={styles.floatHeart}
                style={{
                  left: `${h.left}%`,
                  fontSize: h.size,
                  color: h.color,
                  animationDelay: `${h.delay}s`,
                  animationDuration: `${h.dur}s`,
                }}
              >
                ♥
              </span>
            ))}
          </div>
          <button className={styles.replay} onClick={replay}>
            encender otra vez
          </button>
        </>
      )}
    </div>
  )
}
