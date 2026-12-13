import { useEffect, useRef, useState } from 'react'
import { COAT_COLORS } from '../arena/arenaData.js'
import { ArenaNet } from '../arena/net.js'

export default function OnlineLobby({ onLaunchMatch, onBack }) {
  const netRef = useRef(null)
  const [name, setName] = useState(() => localStorage.getItem('dust_callsign') || 'Outlaw Kid')
  const [color, setColor] = useState(COAT_COLORS[0].hex)
  const [mode, setMode] = useState('choose') // 'choose' | 'host' | 'join'
  const [roomCode, setRoomCode] = useState('')
  const [joinCode, setJoinCode] = useState('')
  const [botCount, setBotCount] = useState(3)
  const [killLimit, setKillLimit] = useState(25)
  const [roster, setRoster] = useState([])
  const [status, setStatus] = useState('')
  const [copied, setCopied] = useState(false)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    localStorage.setItem('dust_callsign', name)
  }, [name])

  useEffect(() => {
    const net = new ArenaNet()
    netRef.current = net
    net.onLobby = (msg) => {
      setRoster(msg.roster || [])
      if (typeof msg.botCount === 'number') setBotCount(msg.botCount)
      if (typeof msg.killLimit === 'number') setKillLimit(msg.killLimit)
    }
    net.onStart = (msg) => {
      onLaunchMatch({
        net,
        localId: net.localId,
        name,
        color,
        isHost: net.isHost,
        botCount: msg.botCount ?? botCount,
        killLimit: msg.killLimit ?? killLimit,
        roster: msg.roster || net.roster,
      })
    }
    net.onError = (errMsg) => {
      setStatus(errMsg)
      setBusy(false)
    }
    return () => {
      // Only destroy if we didn't hand off net to ArenaView
      if (netRef.current === net && mode !== 'started') {
        net.destroy()
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleCreate = async () => {
    if (!netRef.current || busy) return
    setBusy(true)
    setStatus('Opening frontier telegraph room...')
    try {
      const { code } = await netRef.current.createRoom({
        name: name.trim() || 'Outlaw',
        color,
        botCount,
        killLimit,
      })
      setRoomCode(code)
      setMode('host')
      setStatus('')
    } catch (e) {
      setStatus(e?.message || 'Failed to create room.')
    } finally {
      setBusy(false)
    }
  }

  const handleJoin = async () => {
    if (!netRef.current || busy || joinCode.trim().length < 4) return
    setBusy(true)
    setStatus(`Connecting to room ${joinCode.trim().toUpperCase()}...`)
    try {
      const { code } = await netRef.current.joinRoom({
        code: joinCode,
        name: name.trim() || 'Outlaw',
        color,
      })
      setRoomCode(code)
      setMode('join')
      setStatus('Connected! Waiting for host to start...')
    } catch (e) {
      setStatus(e?.message || 'Could not join room.')
    } finally {
      setBusy(false)
    }
  }

  const handleHostSettingChange = (nextBots, nextLimit) => {
    setBotCount(nextBots)
    setKillLimit(nextLimit)
    netRef.current?.updateLobbySettings(nextBots, nextLimit)
  }

  const handleStartMatch = () => {
    if (!netRef.current) return
    setMode('started')
    netRef.current.broadcastStart(botCount, killLimit)
  }

  const handleCopy = () => {
    navigator.clipboard?.writeText(roomCode)
    setCopied(true)
    setTimeout(() => setCopied(false), 1600)
  }

  const handleLeave = () => {
    netRef.current?.destroy()
    onBack()
  }

  return (
    <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_35%,#6e1612_0%,#260807_62%,#0d0404_100%)] flex items-center justify-center p-4 overflow-y-auto">
      <div className="wanted-poster rounded-lg max-w-3xl w-full p-6 flex flex-col gap-4">
        <div className="flex items-center justify-between border-b-2 border-[#6e3d1c] pb-3">
          <div>
            <div className="text-[10px] tracking-[0.3em] uppercase font-bold text-[#6e3d1c]">
              Deadwood Canyon — WebRTC Multiplayer
            </div>
            <h2 className="font-western text-3xl md:text-4xl text-[#2a1207] leading-none mt-0.5">
              ONLINE ARENA LOBBY
            </h2>
          </div>
          <button
            onClick={handleLeave}
            className="font-western text-sm px-4 py-2 rounded bg-[#4e2a13] text-[#f5dfb3] border-2 border-[#2a1306] cursor-pointer hover:brightness-110"
          >
            ← BACK TO MENU
          </button>
        </div>

        {/* Outlaw Callsign & Cowboy Coat Color */}
        <div className="grid md:grid-cols-2 gap-3 bg-[#e6ca96]/85 border-2 border-[#6e3d1c] rounded p-3.5">
          <div>
            <label className="block text-xs font-bold uppercase text-[#4a2611] mb-1">
              Outlaw Callsign
            </label>
            <input
              type="text"
              maxLength={16}
              disabled={mode === 'host' || mode === 'join'}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2 rounded bg-[#fbf0d9] border-2 border-[#6e3d1c] text-[#2a1207] font-bold text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase text-[#4a2611] mb-1">
              Cowboy Coat Color
            </label>
            <div className="flex items-center gap-2 pt-1">
              {COAT_COLORS.map((c) => (
                <button
                  key={c.id}
                  disabled={mode === 'host' || mode === 'join'}
                  onClick={() => setColor(c.hex)}
                  title={c.name}
                  style={{ backgroundColor: c.hex }}
                  className={`w-8 h-8 rounded-full border-2 cursor-pointer transition ${
                    color === c.hex ? 'border-[#140805] scale-115 ring-2 ring-[#ffe082]' : 'border-[#4a2611] opacity-80'
                  }`}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Create or Join Selection */}
        {mode === 'choose' && (
          <div className="grid md:grid-cols-2 gap-4">
            <div className="bg-[#e6ca96]/85 border-2 border-[#6e3d1c] rounded p-4 flex flex-col justify-between gap-3">
              <div>
                <h3 className="font-western text-xl text-[#2a1207]">Host a Shootout</h3>
                <p className="text-xs text-[#4a2611] mt-1">
                  Create a 5-character room code, invite friends, and configure AI Outlaw Bots &amp; Kill Limit.
                </p>
              </div>
              <button
                onClick={handleCreate}
                disabled={busy}
                className="font-western text-lg py-3 rounded bg-[#9e261b] hover:bg-[#b82e21] text-[#ffe9b8] border-2 border-[#3b120c] cursor-pointer"
              >
                {busy ? 'OPENING ROOM...' : 'CREATE ROOM'}
              </button>
            </div>

            <div className="bg-[#e6ca96]/85 border-2 border-[#6e3d1c] rounded p-4 flex flex-col justify-between gap-3">
              <div>
                <h3 className="font-western text-xl text-[#2a1207]">Join a Room</h3>
                <p className="text-xs text-[#4a2611] mt-1 mb-2">
                  Enter a 5-character Room Code from your posse leader.
                </p>
                <input
                  type="text"
                  maxLength={5}
                  placeholder="e.g. DUST7"
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                  className="w-full px-3 py-2 rounded bg-[#fbf0d9] border-2 border-[#6e3d1c] text-[#2a1207] font-western text-lg tracking-widest uppercase"
                />
              </div>
              <button
                onClick={handleJoin}
                disabled={busy || joinCode.trim().length < 4}
                className="font-western text-lg py-3 rounded bg-[#2f6e38] hover:bg-[#388443] disabled:opacity-50 text-[#f2ffe8] border-2 border-[#15361a] cursor-pointer"
              >
                {busy ? 'JOINING...' : 'JOIN ROOM'}
              </button>
            </div>
          </div>
        )}

        {/* Active Host / Client Lobby */}
        {(mode === 'host' || mode === 'join') && (
          <div className="bg-[#e6ca96]/85 border-2 border-[#6e3d1c] rounded p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#8c5930] pb-3">
              <div>
                <div className="text-[10px] uppercase font-bold text-[#5c3014]">Room Invite Code</div>
                <div className="font-western text-3xl tracking-widest text-[#9e261b]">{roomCode}</div>
              </div>
              <button
                onClick={handleCopy}
                className="font-western text-xs px-3.5 py-2 rounded bg-[#4e2a13] text-[#ffe9b8] border-2 border-[#2a1306] cursor-pointer"
              >
                {copied ? 'COPIED ✓' : 'COPY INVITE CODE'}
              </button>
            </div>

            {mode === 'host' && (
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <div className="flex justify-between text-xs font-bold text-[#2a1207] mb-1">
                    <span>AI Outlaw Bots</span>
                    <span>{botCount} Bots</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={7}
                    value={botCount}
                    onChange={(e) => handleHostSettingChange(Number(e.target.value), killLimit)}
                    className="w-full accent-[#9e261b] cursor-pointer"
                  />
                </div>
                <div>
                  <div className="text-xs font-bold text-[#2a1207] mb-1">Match Kill Limit</div>
                  <div className="flex gap-2">
                    {[15, 25, 50].map((lim) => (
                      <button
                        key={lim}
                        onClick={() => handleHostSettingChange(botCount, lim)}
                        className={`flex-1 font-western text-sm py-1.5 rounded border-2 cursor-pointer ${
                          killLimit === lim
                            ? 'bg-[#9e261b] text-[#ffe9b8] border-[#2b0d08]'
                            : 'bg-[#f2ddb3] text-[#2a1207] border-[#7a4b26]'
                        }`}
                      >
                        {lim}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            <div>
              <div className="text-xs font-bold uppercase text-[#4a2611] mb-1.5">
                Connected Outlaws ({roster.length})
              </div>
              <div className="flex flex-wrap gap-2">
                {roster.map((r) => (
                  <div
                    key={r.id}
                    className="flex items-center gap-2 px-3 py-1.5 rounded bg-[#2a1509] text-[#ffe5a3] text-xs font-bold"
                  >
                    <span className="w-3 h-3 rounded-full" style={{ backgroundColor: r.color }} />
                    <span>{r.name}</span>
                    {r.isHost && <span className="text-[10px] text-[#f0b248]">(HOST)</span>}
                  </div>
                ))}
              </div>
            </div>

            {mode === 'host' ? (
              <button
                onClick={handleStartMatch}
                className="w-full font-western text-2xl py-3 rounded bg-[#9e261b] hover:bg-[#b82e21] text-[#ffe9b8] border-2 border-[#3b120c] shadow-lg cursor-pointer"
              >
                LAUNCH DEADWOOD ARENA
              </button>
            ) : (
              <div className="text-center font-western text-base text-[#4a2611] py-2">
                Waiting for host to launch the shootout...
              </div>
            )}
          </div>
        )}

        {status && (
          <div className="text-xs font-bold text-[#7a1e15] bg-[#f7d8c6] border border-[#9e261b] rounded px-3 py-2">
            {status}
          </div>
        )}
      </div>
    </div>
  )
}
