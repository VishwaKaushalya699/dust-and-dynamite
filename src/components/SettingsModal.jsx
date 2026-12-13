import { useState } from 'react'
import { DIFFICULTIES } from '../game/settings.js'

export default function SettingsModal({
  settings,
  onUpdate,
  isFullscreen,
  onToggleFullscreen,
  onResetProgress,
  onClose,
}) {
  const [confirmReset, setConfirmReset] = useState(false)
  const diffList = Object.values(DIFFICULTIES)

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="wanted-poster rounded-lg max-w-2xl w-full p-6 max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b-2 border-[#6e3d1c] pb-3 mb-4">
          <div>
            <div className="text-[10px] tracking-[0.3em] uppercase font-bold text-[#6e3d1c]">
              Camp &amp; Gear Configuration
            </div>
            <h2 className="font-western text-3xl text-[#2a1207] leading-none mt-0.5">SETTINGS</h2>
          </div>
          <button
            onClick={onClose}
            className="font-western text-sm px-3.5 py-1.5 rounded bg-[#4e2a13] text-[#ffe9b8] border-2 border-[#2a1306] cursor-pointer hover:brightness-110"
          >
            CLOSE
          </button>
        </div>

        <div className="space-y-4 text-sm">
          {/* Brightness Slider + Live Preview Box */}
          <div className="bg-[#e6ca96]/80 border-2 border-[#6e3d1c] rounded p-3.5">
            <div className="flex items-center justify-between gap-4">
              <div className="flex-1">
                <div className="flex justify-between font-bold text-[#2a1207] mb-1">
                  <span>Canvas Brightness</span>
                  <span>{settings.brightness}%</span>
                </div>
                <input
                  type="range"
                  min={50}
                  max={150}
                  value={settings.brightness}
                  onChange={(e) => onUpdate({ brightness: Number(e.target.value) })}
                  className="w-full accent-[#9e261b] cursor-pointer"
                />
                <div className="flex justify-between text-[11px] text-[#5c3014] mt-0.5">
                  <span>50% (Moody)</span>
                  <span>100% (Default)</span>
                  <span>150% (Bright Mine/Night)</span>
                </div>
              </div>
              {/* Live Preview Box */}
              <div className="w-28 h-16 rounded border-2 border-[#2a1306] overflow-hidden shrink-0 bg-[#120906]">
                <div
                  className="w-full h-full flex flex-col justify-between p-1.5"
                  style={{
                    filter: `brightness(${settings.brightness}%)`,
                    background: 'linear-gradient(180deg, #3b1716 0%, #8f3a20 65%, #3d2112 100%)',
                  }}
                >
                  <div className="w-5 h-5 rounded-full bg-[#ffd47e] self-end opacity-90" />
                  <div className="text-[9px] font-bold text-[#ffe3a3] tracking-wider">PREVIEW</div>
                </div>
              </div>
            </div>
          </div>

          {/* Difficulty Selector */}
          <div className="bg-[#e6ca96]/80 border-2 border-[#6e3d1c] rounded p-3.5">
            <div className="font-bold text-[#2a1207] mb-2">Difficulty Level</div>
            <div className="grid grid-cols-3 gap-2">
              {diffList.map((d) => {
                const active = settings.difficulty === d.id
                return (
                  <button
                    key={d.id}
                    onClick={() => onUpdate({ difficulty: d.id })}
                    className={`rounded p-2 text-left border-2 transition cursor-pointer ${
                      active
                        ? 'bg-[#9e261b] text-[#ffe9b8] border-[#2b0d08] shadow-md'
                        : 'bg-[#f2ddb3] text-[#2a1207] border-[#7a4b26] hover:bg-[#fae8c3]'
                    }`}
                  >
                    <div className="font-western text-sm">{d.label}</div>
                    <div className={`text-[10px] uppercase font-bold ${active ? 'text-[#ffd466]' : 'text-[#6e3d1c]'}`}>
                      {d.tag}
                    </div>
                  </button>
                )
              })}
            </div>
            <p className="text-xs text-[#4a2611] mt-2">
              {DIFFICULTIES[settings.difficulty]?.summary}
            </p>
          </div>

          {/* Audio Controls */}
          <div className="bg-[#e6ca96]/80 border-2 border-[#6e3d1c] rounded p-3.5 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="font-bold text-[#2a1207]">Audio &amp; Frontier Score</span>
              <button
                onClick={() => onUpdate({ muted: !settings.muted })}
                className={`text-xs font-bold px-3 py-1 rounded border cursor-pointer ${
                  settings.muted
                    ? 'bg-[#9e261b] text-[#ffe9b8] border-[#2b0d08]'
                    : 'bg-[#2f6e38] text-[#e6ffe8] border-[#16361b]'
                }`}
              >
                {settings.muted ? 'MUTED' : 'AUDIO ACTIVE'}
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <div className="flex justify-between text-xs font-bold text-[#4a2611] mb-1">
                  <span>SFX Volume</span>
                  <span>{settings.sfxVolume}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={settings.sfxVolume}
                  onChange={(e) => onUpdate({ sfxVolume: Number(e.target.value) })}
                  className="w-full accent-[#9e261b] cursor-pointer"
                />
              </div>
              <div>
                <div className="flex justify-between text-xs font-bold text-[#4a2611] mb-1">
                  <span>BGM Volume</span>
                  <span>{settings.bgmVolume}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={settings.bgmVolume}
                  onChange={(e) => onUpdate({ bgmVolume: Number(e.target.value) })}
                  className="w-full accent-[#9e261b] cursor-pointer"
                />
              </div>
            </div>
          </div>

          {/* Display, Screen Shake & Reset Progress */}
          <div className="bg-[#e6ca96]/80 border-2 border-[#6e3d1c] rounded p-3.5 flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-2">
              <button
                onClick={onToggleFullscreen}
                className="font-western text-xs px-3 py-2 rounded bg-[#4e2a13] text-[#ffe9b8] border-2 border-[#2a1306] cursor-pointer"
              >
                {isFullscreen ? 'EXIT FULLSCREEN [F]' : 'FULLSCREEN [F]'}
              </button>
              <button
                onClick={() => onUpdate({ screenShake: !settings.screenShake })}
                className={`font-western text-xs px-3 py-2 rounded border-2 cursor-pointer ${
                  settings.screenShake
                    ? 'bg-[#2f6e38] text-[#e6ffe8] border-[#16361b]'
                    : 'bg-[#5c4a3a] text-[#e6d5bc] border-[#2e231a]'
                }`}
              >
                SCREEN SHAKE: {settings.screenShake ? 'ON' : 'OFF'}
              </button>
            </div>

            <div>
              {!confirmReset ? (
                <button
                  onClick={() => setConfirmReset(true)}
                  className="font-western text-xs px-3 py-2 rounded bg-[#7a1e15] text-[#ffe9b8] border-2 border-[#2b0d08] cursor-pointer hover:brightness-110"
                >
                  RESET PROGRESS
                </button>
              ) : (
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-bold text-[#7a1e15]">Erase all?</span>
                  <button
                    onClick={() => {
                      onResetProgress()
                      setConfirmReset(false)
                    }}
                    className="font-western text-xs px-2.5 py-1.5 rounded bg-[#9e261b] text-[#ffe9b8] border border-[#2b0d08] cursor-pointer"
                  >
                    YES
                  </button>
                  <button
                    onClick={() => setConfirmReset(false)}
                    className="font-western text-xs px-2.5 py-1.5 rounded bg-[#5c3519] text-[#ffe9b8] border border-[#2b0d08] cursor-pointer"
                  >
                    NO
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
