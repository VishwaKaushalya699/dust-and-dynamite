import { useEffect, useRef, useState } from 'react'
import ArenaView from './components/ArenaView.jsx'
import ControlsModal from './components/ControlsModal.jsx'
import LoadingScreen from './components/LoadingScreen.jsx'
import OnlineLobby from './components/OnlineLobby.jsx'
import OutlawPortrait from './components/OutlawPortrait.jsx'
import SettingsModal from './components/SettingsModal.jsx'
import StartScreen from './components/StartScreen.jsx'
import { WEAPONS } from './game/constants.js'
import { GameEngine } from './game/engine.js'
import { MAPS } from './game/level.js'
import { DIFFICULTIES, loadSettings } from './game/settings.js'

const INITIAL_HUD = {
  state: 'title',
  hp: 100,
  maxHp: 100,
  rollReady: 1,
  kickReady: 1,
  weaponIdx: 0,
  weaponName: WEAPONS[0].name,
  weaponShort: WEAPONS[0].short,
  ammo: '∞',
  allAmmo: {
    repeater: WEAPONS[1].startAmmo,
    shotgun: WEAPONS[2].startAmmo,
    coachgun: WEAPONS[3].startAmmo,
  },
  dynamite: 3,
  mapId: 1,
  mapCode: '01',
  totalStages: 10,
  mapName: MAPS[0].name,
  timeOfDay: MAPS[0].timeOfDay,
  mapProgress: 0,
  hasBossMap: false,
  inAmbush: false,
  remainingInZone: 0,
  score: 0,
  highScore: 0,
  kills: 0,
  combo: 0,
  comboMult: 1,
  muted: false,
  musicOn: true,
  isFullscreen: false,
  boss: null,
  campaign: { unlockedMap: 1, completedMaps: [], highScore: 0, mapBest: {} },
  stageSummary: null,
}

export default function App() {
  const canvasRef = useRef(null)
  const engineRef = useRef(null)

  const [hud, setHud] = useState(INITIAL_HUD)
  const [settings, setSettings] = useState(() => loadSettings())
  const [menuView, setMenuView] = useState('main') // 'main' | 'mapselect' | 'onlinelobby' | 'arena'
  const [arenaMatch, setArenaMatch] = useState(null)
  const [selectedMapId, setSelectedMapId] = useState(1)

  const [showSettings, setShowSettings] = useState(false)
  const [showControls, setShowControls] = useState(false)

  // Stylized Loading Screen state (initial boot + map transitions)
  const [loading, setLoading] = useState({
    active: true,
    title: 'DUST & DYNAMITE',
    subtitle: '1890s Wild West Frontier',
    progress: 0,
  })

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const engine = new GameEngine(canvas, (nextHud) => {
      setHud(nextHud)
    })
    engineRef.current = engine
    engine.mount()
    return () => engine.destroy()
  }, [])

  // Initial boot loading bar
  useEffect(() => {
    let p = 0
    const id = setInterval(() => {
      p += 14
      if (p >= 100) {
        clearInterval(id)
        setLoading((prev) => ({ ...prev, active: false, progress: 100 }))
      } else {
        setLoading((prev) => ({ ...prev, progress: p }))
      }
    }, 65)
    return () => clearInterval(id)
  }, [])

  useEffect(() => {
    if (hud.campaign?.unlockedMap && selectedMapId > hud.campaign.unlockedMap) {
      setSelectedMapId(hud.campaign.unlockedMap)
    }
  }, [hud.campaign?.unlockedMap, selectedMapId])

  const updateSettings = (patch) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch }
      engineRef.current?.applySettings(next)
      return next
    })
  }

  const launchMapWithLoading = (mapId, carryOver = null) => {
    const meta = MAPS.find((m) => m.id === mapId) || MAPS[0]
    setLoading({
      active: true,
      title: `STAGE ${meta.id}: ${meta.name.toUpperCase()}`,
      subtitle: meta.subtitle,
      progress: 0,
    })
    let p = 0
    const id = setInterval(() => {
      p += 18
      if (p >= 100) {
        clearInterval(id)
        engineRef.current?.startMap(mapId, carryOver)
        setLoading((prev) => ({ ...prev, active: false, progress: 100 }))
      } else {
        setLoading((prev) => ({ ...prev, progress: p }))
      }
    }, 55)
  }

  const handleStartLatest = () => {
    const targetId = hud.campaign?.unlockedMap || 1
    launchMapWithLoading(targetId)
  }

  const handleContinueNext = () => {
    const nextId = hud.mapId + 1
    if (nextId > MAPS.length) {
      engineRef.current?.returnToMenu()
      setMenuView('mapselect')
      return
    }
    const eng = engineRef.current
    const carryOver = eng
      ? {
          score: eng.score,
          hp: eng.player.hp,
          weaponIdx: eng.player.weaponIdx,
          dynamite: eng.player.dynamite,
          ammo: { ...eng.player.ammo },
        }
      : null
    launchMapWithLoading(nextId, carryOver)
  }

  const returnToMainMenu = () => {
    setShowSettings(false)
    setShowControls(false)
    engineRef.current?.returnToMenu()
    setMenuView('main')
  }

  const togglePause = () => engineRef.current?.togglePause()
  const toggleFullscreen = () => engineRef.current?.toggleFullscreen()
  const selectWeapon = (idx) => engineRef.current?._switchWeapon(idx)

  const selectedMap = MAPS.find((m) => m.id === selectedMapId) || MAPS[0]
  const unlockedMap = hud.campaign?.unlockedMap || 1
  const completedMaps = hud.campaign?.completedMaps || []
  const diffMeta = DIFFICULTIES[settings.difficulty] || DIFFICULTIES.outlaw

  if (menuView === 'arena' && arenaMatch) {
    return (
      <ArenaView
        matchConfig={arenaMatch}
        settings={settings}
        onExit={() => {
          setArenaMatch(null)
          setMenuView('main')
        }}
      />
    )
  }

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#120906]">
      {/* Live Canvas World with Real-Time Brightness Filter */}
      <canvas
        ref={canvasRef}
        style={{ filter: `brightness(${settings.brightness}%)` }}
        className={`w-full h-full block ${hud.state === 'playing' && !loading.active ? 'cursor-none' : 'cursor-default'}`}
      />

      {/* Top HUD Bar */}
      {hud.state !== 'title' && !loading.active && (
        <div className="pointer-events-none absolute inset-x-0 top-0 p-3 flex items-start justify-between gap-4">
          {/* Left: Outlaw Portrait + Vitality + Dodge/Boot */}
          <div className="brass-panel rounded-md p-2 flex items-center gap-2.5 min-w-[295px]">
            <OutlawPortrait className="w-14 h-14 shrink-0 rounded border border-[#c98e3e] shadow" />
            <div className="flex-1">
              <div className="flex items-center justify-between text-xs uppercase tracking-wider text-[#f3cf8a] mb-1">
                <div className="flex items-center gap-1.5">
                  <span>Vitality</span>
                  {settings.difficulty === 'deadeye' && (
                    <span className="px-1.5 py-0.5 rounded bg-[#d9a441] text-[#1f0d05] text-[9px] font-black tracking-wider">
                      DEADEYE
                    </span>
                  )}
                </div>
                <span className="font-bold">{Math.ceil(hud.hp)} / {hud.maxHp}</span>
              </div>
              <div className="h-3.5 w-full bg-[#120905] border border-[#8e6029] rounded-sm overflow-hidden">
                <div
                  className="h-full transition-all duration-100"
                  style={{
                    width: `${(hud.hp / hud.maxHp) * 100}%`,
                    background: hud.hp > 35 ? 'linear-gradient(90deg, #c92a2a, #ff6b35)' : '#ff2a2a',
                  }}
                />
              </div>
              <div className="mt-2 grid grid-cols-2 gap-2 text-[11px] text-[#e6c690]">
                <div>
                  <div className="flex justify-between mb-0.5">
                    <span>DODGE [Shift]</span>
                    <span>{hud.rollReady >= 1 ? 'READY' : '...'}</span>
                  </div>
                  <div className="h-1.5 bg-[#120905] rounded-full overflow-hidden">
                    <div className="h-full bg-[#66d9e8]" style={{ width: `${hud.rollReady * 100}%` }} />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between mb-0.5">
                    <span>BOOT [E/RMB]</span>
                    <span>{hud.kickReady >= 1 ? 'READY' : '...'}</span>
                  </div>
                  <div className="h-1.5 bg-[#120905] rounded-full overflow-hidden">
                    <div className="h-full bg-[#ffd43b]" style={{ width: `${hud.kickReady * 100}%` }} />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Center: Map Name, Stage Progress Bar & Boss HP */}
          <div className="flex flex-col items-center gap-2 min-w-[300px] max-w-[440px] flex-1">
            <div className="brass-panel rounded-md px-4 py-2 w-full">
              <div className="flex items-center justify-between gap-3 mb-1">
                <span className="font-western text-sm text-[#ffd984] truncate">
                  STAGE {hud.mapCode || String(hud.mapId).padStart(2, '0')} / {hud.totalStages || 10} · {hud.mapName.toUpperCase()}
                </span>
                <span className="text-[11px] uppercase tracking-wider text-[#f5b963] whitespace-nowrap">
                  {hud.inAmbush
                    ? `AMBUSH: ${hud.remainingInZone} LEFT`
                    : `${Math.round(hud.mapProgress * 100)}%`}
                </span>
              </div>
              <div className="relative h-2.5 bg-[#120905] border border-[#8e6029] rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-[#b87324] to-[#ffe07d] transition-all duration-100"
                  style={{ width: `${hud.mapProgress * 100}%` }}
                />
              </div>
              <div className="flex justify-between text-[10px] text-[#cfa76b] mt-0.5">
                <span>START</span>
                <span>{hud.hasBossMap ? 'FINAL BOSS: BLACKWOOD' : 'STAGE BOSS ➔'}</span>
              </div>
            </div>

            {hud.boss && (
              <div className="brass-panel rounded-md px-4 py-1.5 w-full">
                <div className="flex justify-between text-xs font-western text-[#ff924c] mb-1">
                  <span>{hud.boss.name}</span>
                  <span>PHASE {hud.boss.phase}</span>
                </div>
                <div className="h-3 bg-[#140805] border border-[#b56728] rounded-sm overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-[#b82018] via-[#ff6a1a] to-[#ffbe3d]"
                    style={{ width: `${Math.max(0, (hud.boss.hp / hud.boss.maxHp) * 100)}%` }}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Right: Bounty Score + Pause [II], Fullscreen [F], Quick Mute */}
          <div className="flex items-start gap-2">
            <div className="brass-panel rounded-md px-3.5 py-2 text-right min-w-[155px]">
              <div className="flex items-center justify-end gap-1.5">
                {hud.combo >= 2 && (
                  <span className="px-1.5 py-0.5 rounded bg-[#ff6a1a] text-[#fff8d6] text-[10px] font-black tracking-wider animate-pulse">
                    STREAK ×{hud.combo} ({hud.comboMult}x)
                  </span>
                )}
                <span className="text-[11px] uppercase tracking-wider text-[#d9b272]">Bounty</span>
              </div>
              <div className="font-western text-xl text-[#ffe394] leading-tight">
                ${hud.score.toLocaleString()}
              </div>
              <div className="text-[11px] text-[#c49758]">
                BEST: ${hud.highScore.toLocaleString()}
              </div>
            </div>
            <div className="pointer-events-auto flex flex-col gap-1">
              <div className="flex gap-1">
                <button
                  onClick={togglePause}
                  className="brass-panel rounded px-2.5 py-1 text-[11px] font-bold text-[#ffe082] hover:brightness-125 cursor-pointer"
                  title="Pause [ESC]"
                >
                  [II] PAUSE
                </button>
                <button
                  onClick={toggleFullscreen}
                  className="brass-panel rounded px-2 py-1 text-[11px] text-[#ffe082] hover:brightness-125 cursor-pointer"
                  title="Toggle Fullscreen [F]"
                >
                  {hud.isFullscreen ? 'EXIT [F]' : '[F]'}
                </button>
              </div>
              <button
                onClick={() => updateSettings({ muted: !settings.muted })}
                className="brass-panel rounded px-2.5 py-1 text-[11px] text-[#f5d79b] hover:brightness-125 cursor-pointer"
              >
                {settings.muted ? 'AUDIO: MUTED' : 'AUDIO: ON'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bottom Brass Arsenal & Dynamite Bar */}
      {hud.state === 'playing' && !loading.active && (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 p-3 flex items-end justify-between">
          <div className="pointer-events-auto flex items-center gap-2">
            {WEAPONS.map((w, idx) => {
              const active = hud.weaponIdx === idx
              const ammoVal = w.ammoKey ? hud.allAmmo[w.ammoKey] : '∞'
              return (
                <button
                  key={w.id}
                  onClick={() => selectWeapon(idx)}
                  className={`brass-panel rounded-md px-3 py-1.5 text-left transition cursor-pointer ${
                    active ? 'ring-2 ring-[#ffe082] scale-105' : 'opacity-75 hover:opacity-100'
                  }`}
                >
                  <div className="text-[10px] text-[#d9a85c]">[{idx + 1}]</div>
                  <div className="font-western text-xs text-[#ffe5a3]">{w.short}</div>
                  <div className="text-xs font-bold text-[#fff]">{ammoVal}</div>
                </button>
              )
            })}
          </div>

          <div className="brass-panel rounded-md px-4 py-2 flex items-center gap-3">
            <div>
              <div className="text-[10px] uppercase tracking-wider text-[#e0ad60]">Dynamite [G / Q]</div>
              <div className="font-western text-lg text-[#ff8243]">× {hud.dynamite}</div>
            </div>
            <div className="text-[11px] text-[#d4b078] border-l border-[#6f4822] pl-3">
              Hold G/Q to aim arc
            </div>
          </div>
        </div>
      )}

      {/* MAIN_MENU State: Full-Viewport Crimson, Gold & Ink-Black Cover Screen */}
      {hud.state === 'title' && menuView === 'main' && !loading.active && (
        <StartScreen
          diffMeta={diffMeta}
          highScore={hud.highScore}
          unlockedMap={unlockedMap}
          isFullscreen={hud.isFullscreen}
          onStartGame={handleStartLatest}
          onOpenMapSelect={() => setMenuView('mapselect')}
          onOpenOnlineLobby={() => setMenuView('onlinelobby')}
          onOpenSettings={() => setShowSettings(true)}
          onOpenControls={() => setShowControls(true)}
          onToggleFullscreen={toggleFullscreen}
        />
      )}

      {/* ONLINE_LOBBY State */}
      {hud.state === 'title' && menuView === 'onlinelobby' && !loading.active && (
        <OnlineLobby
          onLaunchMatch={(cfg) => {
            setArenaMatch(cfg)
            setMenuView('arena')
          }}
          onBack={() => setMenuView('main')}
        />
      )}

      {/* FRONTIER MAP SELECT State */}
      {hud.state === 'title' && menuView === 'mapselect' && !loading.active && (
        <div className="absolute inset-0 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="wanted-poster rounded-lg max-w-5xl w-full p-6 flex flex-col gap-4">
            <div className="flex items-center justify-between gap-4 border-b-2 border-[#6e3d1c] pb-3">
              <div className="flex items-center gap-3">
                <OutlawPortrait className="w-14 h-14 rounded-md border-2 border-[#2a1207] shrink-0" />
                <div>
                  <div className="text-xs tracking-[0.3em] font-bold uppercase text-[#5c3014]">
                    10-Stage Frontier Trail
                  </div>
                  <h2 className="font-western text-3xl md:text-4xl text-[#2a1207] leading-none mt-0.5">
                    FRONTIER MAP SELECT
                  </h2>
                </div>
              </div>
              <button
                onClick={() => setMenuView('main')}
                className="font-western text-sm px-4 py-2 rounded bg-[#4e2a13] text-[#f5dfb3] border-2 border-[#2a1306] cursor-pointer hover:brightness-110"
              >
                ← BACK TO MENU
              </button>
            </div>

            {/* Interactive Western Trail Map */}
            <div className="relative h-56 md:h-64 rounded border-2 border-[#6e3d1c] bg-[#d9b882] overflow-hidden shadow-inner">
              <svg className="absolute inset-0 w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="none">
                <polyline
                  points={MAPS.map((m) => `${m.trailPos.x},${m.trailPos.y}`).join(' ')}
                  fill="none"
                  stroke="#6b3b19"
                  strokeWidth="1.2"
                  strokeDasharray="2.5 2"
                />
              </svg>

              {MAPS.map((m) => {
                const isUnlocked = m.id <= unlockedMap
                const isCompleted = completedMaps.includes(m.id)
                const isSelected = selectedMapId === m.id
                return (
                  <button
                    key={m.id}
                    disabled={!isUnlocked}
                    onClick={() => setSelectedMapId(m.id)}
                    style={{ left: `${m.trailPos.x}%`, top: `${m.trailPos.y}%` }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center ${
                      isUnlocked ? 'cursor-pointer' : 'cursor-not-allowed opacity-55'
                    }`}
                  >
                    <div
                      className={`w-9 h-9 rounded-full border-3 flex items-center justify-center font-western text-xs shadow-md transition ${
                        isSelected
                          ? 'bg-[#9e261b] text-[#ffe8b3] border-[#2b0d08] scale-115 ring-4 ring-[#ffcf66]/70'
                          : isCompleted
                          ? 'bg-[#2f6e38] text-[#e6ffe8] border-[#16361b]'
                          : isUnlocked
                          ? 'bg-[#c98b36] text-[#2a1407] border-[#42230c]'
                          : 'bg-[#5c4a3a] text-[#cbb89d] border-[#2e231a]'
                      }`}
                    >
                      {isCompleted ? '✓' : isUnlocked ? m.code : '🔒'}
                    </div>
                    <span className="mt-1 px-1.5 py-0.5 rounded bg-[#2a1509]/90 text-[#f5dfb3] text-[9px] md:text-[10px] font-bold whitespace-nowrap shadow">
                      {m.code}. {m.name}
                    </span>
                  </button>
                )
              })}
            </div>

            <div className="grid md:grid-cols-[1.35fr_1fr] gap-4 items-center">
              <div className="bg-[#e6ca96]/80 border-2 border-[#6e3d1c] rounded p-3.5">
                <div className="flex items-center justify-between mb-1 gap-2">
                  <span className="font-western text-lg text-[#2a1207]">
                    Stage {selectedMap.code}: {selectedMap.name}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-[#704120] text-[#ffe099]">
                      {selectedMap.timeOfDay}
                    </span>
                    <span className="text-xs font-bold uppercase px-2 py-0.5 rounded bg-[#4a2611] text-[#ffe099]">
                      {completedMaps.includes(selectedMap.id) ? 'COMPLETED' : 'UNLOCKED'}
                    </span>
                  </div>
                </div>
                <p className="text-xs md:text-sm text-[#4a2611] mb-2">{selectedMap.description}</p>
                <div className="text-xs text-[#5c3014] flex justify-between">
                  <span>
                    Stage Best Bounty:{' '}
                    <strong>${(hud.campaign?.mapBest?.[selectedMap.id] || 0).toLocaleString()}</strong>
                  </span>
                  <span>Difficulty: <strong>{diffMeta.label}</strong></span>
                </div>
              </div>

              <button
                onClick={() => launchMapWithLoading(selectedMap.id)}
                className="font-western text-2xl py-4 rounded bg-[#9e261b] hover:bg-[#b82e21] text-[#ffe9b8] border-2 border-[#3b120c] shadow-lg cursor-pointer transition"
              >
                RIDE OUT — STAGE {selectedMap.id}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Stage Cleared Wanted Poster */}
      {hud.state === 'stageclear' && hud.stageSummary && !loading.active && (
        <div className="absolute inset-0 bg-black/70 flex items-center justify-center p-4">
          <div className="wanted-poster rounded-lg p-7 text-center max-w-md w-full">
            <div className="text-xs tracking-[0.3em] font-bold uppercase text-[#2f6e38]">
              Frontier Trail Secured
            </div>
            <h2 className="font-western text-4xl mt-1 mb-1 text-[#2a1207]">STAGE CLEARED!</h2>
            <div className="text-sm font-bold text-[#5c3014] mb-4">{hud.stageSummary.mapName}</div>

            <div className="bg-[#e6ca96]/85 border-2 border-[#6e3d1c] rounded p-3.5 mb-5 space-y-1.5 text-sm">
              <div className="flex justify-between">
                <span>Bounty Earned:</span>
                <strong>${hud.stageSummary.bountyEarned.toLocaleString()}</strong>
              </div>
              <div className="flex justify-between">
                <span>Outlaws Felled:</span>
                <strong>{hud.stageSummary.kills}</strong>
              </div>
              <div className="flex justify-between">
                <span>Shooting Accuracy:</span>
                <strong>{hud.stageSummary.accuracy}%</strong>
              </div>
              <div className="flex justify-between">
                <span>Speed Bonus ({hud.stageSummary.elapsedSec}s):</span>
                <strong>+${hud.stageSummary.timeBonus.toLocaleString()}</strong>
              </div>
            </div>

            <div className="flex flex-col gap-2.5">
              {hud.stageSummary.hasNext ? (
                <button
                  onClick={handleContinueNext}
                  className="font-western text-lg py-3 rounded bg-[#2f6e38] hover:bg-[#388443] text-[#f2ffe8] border-2 border-[#15361a] shadow-md cursor-pointer"
                >
                  CONTINUE TO STAGE {String(hud.stageSummary.mapId + 1).padStart(2, '0')} ➔
                </button>
              ) : (
                <>
                  <div className="font-western text-base text-[#9e261b] py-1">
                    ALL 10 STAGES CLEARED — LEGEND OF THE FRONTIER!
                  </div>
                  <button
                    onClick={() => launchMapWithLoading(1)}
                    className="font-western text-base py-2.5 rounded bg-[#2f6e38] hover:bg-[#388443] text-[#f2ffe8] border-2 border-[#15361a] shadow-md cursor-pointer"
                  >
                    REPLAY CAMPAIGN (STAGE 01)
                  </button>
                </>
              )}
              <button
                onClick={returnToMainMenu}
                className="font-western text-sm py-2.5 rounded bg-[#5c3519] text-[#f5dfb3] border-2 border-[#2d1709] cursor-pointer"
              >
                MAIN MENU
              </button>
            </div>
          </div>
        </div>
      )}

      {/* In-Game Pause Overlay */}
      {hud.state === 'paused' && !loading.active && (
        <div className="absolute inset-0 bg-black/65 flex items-center justify-center p-4">
          <div className="wanted-poster rounded-lg p-7 text-center w-88">
            <h2 className="font-western text-3xl mb-1 text-[#2a1207]">PAUSED</h2>
            <p className="text-xs text-[#5c3014] mb-5">
              Stage {hud.mapId}: {hud.mapName}
            </p>
            <div className="flex flex-col gap-2.5">
              <button
                onClick={togglePause}
                className="font-western py-2.5 rounded bg-[#9e261b] hover:bg-[#b82e21] text-[#ffe9b8] border-2 border-[#3b120c] cursor-pointer"
              >
                RESUME
              </button>
              <button
                onClick={() => setShowSettings(true)}
                className="font-western py-2.5 rounded bg-[#704120] hover:bg-[#854e27] text-[#ffe9b8] border-2 border-[#2d1709] cursor-pointer"
              >
                SETTINGS
              </button>
              <button
                onClick={() => setShowControls(true)}
                className="font-western py-2 rounded bg-[#5c3519] text-[#f5dfb3] border-2 border-[#2d1709] cursor-pointer"
              >
                CONTROLS
              </button>
              <button
                onClick={() => launchMapWithLoading(hud.mapId)}
                className="font-western py-2 rounded bg-[#5c3519] text-[#f5dfb3] border-2 border-[#2d1709] cursor-pointer"
              >
                RESTART STAGE
              </button>
              <button
                onClick={returnToMainMenu}
                className="font-western py-2 rounded bg-[#3b200e] text-[#f5dfb3] border-2 border-[#2d1709] cursor-pointer"
              >
                MAIN MENU
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Game Over Wanted Poster */}
      {hud.state === 'gameover' && !loading.active && (
        <div className="absolute inset-0 bg-black/75 flex items-center justify-center p-4">
          <div className="wanted-poster rounded-lg p-7 text-center max-w-md w-full">
            <div className="text-xs tracking-[0.35em] font-bold uppercase text-[#7a1e15]">
              Outlawed &amp; Outgunned
            </div>
            <h2 className="font-western text-4xl mt-1 mb-3 text-[#2a1207]">DEAD OR ALIVE</h2>
            <div className="bg-[#e6ca96]/80 border-2 border-[#6e3d1c] rounded p-3 mb-5 space-y-1 text-sm">
              <div>Stage: <strong>{hud.mapId}. {hud.mapName}</strong></div>
              <div>Outlaws Felled: <strong>{hud.kills}</strong></div>
              <div>Bounty Score: <strong>${hud.score.toLocaleString()}</strong></div>
              <div>Campaign Best: <strong>${hud.highScore.toLocaleString()}</strong></div>
            </div>
            <div className="flex flex-col gap-2.5">
              <button
                onClick={() => launchMapWithLoading(hud.mapId)}
                className="font-western text-lg px-7 py-2.5 rounded bg-[#9e261b] hover:bg-[#b82e21] text-[#ffe9b8] border-2 border-[#3b120c] shadow-md cursor-pointer"
              >
                RETRY STAGE {hud.mapId}
              </button>
              <button
                onClick={returnToMainMenu}
                className="font-western text-sm py-2 rounded bg-[#5c3519] text-[#f5dfb3] border-2 border-[#2d1709] cursor-pointer"
              >
                MAIN MENU
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Settings & Controls Modals */}
      {showSettings && (
        <SettingsModal
          settings={settings}
          onUpdate={updateSettings}
          isFullscreen={hud.isFullscreen}
          onToggleFullscreen={toggleFullscreen}
          onResetProgress={() => {
            engineRef.current?.resetCampaignProgress()
            setSelectedMapId(1)
          }}
          onClose={() => setShowSettings(false)}
        />
      )}

      {showControls && <ControlsModal onClose={() => setShowControls(false)} />}

      {/* Stylized 1890s Loading Screen */}
      {loading.active && (
        <LoadingScreen
          title={loading.title}
          subtitle={loading.subtitle}
          progress={loading.progress}
        />
      )}
    </div>
  )
}
