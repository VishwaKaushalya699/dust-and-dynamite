import Peer from 'peerjs'

const PREFIX = 'dust-dynamite-'
const CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

export function randomRoomCode() {
  let out = ''
  for (let i = 0; i < 5; i++) {
    out += CHARS[Math.floor(Math.random() * CHARS.length)]
  }
  return out
}

export class ArenaNet {
  constructor() {
    this.peer = null
    this.isHost = false
    this.roomCode = ''
    this.localId = ''
    this.hostConn = null
    this.conns = new Map() // peerId -> DataConnection (host only)
    this.roster = [] // { id, name, color, isHost }

    this.onLobby = null
    this.onStart = null
    this.onState = null
    this.onFx = null
    this.onClientInput = null
    this.onClientAction = null
    this.onError = null
    this.onDisconnect = null
  }

  createRoom({ name, color, botCount, killLimit }) {
    this.destroy()
    this.isHost = true
    const code = randomRoomCode()
    this.roomCode = code
    const peerId = PREFIX + code

    return new Promise((resolve, reject) => {
      const peer = new Peer(peerId)
      this.peer = peer

      peer.on('open', (id) => {
        this.localId = id
        this.roster = [{ id, name, color, isHost: true }]
        this._emitLobby(botCount, killLimit)
        resolve({ code, id })
      })

      peer.on('connection', (conn) => {
        conn.on('open', () => {
          this.conns.set(conn.peer, conn)
        })
        conn.on('data', (msg) => {
          if (!msg || typeof msg !== 'object') return
          if (msg.type === 'hello') {
            const exists = this.roster.find((r) => r.id === conn.peer)
            if (!exists) {
              this.roster.push({
                id: conn.peer,
                name: String(msg.name || 'Outlaw').slice(0, 16),
                color: msg.color || '#1e3a6e',
                isHost: false,
              })
            }
            this._emitLobby(this._botCount ?? 3, this._killLimit ?? 25)
          } else if (msg.type === 'input') {
            this.onClientInput?.(conn.peer, msg.state)
          } else if (msg.type === 'action') {
            this.onClientAction?.(conn.peer, msg.action)
          }
        })
        conn.on('close', () => {
          this.conns.delete(conn.peer)
          this.roster = this.roster.filter((r) => r.id !== conn.peer)
          this._emitLobby(this._botCount ?? 3, this._killLimit ?? 25)
        })
      })

      peer.on('error', (err) => {
        this.onError?.(err?.message || 'PeerJS host error')
        reject(err)
      })
    })
  }

  joinRoom({ code, name, color }) {
    this.destroy()
    this.isHost = false
    const cleanCode = String(code || '').trim().toUpperCase()
    this.roomCode = cleanCode
    const targetId = PREFIX + cleanCode

    return new Promise((resolve, reject) => {
      const peer = new Peer()
      this.peer = peer

      peer.on('open', (id) => {
        this.localId = id
        const conn = peer.connect(targetId, { reliable: true })
        this.hostConn = conn

        const timeout = setTimeout(() => {
          reject(new Error('Connection timed out. Check Room Code.'))
        }, 9000)

        conn.on('open', () => {
          clearTimeout(timeout)
          conn.send({ type: 'hello', name, color })
          resolve({ code: cleanCode, id })
        })

        conn.on('data', (msg) => {
          if (!msg || typeof msg !== 'object') return
          if (msg.type === 'lobby') {
            this.roster = msg.roster || []
            this.onLobby?.(msg)
          } else if (msg.type === 'start') {
            this.onStart?.(msg)
          } else if (msg.type === 'state') {
            this.onState?.(msg)
          } else if (msg.type === 'fx') {
            this.onFx?.(msg.event)
          }
        })

        conn.on('close', () => {
          this.onDisconnect?.('Host closed the room.')
        })

        conn.on('error', (err) => {
          clearTimeout(timeout)
          reject(err)
        })
      })

      peer.on('error', (err) => {
        this.onError?.(err?.message || 'Unable to connect to room.')
        reject(err)
      })
    })
  }

  _emitLobby(botCount, killLimit) {
    this._botCount = botCount
    this._killLimit = killLimit
    const payload = { type: 'lobby', roster: this.roster, botCount, killLimit }
    this.broadcast(payload)
    this.onLobby?.(payload)
  }

  updateLobbySettings(botCount, killLimit) {
    if (!this.isHost) return
    this._emitLobby(botCount, killLimit)
  }

  broadcastStart(botCount, killLimit) {
    if (!this.isHost) return
    const payload = { type: 'start', botCount, killLimit, roster: this.roster }
    this.broadcast(payload)
    this.onStart?.(payload)
  }

  broadcast(payload) {
    if (!this.isHost) return
    for (const conn of this.conns.values()) {
      if (conn.open) conn.send(payload)
    }
  }

  sendInput(state) {
    if (this.isHost || !this.hostConn?.open) return
    this.hostConn.send({ type: 'input', state })
  }

  sendAction(action) {
    if (this.isHost || !this.hostConn?.open) return
    this.hostConn.send({ type: 'action', action })
  }

  destroy() {
    for (const conn of this.conns.values()) {
      try {
        conn.close()
      } catch {
        // ignore
      }
    }
    this.conns.clear()
    if (this.hostConn) {
      try {
        this.hostConn.close()
      } catch {
        // ignore
      }
      this.hostConn = null
    }
    if (this.peer) {
      try {
        this.peer.destroy()
      } catch {
        // ignore
      }
      this.peer = null
    }
    this.roster = []
  }
}
