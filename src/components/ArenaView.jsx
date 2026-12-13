import { useEffect, useRef, useState } from 'react'
import { ArenaEngine } from '../arena/arenaEngine.js'
import RadarMiniMap from './RadarMiniMap.jsx'

export default function ArenaView({ matchConfig, settings, onExit }) {
  const canvasRef = useRef(null)
  const engineRef = useRef(null)
  const [hud, setHud] = useState(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const engine = new ArenaEngine(canvas, matchConfig.net, matchConfig, setHud)
    engineRef.current = engine
    engine.mount()
    return () => {
      engine.destroy()
      matchConfig.net.destroy()
    }
  }, [matchConfig])

  useEffect(() => {
    engineRef.current?.applySettings(settings)
  }, [settings])

  const me = hud?.me

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#120906]">
      <canvas
        ref={canvasRef}
        style={{ filter: `brightness(${settings.brightness}%)` }}
        className={`w-full h-full block ${!hud?.paused && !hud?.winner ? 'cursor-none' : 'cursor-default'}`}
      />

      {/* Top HUD */}
      {me && (
        <div className="pointer-events-none absolute inset-x-0 top-0 p-3 flex items-start justify-between gap-4">
          {/* Left: Vitality & Booster Gas Bar */}
          <div className="brass-panel rounded-md px-3.5 py-2.5 min-w-[260px]">
            <div className="flex justify-between text-xs font-bold text-[#f3cf8a] mb-1">
              <span>VITALITY</span>
              <span>{Math.ceil(me.hp)} / 100</span>
            </div>
            <div className="h-3 bg-[#120905] border border-[#8e6029] rounded-sm overflow-hidden mb-2">
              <div
                className="h-full transition-all duration-75"
                style={{
                  width: `${me.hp}%`,
                  background: me.hp > 35 ? 'linear-gradient(90deg,#c92a2a,#ff6b35)' : '#ff2a2a',
                }}
              />
            </div>

            <div className="flex justify-between text-[11px] font-bold text-[#9be7f5] mb-1">
              <span>BOOSTER GAS [W / Space]</span>
              <span>{Math.round(me.gas)}%</span>
            </div>
            <div className="h-2.5 bg-[#120905] border border-[#3b8a9e] rounded-sm overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#228be6] to-[#66d9e8] transition-all duration-75"
                style={{ width: `${me.gas}%` }}
              />
            </div>
          </div>

          {/* Center: Live K/D & Kill Limit */}
          <div className="brass-panel rounded-md px-5 py-2 text-center">
            <div className="font-western text-sm text-[#ffd984]">DEADWOOD CANYON ARENA</div>
            <div className="text-xs text-[#f5dfb3] mt-0.5">
              KILLS: <strong className="text-[#6ef293]">{me.kills}</strong> / {hud.killLimit} · DEATHS:{' '}
              <strong className="text-[#ff7a5c]">{me.deaths}</strong> · [TAB] Scoreboard
            </div>
          </div>

          {/* Right: Circular Radar Mini-Map + Kill Feed */}
          <div className="flex flex-col items-end gap-2">
            <div className="flex items-start gap-2">
              <div className="pointer-events-auto flex flex-col gap-1">
                <button
                  onClick={() => {
                    if (engineRef.current) {
                      engineRef.current.paused = !engineRef.current.paused
                      engineRef.current._emitHud()
                    }
                  }}
                  className="brass-panel rounded px-2.5 py-1 text-[11px] font-bold text-[#ffe082] cursor-pointer"
                >
                  [ESC] MENU
                </button>
              </div>
              <RadarMiniMap radar={hud.radar} />
            </div>

            {/* Live Kill Feed */}
            <div className="flex flex-col items-end gap-1">
              {hud.killFeed?.map((k) => (
                <div
                  key={k.id}
                  className="bg-black/70 border border-[#7c5024] rounded px-2.5 py-1 text-[11px] text-[#ffe5a3]"
                >
                  <strong className="text-[#6ef293]">{k.killer}</strong>{' '}
                  <span className="text-[#d9a441]">[{k.weapon}]</span> ➔{' '}
                  <strong className="text-[#ff7a5c]">{k.victim}</strong>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Floor Weapon Pickup Prompt */}
      {hud?.nearPrompt && !me?.dead && (
        <div className="pointer-events-none absolute bottom-20 left-1/2 -translate-x-1/2 bg-black/80 border-2 border-[#f0b854] rounded px-4 py-1.5 font-western text-sm text-[#ffe5a3]">
          {hud.nearPrompt}
        </div>
      )}

      {/* Bottom Weapon Slots & Dynamite */}
      {me && (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 p-3 flex items-end justify-between">
          <div className="flex items-center gap-2">
            <div
              className={`brass-panel rounded-md px-3 py-1.5 ${
                me.activeSlot === 1 ? 'ring-2 ring-[#ffe082]' : 'opacity-70'
              }`}
            >
              <div className="text-[10px] text-[#d9a85c]">[1]</div>
              <div className="font-western text-xs text-[#ffe5a3]">SIX-SHOOTER</div>
              <div className="text-xs font-bold">∞</div>
            </div>
            <div
              className={`brass-panel rounded-md px-3 py-1.5 min-w-[125px] ${
                me.activeSlot === 2 ? 'ring-2 ring-[#ffe082]' : 'opacity-70'
              }`}
            >
              <div className="text-[10px] text-[#d9a85c]">[2] FLOOR GUN</div>
              <div className="font-western text-xs text-[#ffe5a3]">
                {me.secondaryWeapon || 'EMPTY'}
              </div>
              <div className="text-xs font-bold">{me.secondaryWeapon ? me.secondaryAmmo : '—'}</div>
            </div>
          </div>

          <div className="brass-panel rounded-md px-4 py-2">
            <div className="text-[10px] uppercase text-[#e0ad60]">Dynamite [G / Q]</div>
            <div className="font-western text-lg text-[#ff8243]">× {me.dynamite}</div>
          </div>
        </div>
      )}

      {/* 3-Second Respawn Countdown Banner */}
      {me?.dead && !hud?.winner && (
        <div className="pointer-events-none absolute inset-0 bg-black/45 flex items-center justify-center">
          <div className="wanted-poster rounded-lg px-8 py-5 text-center">
            <div className="text-xs uppercase font-bold tracking-widest text-[#9e261b]">
              Eliminated By
            </div>
            <div className="font-western text-3xl text-[#2a1207] my-1">{me.killedBy}</div>
            <div className="text-sm font-bold text-[#4a2611]">
              Respawning with 100% HP &amp; Booster Gas in {me.respawnSec}s...
            </div>
          </div>
        </div>
      )}

      {/* K/D Leaderboard Overlay (Hold TAB or Match Victory) */}
      {hud?.showScoreboard && (
        <div className="absolute inset-0 bg-black/65 flex items-center justify-center p-4">
          <div className="wanted-poster rounded-lg max-w-xl w-full p-6">
            <h2 className="font-western text-3xl text-center text-[#2a1207] mb-1">
              {hud.winner ? `VICTORY: ${hud.winner.name.toUpperCase()}!` : 'DEADWOOD K/D SCOREBOARD'}
            </h2>
            <div className="text-center text-xs font-bold text-[#5c3014] mb-4">
              Kill Limit: {hud.killLimit}
            </div>

            <div className="bg-[#e6ca96]/85 border-2 border-[#6e3d1c] rounded overflow-hidden mb-4">
              <div className="grid grid-cols-[44px_1fr_70px_70px_70px] bg-[#4e2a13] text-[#ffe5a3] text-xs font-bold px-3 py-2">
                <span>#</span>
                <span>OUTLAW</span>
                <span className="text-right">KILLS</span>
                <span className="text-right">DEATHS</span>
                <span className="text-right">K/D</span>
              </div>
              {hud.leaderboard?.map((row, idx) => (
                <div
                  key={row.id}
                  className="grid grid-cols-[44px_1fr_70px_70px_70px] items-center px-3 py-2 text-sm border-t border-[#8c5930]"
                >
                  <span className="font-western">{idx + 1}</span>
                  <span className="flex items-center gap-2 font-bold">
                    <span className="w-3 h-3 rounded-full" style={{ backgroundColor: row.color }} />
                    {row.name}
                    {row.isBot && <span className="text-[10px] text-[#6e3d1c]">[BOT]</span>}
                  </span>
                  <span className="text-right font-bold text-[#2f6e38]">{row.kills}</span>
                  <span className="text-right font-bold text-[#9e261b]">{row.deaths}</span>
                  <span className="text-right font-bold">{row.kd}</span>
                </div>
              ))}
            </div>

            {hud.winner && (
              <button
                onClick={onExit}
                className="w-full font-western text-lg py-3 rounded bg-[#9e261b] text-[#ffe9b8] border-2 border-[#3b120c] cursor-pointer"
              >
                RETURN TO MAIN MENU
              </button>
            )}
          </div>
        </div>
      )}

      {/* Arena Pause Menu */}
      {hud?.paused && !hud?.winner && (
        <div className="absolute inset-0 bg-black/65 flex items-center justify-center p-4">
          <div className="wanted-poster rounded-lg p-6 text-center w-80">
            <h2 className="font-western text-3xl text-[#2a1207] mb-4">ARENA PAUSED</h2>
            <div className="flex flex-col gap-2.5">
              <button
                onClick={() => {
                  if (engineRef.current) {
                    engineRef.current.paused = false
                    engineRef.current._emitHud()
                  }
                }}
                className="font-western py-2.5 rounded bg-[#9e261b] text-[#ffe9b8] border-2 border-[#3b120c] cursor-pointer"
              >
                RESUME SHOOTOUT
              </button>
              <button
                onClick={onExit}
                className="font-western py-2.5 rounded bg-[#4e2a13] text-[#ffe9b8] border-2 border-[#2a1306] cursor-pointer"
              >
                LEAVE ARENA
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
