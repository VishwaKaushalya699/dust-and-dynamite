import { useEffect, useRef } from 'react'
import { MAPS } from '../game/level.js'
import OutlawPortrait from './OutlawPortrait.jsx'

function createEmberSprite(inner, mid) {
  const c = document.createElement('canvas')
  c.width = 64
  c.height = 64
  const g = c.getContext('2d')
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32)
  grad.addColorStop(0, '#fff9d6')
  grad.addColorStop(0.18, inner)
  grad.addColorStop(0.45, mid)
  grad.addColorStop(1, 'rgba(0,0,0,0)')
  g.fillStyle = grad
  g.fillRect(0, 0, 64, 64)
  return c
}

export default function StartScreen({
  diffMeta,
  highScore,
  unlockedMap,
  isFullscreen,
  onStartGame,
  onOpenMapSelect,
  onOpenOnlineLobby,
  onOpenSettings,
  onOpenControls,
  onToggleFullscreen,
}) {
  const activeStage = MAPS.find((m) => m.id === unlockedMap) || MAPS[0]
  const emberCanvasRef = useRef(null)

  useEffect(() => {
    const canvas = emberCanvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')

    const sprites = [
      createEmberSprite('rgba(255, 205, 75, 0.95)', 'rgba(255, 110, 20, 0.42)'),
      createEmberSprite('rgba(255, 155, 45, 0.95)', 'rgba(235, 65, 15, 0.42)'),
      createEmberSprite('rgba(255, 230, 120, 0.95)', 'rgba(255, 130, 30, 0.38)'),
    ]

    let w = (canvas.width = window.innerWidth)
    let h = (canvas.height = window.innerHeight)

    const spawnEmber = (preseed = false) => {
      const big = Math.random() < 0.28
      const maxLife = 2.6 + Math.random() * 3.4
      return {
        x: Math.random() * w,
        y: preseed ? Math.random() * h : h + 12 + Math.random() * 60,
        vx: 10 + Math.random() * 24, // gentle diagonal drift
        vy: -(38 + Math.random() * 68),
        size: big ? 16 + Math.random() * 14 : 7 + Math.random() * 9,
        swayAmp: 10 + Math.random() * 22,
        swayFreq: 1.4 + Math.random() * 2.2,
        phase: Math.random() * Math.PI * 2,
        flickerSpeed: 8 + Math.random() * 12,
        sprite: sprites[Math.floor(Math.random() * sprites.length)],
        life: preseed ? Math.random() * maxLife : 0,
        maxLife,
      }
    }

    const targetCount = () => Math.min(88, Math.max(52, Math.round(w / 18)))
    let embers = Array.from({ length: targetCount() }, () => spawnEmber(true))

    const onResize = () => {
      w = canvas.width = window.innerWidth
      h = canvas.height = window.innerHeight
      const desired = targetCount()
      while (embers.length < desired) embers.push(spawnEmber(true))
      if (embers.length > desired) embers.length = desired
    }
    window.addEventListener('resize', onResize)

    let raf = 0
    let last = performance.now()
    const tick = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const t = now / 1000

      ctx.clearRect(0, 0, w, h)
      ctx.globalCompositeOperation = 'lighter'

      for (let i = 0; i < embers.length; i++) {
        const e = embers[i]
        e.life += dt
        if (e.life >= e.maxLife || e.y < -40 || e.x > w + 40) {
          embers[i] = spawnEmber(false)
          continue
        }
        e.x += (e.vx + Math.sin(t * e.swayFreq + e.phase) * e.swayAmp) * dt
        e.y += e.vy * dt

        const progress = e.life / e.maxLife
        const fadeIn = Math.min(1, progress * 5)
        const fadeOut = Math.min(1, (1 - progress) * 3.2)
        const flicker = 0.72 + 0.28 * Math.sin(t * e.flickerSpeed + e.phase)
        ctx.globalAlpha = fadeIn * fadeOut * flicker

        const s = e.size * (0.85 + 0.25 * flicker)
        ctx.drawImage(e.sprite, e.x - s * 0.5, e.y - s * 0.5, s, s)
      }

      ctx.globalAlpha = 1
      ctx.globalCompositeOperation = 'source-over'
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', onResize)
    }
  }, [])

  return (
    <div className="absolute inset-0 overflow-hidden bg-[radial-gradient(circle_at_72%_44%,#a12316_0%,#5c110d_38%,#240706_75%,#0c0303_100%)] flex items-center justify-between px-6 py-8 md:px-14 lg:px-20">
      {/* Warm Sunset / Lantern Glow Behind Character Showcase */}
      <div
        className="pointer-events-none absolute right-[8%] top-1/2 -translate-y-1/2 w-[540px] h-[540px] rounded-full opacity-55 blur-3xl"
        style={{ background: 'radial-gradient(circle, rgba(247,178,72,0.55) 0%, rgba(184,34,24,0.22) 55%, rgba(0,0,0,0) 75%)' }}
      />

      {/* Left Readability Scrim */}
      <div
        className="pointer-events-none absolute inset-y-0 left-0 w-full md:w-[60%]"
        style={{ background: 'linear-gradient(90deg, rgba(10,3,3,0.72) 0%, rgba(10,3,3,0.42) 60%, rgba(10,3,3,0) 100%)' }}
      />

      {/* Layered Canyon & Mesa Silhouettes */}
      <svg
        className="pointer-events-none absolute inset-x-0 bottom-0 w-full h-56 md:h-72 opacity-90"
        viewBox="0 0 1440 320"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path
          d="M0,320 L0,210 L140,210 L180,145 L330,145 L370,205 L560,205 L610,130 L790,130 L840,215 L1030,215 L1090,120 L1270,120 L1320,195 L1440,195 L1440,320 Z"
          fill="#260908"
          opacity="0.72"
        />
        <path
          d="M0,320 L0,250 L210,250 L260,195 L410,195 L455,255 L740,255 L790,185 L940,185 L985,248 L1200,248 L1250,175 L1440,175 L1440,320 Z"
          fill="#160505"
          opacity="0.88"
        />
        <path d="M0,320 L0,282 Q360,266 720,282 T1440,276 L1440,320 Z" fill="#0c0303" />
      </svg>

      {/* Dense Glowing Fire-Ember & Spark Canvas Layer (behind UI) */}
      <canvas
        ref={emberCanvasRef}
        className="pointer-events-none absolute inset-0 w-full h-full z-[5]"
        aria-hidden="true"
      />

      {/* Top-Right Status Pills */}
      <div className="absolute top-4 right-5 md:top-6 md:right-7 z-20 flex flex-wrap items-center justify-end gap-2.5">
        <div className="rounded-md bg-black/55 backdrop-blur-xs border border-[#c98e3e]/75 px-3.5 py-2 text-right shadow-lg">
          <div className="text-[10px] uppercase tracking-[0.2em] text-[#e6b86a] whitespace-nowrap">
            Difficulty
          </div>
          <div className="font-western text-xs md:text-sm text-[#ffe6a8] whitespace-nowrap">
            {diffMeta.label.toUpperCase()} ({diffMeta.tag})
          </div>
        </div>

        <div className="rounded-md bg-black/55 backdrop-blur-xs border border-[#c98e3e]/75 px-3.5 py-2 text-right shadow-lg">
          <div className="text-[10px] uppercase tracking-[0.2em] text-[#e6b86a] whitespace-nowrap">
            Career Bounty
          </div>
          <div className="font-western text-xs md:text-sm text-[#ffe6a8] whitespace-nowrap">
            ${highScore.toLocaleString()}
          </div>
        </div>

        <button
          onClick={onToggleFullscreen}
          className="rounded-md bg-black/55 hover:bg-[#3b1b10]/85 backdrop-blur-xs border border-[#c98e3e]/85 px-3.5 py-2.5 font-western text-xs text-[#ffe6a8] cursor-pointer transition whitespace-nowrap shadow-lg"
          title="Toggle Fullscreen [F]"
        >
          {isFullscreen ? 'EXIT [F]' : 'FULLSCREEN [F]'}
        </button>
      </div>

      {/* Left Column: Title Hierarchy + Menu Buttons */}
      <div className="relative z-10 max-w-xl w-full flex flex-col gap-6">
        <div>
          <div className="inline-flex items-center gap-2.5 mb-2.5">
            <span className="h-[2px] w-7 bg-[#e6a945]" />
            <span className="text-[11px] md:text-xs tracking-[0.34em] uppercase font-bold text-[#f5b951]">
              1890s Wild West Frontier Action
            </span>
            <span className="h-[2px] w-7 bg-[#e6a945]" />
          </div>

          <h1 className="font-western text-5xl sm:text-6xl lg:text-7xl text-[#ffe4a0] drop-shadow-[0_6px_0_#140403] tracking-tight leading-[0.95]">
            DUST &amp; DYNAMITE
          </h1>

          <p className="text-sm md:text-base text-[#f0cfa0]/95 mt-3.5 max-w-md leading-relaxed">
            Ten distinct frontier stages from Scorched Canyon to Dynamite Fortress.
            Saddle up, light the fuse, and settle the score.
          </p>
        </div>

        <div className="flex flex-col gap-2.5 max-w-sm">
          <button
            onClick={onStartGame}
            className="font-western text-2xl py-3.5 px-6 rounded-md bg-gradient-to-b from-[#cc281c] to-[#9e1a12] hover:from-[#e03022] hover:to-[#b52016] text-[#ffecc2] border-2 border-[#f2be5c] shadow-[0_6px_0_#1a0504,0_12px_24px_rgba(0,0,0,0.65)] active:translate-y-0.5 cursor-pointer text-left flex items-center justify-between transition"
          >
            <span>START GAME</span>
            <span className="text-[11px] font-sans font-bold tracking-wider uppercase bg-black/50 border border-[#f2be5c]/50 px-2.5 py-1 rounded text-[#ffe08a] whitespace-nowrap">
              Stage {activeStage.code}
            </span>
          </button>

          <button
            onClick={onOpenMapSelect}
            className="font-western text-lg py-2.5 px-5 rounded-md bg-[#2b140c]/90 hover:bg-[#472113] hover:translate-x-1 text-[#f7dca6] border border-[#c98932]/85 shadow-md cursor-pointer text-left flex items-center justify-between transition"
          >
            <span>FRONTIER MAP</span>
            <span className="text-[10px] font-sans tracking-wider uppercase text-[#d9a85c]">
              10 Stages
            </span>
          </button>

          <button
            onClick={onOpenOnlineLobby}
            className="font-western text-lg py-2.5 px-5 rounded-md bg-[#1d4224]/90 hover:bg-[#275930] hover:translate-x-1 text-[#e8ffe8] border border-[#c98932]/85 shadow-md cursor-pointer text-left flex items-center justify-between transition"
          >
            <span>ONLINE ARENA</span>
            <span className="text-[10px] font-sans font-bold tracking-wider uppercase bg-black/45 px-2 py-0.5 rounded text-[#9cf5a6]">
              WebRTC PvP
            </span>
          </button>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              onClick={onOpenSettings}
              className="font-western text-base py-2.5 px-4 rounded-md bg-[#2b140c]/90 hover:bg-[#472113] hover:-translate-y-0.5 text-[#f7dca6] border border-[#c98932]/80 shadow-md cursor-pointer text-center transition"
            >
              SETTINGS
            </button>
            <button
              onClick={onOpenControls}
              className="font-western text-base py-2.5 px-4 rounded-md bg-[#2b140c]/90 hover:bg-[#472113] hover:-translate-y-0.5 text-[#f7dca6] border border-[#c98932]/80 shadow-md cursor-pointer text-center transition"
            >
              CONTROLS
            </button>
          </div>
        </div>
      </div>

      {/* Right Column: Integrated Outlaw Showcase Card */}
      <div className="relative z-10 hidden md:flex flex-col items-center justify-center mr-2 lg:mr-8">
        <div className="rounded-xl bg-black/55 backdrop-blur-xs border-2 border-[#d99a38] p-3 shadow-[0_24px_60px_rgba(0,0,0,0.85)]">
          <div className="rounded-lg overflow-hidden border-2 border-[#140705]">
            <OutlawPortrait className="w-64 h-64 lg:w-76 lg:h-76" />
          </div>
          <div className="mt-2.5 pt-2 border-t border-[#c98e3e]/40 flex items-center justify-between gap-3 px-1">
            <div>
              <div className="font-western text-sm text-[#ffe3a3] tracking-wide">
                THE DRIFTER
              </div>
              <div className="text-[10px] uppercase tracking-[0.18em] text-[#d9a86c]">
                Frontier Bounty Hunter
              </div>
            </div>
            <div className="text-right">
              <div className="text-[9px] uppercase tracking-widest text-[#cfa063]">Next Trail</div>
              <div className="font-western text-xs text-[#ffbe55]">
                {activeStage.code} · {activeStage.name}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
