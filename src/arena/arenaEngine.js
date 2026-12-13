import { AudioEngine } from '../game/audio.js'
import { GRAVITY, MAX_FALL, VIEW_H } from '../game/constants.js'
import { circle, clamp, drawGlow, fillRR, line, pick, poly, rand, randInt } from '../game/gfx.js'
import { drawAimArc, drawBullet, drawComicCallout, drawDamageNumber, drawDynamite, drawFire, drawHealthPack } from '../game/renderEntities.js'
import { loadSettings } from '../game/settings.js'
import { ARENA_GROUND_Y, ARENA_H, ARENA_W, ARENA_WEAPONS, BOT_NAMES, buildDeadwoodArena } from './arenaData.js'

export class ArenaEngine {
  constructor(canvas, net, config, onHudUpdate) {
    this.canvas = canvas
    this.ctx = canvas.getContext('2d')
    this.net = net
    this.config = config // { localId, name, color, isHost, botCount, killLimit, roster }
    this.onHudUpdate = onHudUpdate
    this.audio = new AudioEngine()
    this.settings = loadSettings()
    this.audio.setSfxVolume(this.settings.sfxVolume / 100)
    this.audio.setBgmVolume(this.settings.bgmVolume / 100)
    this.audio.setMuted(this.settings.muted)

    this.arena = buildDeadwoodArena()
    this.viewW = 1280
    this.camX = 0
    this.camY = 900
    this.zoom = 1
    this.time = 0
    this.shake = 0

    this.keys = {}
    this.mouse = { x: 640, y: 360, down: false, aimingDynamite: false }
    this.showScoreboard = false
    this.paused = false

    this.players = new Map() // id -> player state
    this.floorDrops = [] // { id, padId, x, y, kind, ammo, respawnTimer }
    this.healthPacks = [] // { id, x, y, active, respawnTimer }
    this.barrels = [] // { id, x, y, hp, respawnTimer, flash }
    this.bullets = []
    this.dynamites = []
    this.fires = []
    this.particles = []
    this.callouts = []
    this.dmgNums = []
    this.shockwaves = []
    this.killFeed = [] // { id, killer, weapon, victim, time }
    this.winner = null

    this._raf = 0
    this._lastTs = 0
    this._accum = 0
    this._netTick = 0
    this._hudTick = 0
    this._dropSeq = 100

    this._initMatch()
    this._bindEvents()
    this._bindNet()
    this.resize(window.innerWidth, window.innerHeight)
  }

  _initMatch() {
    const roster = this.config.roster?.length
      ? this.config.roster
      : [{ id: this.config.localId, name: this.config.name, color: this.config.color, isHost: true }]

    roster.forEach((r, idx) => {
      const sp = this.arena.spawnPoints[idx % this.arena.spawnPoints.length]
      this.players.set(r.id, this._makePlayer(r.id, r.name, r.color, sp.x, sp.y, false))
    })

    if (this.config.isHost) {
      const botCount = clamp(Number(this.config.botCount || 0), 0, 7)
      for (let i = 0; i < botCount; i++) {
        const sp = this.arena.spawnPoints[(roster.length + i) % this.arena.spawnPoints.length]
        const botId = `bot-${i + 1}`
        const colors = ['#1e3a6e', '#226b3a', '#c98e2b', '#632b6c', '#332f31', '#a31e1c']
        this.players.set(
          botId,
          this._makePlayer(botId, BOT_NAMES[i % BOT_NAMES.length], colors[i % colors.length], sp.x, sp.y, true)
        )
      }

      this.floorDrops = this.arena.weaponPads.map((pad) => ({
        id: `pad-${pad.id}`,
        padId: pad.id,
        x: pad.x,
        y: pad.y,
        kind: pad.kind,
        ammo: pad.kind === 'dynamite' || pad.kind === 'ammo' ? 2 : ARENA_WEAPONS[pad.kind].maxAmmo,
        active: true,
        respawnTimer: 0,
      }))

      this.healthPacks = this.arena.healthPads.map((hp) => ({
        id: hp.id,
        x: hp.x,
        y: hp.y,
        active: true,
        respawnTimer: 0,
      }))

      this.barrels = this.arena.barrelPads.map((b) => ({
        id: b.id,
        x: b.x,
        y: b.y,
        hp: 20,
        active: true,
        respawnTimer: 0,
        flash: 0,
      }))
    }

    const me = this.players.get(this.config.localId)
    if (me) {
      this.camX = clamp(me.x - this.viewW * 0.5, 0, ARENA_W - this.viewW)
      this.camY = clamp(me.y - VIEW_H * 0.55, 0, ARENA_H - VIEW_H)
    }
  }

  _makePlayer(id, name, color, x, y, isBot) {
    return {
      id, name, color, isBot,
      x, y, tx: x, ty: y,
      vx: 0, vy: 0,
      hp: 100, maxHp: 100,
      gas: 100, maxGas: 100,
      boosting: false,
      onGround: true,
      dropTimer: 0,
      rollTimer: 0, rollCd: 0, rollDir: 1, invuln: 0,
      kickTimer: 0, kickCd: 0, kickDir: 1,
      aimAngle: 0, aimFace: 1, walkAnim: 0,
      activeSlot: 1, // 1 = Six-Shooter, 2 = Secondary Floor Gun
      secondaryWeapon: null,
      secondaryAmmo: 0,
      dynamite: 2,
      fireCd: 0, muzzleFlash: 0,
      kills: 0, deaths: 0,
      dead: false, respawnTimer: 0, killedBy: '',
      botAi: isBot ? { dir: 1, jumpCd: 0, strafeTimer: 40 } : null,
    }
  }

  _bindNet() {
    if (this.config.isHost) {
      this.net.onClientInput = (peerId, st) => {
        const p = this.players.get(peerId)
        if (!p || p.dead) return
        p.x = st.x
        p.y = st.y
        p.vx = st.vx
        p.vy = st.vy
        p.aimAngle = st.aimAngle
        p.aimFace = st.aimFace
        p.boosting = st.boosting
        p.onGround = st.onGround
        p.rollTimer = st.rollTimer
        p.kickTimer = st.kickTimer
        p.activeSlot = st.activeSlot
        p.gas = st.gas
      }
      this.net.onClientAction = (peerId, act) => {
        const p = this.players.get(peerId)
        if (!p || p.dead) return
        if (act.type === 'shoot') this._spawnPlayerShot(p)
        else if (act.type === 'dynamite') this._spawnDynamite(p, act.vx, act.vy)
        else if (act.type === 'pickup') this._tryPickup(p)
        else if (act.type === 'kick') this._performKick(p)
      }
    } else {
      this.net.onState = (msg) => {
        if (msg.players) {
          for (const rp of msg.players) {
            let p = this.players.get(rp.id)
            if (!p) {
              p = this._makePlayer(rp.id, rp.name, rp.color, rp.x, rp.y, rp.isBot)
              this.players.set(rp.id, p)
            }
            if (rp.id === this.config.localId) {
              // Authoritative HP, K/D, respawn, weapons
              const wasDead = p.dead
              p.hp = rp.hp
              p.kills = rp.kills
              p.deaths = rp.deaths
              p.dead = rp.dead
              p.respawnTimer = rp.respawnTimer
              p.killedBy = rp.killedBy
              p.secondaryWeapon = rp.secondaryWeapon
              p.secondaryAmmo = rp.secondaryAmmo
              p.dynamite = rp.dynamite
              if (wasDead && !rp.dead) {
                // Respawn teleport + 100% Booster Gas Auto-Refill!
                p.x = rp.x
                p.y = rp.y
                p.vx = 0
                p.vy = 0
                p.gas = 100
              }
            } else {
              p.tx = rp.x
              p.ty = rp.y
              p.vx = rp.vx
              p.vy = rp.vy
              p.aimAngle = rp.aimAngle
              p.aimFace = rp.aimFace
              p.boosting = rp.boosting
              p.onGround = rp.onGround
              p.rollTimer = rp.rollTimer
              p.kickTimer = rp.kickTimer
              p.activeSlot = rp.activeSlot
              p.secondaryWeapon = rp.secondaryWeapon
              p.hp = rp.hp
              p.gas = rp.gas
              p.kills = rp.kills
              p.deaths = rp.deaths
              p.dead = rp.dead
            }
          }
        }
        if (msg.floorDrops) this.floorDrops = msg.floorDrops
        if (msg.healthPacks) this.healthPacks = msg.healthPacks
        if (msg.barrels) this.barrels = msg.barrels
        if (msg.killFeed) this.killFeed = msg.killFeed
        if (msg.winner) this.winner = msg.winner
      }
      this.net.onFx = (ev) => {
        if (!ev) return
        if (ev.kind === 'shot') {
          this.bullets.push(ev.bullet)
          if (ev.sfx === 'sniper' || ev.sfx === 'revolver') this.audio.revolver()
          else if (ev.sfx === 'sawedoff') this.audio.shotgun()
          else if (ev.sfx === 'coachgun') this.audio.cannon()
          else this.audio.repeater()
        } else if (ev.kind === 'explosion') {
          this.audio.explosion(1.1)
          this.shockwaves.push({ x: ev.x, y: ev.y, r: 12, maxR: ev.r, life: 18, color: '#ff9429' })
          this._sparks(ev.x, ev.y, 20, '#ffae42')
        }
      }
    }
  }

  resize(w, h) {
    if (!w || !h) return
    this.viewW = Math.max(960, Math.round((w / h) * VIEW_H))
    this.canvas.width = this.viewW
    this.canvas.height = VIEW_H
  }

  applySettings(next) {
    this.settings = { ...this.settings, ...next }
    this.audio.setSfxVolume(this.settings.sfxVolume / 100)
    this.audio.setBgmVolume(this.settings.bgmVolume / 100)
    this.audio.setMuted(this.settings.muted)
    this._emitHud()
  }

  mount() {
    this.audio.init()
    this.audio.intensity = 0.75
    this._lastTs = performance.now()
    const loop = (ts) => {
      const dt = Math.min(0.05, (ts - this._lastTs) / 1000)
      this._lastTs = ts
      this._accum += dt
      const step = 1 / 60
      while (this._accum >= step) {
        this._update()
        this._accum -= step
      }
      this._render()
      this._raf = requestAnimationFrame(loop)
    }
    this._raf = requestAnimationFrame(loop)
    this._emitHud()
  }

  destroy() {
    cancelAnimationFrame(this._raf)
    window.removeEventListener('keydown', this._onKeyDown)
    window.removeEventListener('keyup', this._onKeyUp)
    window.removeEventListener('mouseup', this._onMouseUp)
    window.removeEventListener('resize', this._onResize)
    this.canvas.removeEventListener('mousemove', this._onMouseMove)
    this.canvas.removeEventListener('mousedown', this._onMouseDown)
    this.canvas.removeEventListener('wheel', this._onWheel)
    this.canvas.removeEventListener('contextmenu', this._onContextMenu)
  }

  _bindEvents() {
    this._onResize = () => this.resize(window.innerWidth, window.innerHeight)
    this._onKeyDown = (e) => {
      const k = e.key.toLowerCase()
      if ([' ', 'tab', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault()

      if (k === 'tab') {
        this.showScoreboard = true
        this._emitHud()
        return
      }
      if (k === 'escape') {
        this.paused = !this.paused
        this._emitHud()
        return
      }
      if (this.paused || this.winner) return

      const wasDown = this.keys[k]
      this.keys[k] = true
      const me = this.players.get(this.config.localId)
      if (!me || me.dead) return

      if (!wasDown) {
        if (k === 'w' || k === ' ' || k === 'arrowup') {
          if (me.onGround) {
            me.vy = -13.2
            me.onGround = false
            this.audio.jump()
            this._dust(me.x, me.y, 6)
          }
        }
        if (k === 'shift') this._tryRoll(me)
        if (k === 'e') this._triggerKick(me)
        if (k === 'f') this._triggerPickup(me)
        if (k === 'g' || k === 'q') this.mouse.aimingDynamite = true
        if (k === '1') me.activeSlot = 1
        if (k === '2' && me.secondaryWeapon) me.activeSlot = 2
      }
    }

    this._onKeyUp = (e) => {
      const k = e.key.toLowerCase()
      if (k === 'tab') {
        this.showScoreboard = false
        this._emitHud()
        return
      }
      this.keys[k] = false
      if ((k === 'g' || k === 'q') && this.mouse.aimingDynamite) {
        this.mouse.aimingDynamite = false
        const me = this.players.get(this.config.localId)
        if (me && !me.dead && !this.paused && !this.winner) this._triggerDynamite(me)
      }
    }

    this._onMouseMove = (e) => {
      const rect = this.canvas.getBoundingClientRect()
      this.mouse.x = ((e.clientX - rect.left) / rect.width) * this.viewW
      this.mouse.y = ((e.clientY - rect.top) / rect.height) * VIEW_H
    }

    this._onMouseDown = (e) => {
      this.audio.init()
      if (this.paused || this.winner) return
      if (e.button === 0) this.mouse.down = true
      if (e.button === 2) {
        const me = this.players.get(this.config.localId)
        if (me && !me.dead) this._triggerKick(me)
      }
    }

    this._onMouseUp = (e) => {
      if (e.button === 0) this.mouse.down = false
    }

    this._onWheel = (e) => {
      e.preventDefault()
      const me = this.players.get(this.config.localId)
      if (!me || !me.secondaryWeapon) return
      me.activeSlot = me.activeSlot === 1 ? 2 : 1
      this.audio.switchWeapon()
    }

    this._onContextMenu = (e) => e.preventDefault()

    window.addEventListener('keydown', this._onKeyDown)
    window.addEventListener('keyup', this._onKeyUp)
    window.addEventListener('mouseup', this._onMouseUp)
    window.addEventListener('resize', this._onResize)
    this.canvas.addEventListener('mousemove', this._onMouseMove)
    this.canvas.addEventListener('mousedown', this._onMouseDown)
    this.canvas.addEventListener('wheel', this._onWheel, { passive: false })
    this.canvas.addEventListener('contextmenu', this._onContextMenu)
  }

  _activeWeapon(p) {
    if (p.activeSlot === 2 && p.secondaryWeapon && p.secondaryAmmo > 0) {
      return ARENA_WEAPONS[p.secondaryWeapon] || ARENA_WEAPONS.revolver
    }
    return ARENA_WEAPONS.revolver
  }

  _tryRoll(p) {
    if (p.rollCd > 0 || p.rollTimer > 0) return
    const move = (this.keys['d'] || this.keys['arrowright'] ? 1 : 0) - (this.keys['a'] || this.keys['arrowleft'] ? 1 : 0)
    p.rollDir = move !== 0 ? move : p.aimFace
    p.rollTimer = 20
    p.rollCd = 54
    p.invuln = Math.max(p.invuln, 22)
    this.audio.roll()
    this._dust(p.x, p.y, 10)
  }

  _triggerKick(p) {
    if (p.kickCd > 0 || p.rollTimer > 0) return
    p.kickTimer = 14
    p.kickCd = 34
    p.kickDir = p.aimFace
    if (this.config.isHost) this._performKick(p)
    else this.net.sendAction({ type: 'kick' })
  }

  _performKick(p) {
    const hitX = p.x + p.kickDir * 42
    const hitY = p.y - 28
    this.shockwaves.push({ x: hitX, y: hitY, r: 10, maxR: 58, life: 14, color: '#f5d28c' })
    let hit = false
    for (const other of this.players.values()) {
      if (other.id === p.id || other.dead) continue
      if (Math.abs(other.x - hitX) < 54 && Math.abs(other.y - 32 - hitY) < 52) {
        hit = true
        other.vx = p.kickDir * 15
        other.vy = -6
        this._damagePlayer(other, 22, p, 'Boot Kick')
      }
    }
    for (const b of this.barrels) {
      if (b.active && Math.abs(b.x - hitX) < 52 && Math.abs(b.y - 22 - hitY) < 46) {
        hit = true
        this._damageBarrel(b, 25, p)
      }
    }
    if (hit) {
      this.audio.kick()
      this._callout(hitX, hitY - 24, 'BOOT!', '#ffd95e', 26)
    } else {
      this.audio.whiff()
    }
  }

  _triggerPickup(p) {
    if (this.config.isHost) this._tryPickup(p)
    else this.net.sendAction({ type: 'pickup' })
  }

  _tryPickup(p) {
    let best = null
    let bestDist = 70
    for (const d of this.floorDrops) {
      if (!d.active) continue
      const dist = Math.hypot(d.x - p.x, d.y - p.y)
      if (dist < bestDist) {
        bestDist = dist
        best = d
      }
    }
    if (!best) return

    if (best.kind === 'dynamite') {
      if (p.dynamite >= 9) return
      p.dynamite = Math.min(9, p.dynamite + 2)
      best.active = false
      best.respawnTimer = 480
      this.audio.pickup()
      this._callout(p.x, p.y - 76, '+2 DYNAMITE!', '#ff8c42', 20)
      if (p.id === this.config.localId) this._emitHud()
      return
    }

    if (best.kind === 'ammo') {
      if (p.secondaryWeapon) {
        p.secondaryAmmo = ARENA_WEAPONS[p.secondaryWeapon].maxAmmo
      }
      p.dynamite = Math.min(9, p.dynamite + 1)
      best.active = false
      best.respawnTimer = 480
      this.audio.pickup()
      this._callout(p.x, p.y - 76, '+AMMO REFILL!', '#ffe066', 20)
      if (p.id === this.config.localId) this._emitHud()
      return
    }

    // Swap secondary weapon & drop old one on floor
    const oldKind = p.secondaryWeapon
    const oldAmmo = p.secondaryAmmo
    p.secondaryWeapon = best.kind
    p.secondaryAmmo = best.ammo
    p.activeSlot = 2

    if (oldKind && oldAmmo > 0) {
      best.kind = oldKind
      best.ammo = oldAmmo
    } else {
      best.active = false
      best.respawnTimer = best.padId ? 480 : 0
    }
    this.audio.pickup()
    this._callout(p.x, p.y - 76, ARENA_WEAPONS[p.secondaryWeapon].short, '#ffe066', 20)
    if (p.id === this.config.localId) this._emitHud()
  }

  _dynamiteVelocity(p) {
    const sx = p.x
    const sy = p.y - 40
    const wx = this.mouse.x / this.zoom + this.camX
    const wy = this.mouse.y / this.zoom + this.camY
    const dx = wx - sx
    const dy = wy - sy
    const dist = Math.hypot(dx, dy) || 1
    const speed = clamp(dist * 0.036, 7, 17)
    const ang = Math.atan2(dy, dx)
    return { sx, sy, vx: Math.cos(ang) * speed, vy: Math.sin(ang) * speed - 3.8 }
  }

  _triggerDynamite(p) {
    if (p.dynamite <= 0) {
      this.audio.empty()
      return
    }
    p.dynamite -= 1
    const { vx, vy } = this._dynamiteVelocity(p)
    if (this.config.isHost) this._spawnDynamite(p, vx, vy)
    else this.net.sendAction({ type: 'dynamite', vx, vy })
    this.audio.throwSfx()
  }

  _spawnDynamite(p, vx, vy) {
    this.dynamites.push({
      x: p.x,
      y: p.y - 40,
      vx,
      vy,
      rot: 0,
      vrot: (vx >= 0 ? 1 : -1) * 0.22,
      fuse: 95,
      ownerId: p.id,
    })
  }

  _update() {
    this.time += 1 / 60

    const me = this.players.get(this.config.localId)
    if (me && !this.paused && !this.winner) {
      this._updateLocalPlayer(me)
    }

    // Interpolate remote players on clients (or non-local players)
    for (const p of this.players.values()) {
      if (p.id === this.config.localId) continue
      if (this.config.isHost && p.isBot) {
        if (!p.dead && !this.winner) this._updateBot(p)
      } else if (!this.config.isHost) {
        p.x += (p.tx - p.x) * 0.3
        p.y += (p.ty - p.y) * 0.3
      }
      if (p.boosting && !p.dead && Math.random() < 0.7) {
        this._boosterParticles(p)
      }
    }

    if (this.config.isHost && !this.winner) {
      this._updateHostRespawns()
      this._updateBullets()
      this._updateDynamites()
      this._updateFires()
      this._updateBarrels()
      this._updateFloorDrops()
      this._updateHealthPacks()
    } else if (!this.config.isHost) {
      // Visual-only client bullets
      for (let i = this.bullets.length - 1; i >= 0; i--) {
        const b = this.bullets[i]
        b.x += b.vx
        b.y += b.vy
        b.life -= 1
        if (b.life <= 0) this.bullets.splice(i, 1)
      }
    }

    this._updateFx()

    // Smooth 2D camera with Buffalo Sniper zoom
    if (me) {
      const targetZoom = this._activeWeapon(me).zoom || 1
      this.zoom += (targetZoom - this.zoom) * 0.1
      const viewWorldW = this.viewW / this.zoom
      const viewWorldH = VIEW_H / this.zoom
      const lookX = (this.mouse.x - this.viewW * 0.5) * 0.14
      const lookY = (this.mouse.y - VIEW_H * 0.5) * 0.12
      const tx = clamp(me.x + lookX - viewWorldW * 0.5, 0, Math.max(0, ARENA_W - viewWorldW))
      const ty = clamp(me.y - 40 + lookY - viewWorldH * 0.52, 0, Math.max(0, ARENA_H - viewWorldH))
      this.camX += (tx - this.camX) * 0.14
      this.camY += (ty - this.camY) * 0.14
    }

    this.shake *= 0.84
    if (this.shake < 0.2) this.shake = 0

    // Network sync (20Hz)
    this._netTick += 1
    if (this._netTick % 3 === 0) {
      if (this.config.isHost) this._broadcastHostState()
      else if (me) {
        this.net.sendInput({
          x: me.x, y: me.y, vx: me.vx, vy: me.vy,
          aimAngle: me.aimAngle, aimFace: me.aimFace,
          boosting: me.boosting, onGround: me.onGround,
          rollTimer: me.rollTimer, kickTimer: me.kickTimer,
          activeSlot: me.activeSlot, gas: me.gas,
        })
      }
    }

    this._hudTick += 1
    if (this._hudTick % 4 === 0) this._emitHud()
  }

  _updateLocalPlayer(p) {
    if (p.invuln > 0) p.invuln -= 1
    if (p.rollCd > 0) p.rollCd -= 1
    if (p.kickCd > 0) p.kickCd -= 1
    if (p.kickTimer > 0) p.kickTimer -= 1
    if (p.dropTimer > 0) p.dropTimer -= 1
    if (p.fireCd > 0) p.fireCd -= 1
    if (p.muzzleFlash > 0) p.muzzleFlash -= 1
    if (p.dead) return

    const wx = this.mouse.x / this.zoom + this.camX
    const wy = this.mouse.y / this.zoom + this.camY
    p.aimAngle = Math.atan2(wy - (p.y - 39), wx - p.x)
    p.aimFace = Math.cos(p.aimAngle) >= 0 ? 1 : -1

    const move = (this.keys['d'] || this.keys['arrowright'] ? 1 : 0) - (this.keys['a'] || this.keys['arrowleft'] ? 1 : 0)
    if (p.rollTimer > 0) {
      p.rollTimer -= 1
      p.vx = p.rollDir * 10.5
    } else {
      p.vx += (move * 6.0 - p.vx) * 0.26
      if (Math.abs(p.vx) < 0.1) p.vx = 0
      if (Math.abs(p.vx) > 0.6 && p.onGround) p.walkAnim += 0.28
    }

    // Drop through jump-through platforms
    if ((this.keys['s'] || this.keys['arrowdown']) && p.onGround && p.y < ARENA_GROUND_Y - 10) {
      p.dropTimer = 14
      p.onGround = false
      p.y += 4
      p.vy = 2
    }

    // Booster Flight System: Hold W or Space while airborne
    const holdingThrust = Boolean(this.keys['w'] || this.keys[' '] || this.keys['arrowup'])
    if (holdingThrust && !p.onGround && p.gas > 0 && p.rollTimer <= 0) {
      p.boosting = true
      p.vy = Math.max(-9.5, p.vy - 1.15)
      p.vx += move * 0.28
      p.gas = Math.max(0, p.gas - 0.85)
      if (Math.random() < 0.8) this._boosterParticles(p)
      this.audio.steam(0.06)
    } else {
      p.boosting = false
      // Gas recharges slowly ONLY after landing on solid ground/platforms
      if (p.onGround) {
        p.gas = Math.min(p.maxGas, p.gas + 0.42)
      }
    }

    if (this.mouse.down && p.rollTimer <= 0 && p.fireCd <= 0) {
      this._triggerShoot(p)
    }

    this._applyPhysics(p)
  }

  _applyPhysics(p) {
    const prevY = p.y
    p.vy = Math.min(MAX_FALL, p.vy + GRAVITY)
    p.x = clamp(p.x + p.vx, 32, ARENA_W - 32)
    p.y += p.vy

    let landed = false
    if (p.y >= ARENA_GROUND_Y) {
      p.y = ARENA_GROUND_Y
      p.vy = 0
      landed = true
    } else if (p.vy >= 0 && p.dropTimer <= 0) {
      for (const pl of this.arena.platforms) {
        if (p.x >= pl.x - 8 && p.x <= pl.x + pl.w + 8 && prevY <= pl.y + 4 && p.y >= pl.y) {
          p.y = pl.y
          p.vy = 0
          landed = true
          break
        }
      }
    }
    p.onGround = landed
  }

  _triggerShoot(p) {
    const w = this._activeWeapon(p)
    p.fireCd = w.cd
    p.muzzleFlash = 4
    this.shake = Math.max(this.shake, w.id === 'sawedoff' || w.id === 'coachgun' ? 7 : 2.5)
    if (p.activeSlot === 2 && p.secondaryAmmo > 0) {
      p.secondaryAmmo -= 1
      if (p.secondaryAmmo <= 0) {
        p.secondaryWeapon = null
        p.activeSlot = 1
      }
    }
    if (this.config.isHost) this._spawnPlayerShot(p, w)
    else {
      this.net.sendAction({ type: 'shoot' })
      if (w.id === 'sniper' || w.id === 'revolver') this.audio.revolver()
      else if (w.id === 'sawedoff') this.audio.shotgun()
      else if (w.id === 'coachgun') this.audio.cannon()
      else this.audio.repeater()
    }
    this._emitHud()
  }

  _spawnPlayerShot(p, forcedW = null) {
    const w = forcedW || this._activeWeapon(p)
    if (!forcedW && p.activeSlot === 2 && p.secondaryAmmo > 0) {
      p.secondaryAmmo -= 1
      if (p.secondaryAmmo <= 0) {
        p.secondaryWeapon = null
        p.activeSlot = 1
      }
    }
    const mx = p.x + Math.cos(p.aimAngle) * 34
    const my = p.y - 39 + Math.sin(p.aimAngle) * 34

    for (let i = 0; i < w.pellets; i++) {
      const ang = p.aimAngle + (Math.random() - 0.5) * w.spread
      const bullet = {
        x: mx,
        y: my,
        vx: Math.cos(ang) * w.speed,
        vy: Math.sin(ang) * w.speed,
        dmg: w.dmg,
        knock: w.knock,
        life: w.life,
        r: w.id === 'coachgun' ? 6 : w.id === 'sniper' ? 4 : 3,
        kind: w.id,
        ownerId: p.id,
        weaponName: w.short,
      }
      this.bullets.push(bullet)
      this.net.broadcast({ type: 'fx', event: { kind: 'shot', bullet, sfx: w.id } })
    }

    if (w.id === 'sniper' || w.id === 'revolver') this.audio.revolver()
    else if (w.id === 'sawedoff') this.audio.shotgun()
    else if (w.id === 'coachgun') this.audio.cannon()
    else this.audio.repeater()
  }

  _updateBot(b) {
    if (b.fireCd > 0) b.fireCd -= 1
    if (b.muzzleFlash > 0) b.muzzleFlash -= 1
    if (b.invuln > 0) b.invuln -= 1

    // Find nearest living opponent
    let target = null
    let bestD = Infinity
    for (const o of this.players.values()) {
      if (o.id === b.id || o.dead) continue
      const d = Math.hypot(o.x - b.x, o.y - b.y)
      if (d < bestD) {
        bestD = d
        target = o
      }
    }

    if (target) {
      const dx = target.x - b.x
      const dy = target.y - b.y
      b.aimAngle = Math.atan2(dy, dx)
      b.aimFace = dx >= 0 ? 1 : -1

      // Approach or strafe
      const desiredVx = bestD > 360 ? b.aimFace * 4.4 : bestD < 170 ? -b.aimFace * 3.8 : 0
      b.vx += (desiredVx - b.vx) * 0.16
      if (Math.abs(b.vx) > 0.5 && b.onGround) b.walkAnim += 0.25

      // Use booster flight if target is higher up
      if (target.y < b.y - 90 && b.gas > 20) {
        if (b.onGround) {
          b.vy = -12
          b.onGround = false
        } else {
          b.boosting = true
          b.vy = Math.max(-8, b.vy - 1.05)
          b.gas = Math.max(0, b.gas - 0.85)
        }
      } else {
        b.boosting = false
        if (b.onGround) b.gas = Math.min(100, b.gas + 0.42)
      }

      if (bestD < 720 && b.fireCd <= 0) {
        const w = this._activeWeapon(b)
        b.fireCd = w.cd + 10
        this._spawnPlayerShot(b, w)
      }
    } else {
      b.boosting = false
    }

    // Opportunistic floor weapon pickup
    if (!b.secondaryWeapon) {
      for (const d of this.floorDrops) {
        if (d.active && Math.hypot(d.x - b.x, d.y - b.y) < 55) {
          this._tryPickup(b)
          break
        }
      }
    }

    this._applyPhysics(b)
  }

  _updateHostRespawns() {
    for (const p of this.players.values()) {
      if (!p.dead) continue
      p.respawnTimer -= 1
      if (p.respawnTimer <= 0) {
        // Pick safest spawn point furthest from active enemies
        let bestSp = this.arena.spawnPoints[0]
        let bestMinDist = -1
        for (const sp of this.arena.spawnPoints) {
          let minD = Infinity
          for (const o of this.players.values()) {
            if (o.id === p.id || o.dead) continue
            const d = Math.hypot(o.x - sp.x, o.y - sp.y)
            if (d < minD) minD = d
          }
          if (minD > bestMinDist) {
            bestMinDist = minD
            bestSp = sp
          }
        }
        p.x = bestSp.x
        p.y = bestSp.y
        p.vx = 0
        p.vy = 0
        p.hp = 100
        p.gas = 100 // Auto-refill Booster Gas to 100% on respawn!
        p.dead = false
        p.invuln = 60
        p.secondaryWeapon = null
        p.secondaryAmmo = 0
        p.activeSlot = 1
        p.dynamite = 2
      }
    }
  }

  _updateBullets() {
    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const b = this.bullets[i]
      b.x += b.vx
      b.y += b.vy
      b.life -= 1
      if (b.kind === 'coachgun') b.vy += 0.14

      let remove = b.life <= 0 || b.x < 0 || b.x > ARENA_W || b.y > ARENA_GROUND_Y
      if (b.y >= ARENA_GROUND_Y && b.kind === 'coachgun') {
        const owner = this.players.get(b.ownerId)
        this._explode(b.x, ARENA_GROUND_Y - 6, 105, 58, true, owner)
        remove = true
      }

      if (!remove) {
        for (const p of this.players.values()) {
          if (p.id === b.ownerId || p.dead || p.invuln > 0) continue
          if (Math.abs(b.x - p.x) < 18 && b.y >= p.y - 64 && b.y <= p.y) {
            const owner = this.players.get(b.ownerId)
            if (b.kind === 'coachgun') {
              this._explode(b.x, b.y, 105, 58, true, owner)
            } else {
              p.vx += Math.sign(b.vx) * b.knock
              this._damagePlayer(p, b.dmg, owner, b.weaponName)
            }
            remove = true
            break
          }
        }
      }

      if (!remove) {
        for (const bar of this.barrels) {
          if (!bar.active) continue
          if (Math.abs(b.x - bar.x) < 20 && b.y >= bar.y - 46 && b.y <= bar.y) {
            const owner = this.players.get(b.ownerId)
            this._damageBarrel(bar, b.dmg, owner)
            remove = true
            break
          }
        }
      }

      if (remove) this.bullets.splice(i, 1)
    }
  }

  _updateDynamites() {
    for (let i = this.dynamites.length - 1; i >= 0; i--) {
      const d = this.dynamites[i]
      d.vy += 0.42
      d.x += d.vx
      d.y += d.vy
      d.rot += d.vrot
      d.fuse -= 1
      if (d.y >= ARENA_GROUND_Y - 5) {
        d.y = ARENA_GROUND_Y - 5
        d.vy = -d.vy * 0.4
        d.vx *= 0.72
      }
      if (d.fuse <= 0) {
        const owner = this.players.get(d.ownerId)
        this._explode(d.x, d.y, 145, 90, false, owner)
        this.dynamites.splice(i, 1)
      }
    }
  }

  _damageBarrel(bar, dmg, attacker) {
    bar.hp -= dmg
    bar.flash = 5
    if (bar.hp <= 0) {
      bar.active = false
      bar.respawnTimer = 900
      this._explode(bar.x, bar.y - 20, 155, 110, true, attacker)
    }
  }

  _explode(x, y, radius, dmg, leaveFire, attacker) {
    this.audio.explosion(1.1)
    this.shake = Math.max(this.shake, 14)
    this.shockwaves.push({ x, y, r: 12, maxR: radius, life: 18, color: '#ff9429' })
    this._sparks(x, y, 22, '#ffae42')
    this.net.broadcast({ type: 'fx', event: { kind: 'explosion', x, y, r: radius } })
    if (leaveFire) this.fires.push({ x, y: ARENA_GROUND_Y, r: 42, life: 200, tick: 0, ownerId: attacker?.id })

    for (const p of this.players.values()) {
      if (p.dead || p.invuln > 0) continue
      const dist = Math.hypot(p.x - x, p.y - 32 - y)
      if (dist <= radius) {
        const falloff = 1 - (dist / radius) * 0.5
        this._damagePlayer(p, Math.round(dmg * falloff), attacker, 'TNT')
      }
    }
  }

  _updateFires() {
    for (let i = this.fires.length - 1; i >= 0; i--) {
      const f = this.fires[i]
      f.life -= 1
      f.tick += 1
      if (f.tick % 20 === 0) {
        const owner = this.players.get(f.ownerId)
        for (const p of this.players.values()) {
          if (!p.dead && Math.abs(p.x - f.x) < f.r + 14 && p.y > f.y - 36) {
            this._damagePlayer(p, 9, owner, 'Fire')
          }
        }
      }
      if (f.life <= 0) this.fires.splice(i, 1)
    }
  }

  _updateBarrels() {
    for (const b of this.barrels) {
      if (b.flash > 0) b.flash -= 1
      if (!b.active) {
        b.respawnTimer -= 1
        if (b.respawnTimer <= 0) {
          b.active = true
          b.hp = 20
        }
      }
    }
  }

  _updateFloorDrops() {
    for (let i = this.floorDrops.length - 1; i >= 0; i--) {
      const d = this.floorDrops[i]
      if (!d.active) {
        if (!d.padId) {
          this.floorDrops.splice(i, 1)
          continue
        }
        d.respawnTimer -= 1
        if (d.respawnTimer <= 0) {
          const pad = this.arena.weaponPads.find((p) => p.id === d.padId)
          if (pad) {
            d.kind = pad.kind
            d.ammo = pad.kind === 'dynamite' || pad.kind === 'ammo' ? 2 : ARENA_WEAPONS[pad.kind].maxAmmo
            d.active = true
          }
        }
      }
    }
  }

  _updateHealthPacks() {
    for (const hp of this.healthPacks) {
      if (!hp.active) {
        hp.respawnTimer -= 1
        if (hp.respawnTimer <= 0) hp.active = true
        continue
      }
      for (const p of this.players.values()) {
        if (p.dead || p.hp >= p.maxHp) continue // Full-HP guard
        if (Math.abs(hp.x - p.x) < 36 && Math.abs(hp.y - p.y) < 52) {
          p.hp = Math.min(p.maxHp, p.hp + 45)
          hp.active = false
          hp.respawnTimer = 720 // 12s cooldown
          this.audio.tonic()
          this._callout(p.x, p.y - 76, '+45 HP!', '#ff6b6b', 22)
          if (p.id === this.config.localId) this._emitHud()
          break
        }
      }
    }
  }

  _damagePlayer(victim, dmg, attacker, weaponLabel) {
    if (victim.dead || victim.invuln > 0) return
    victim.hp = Math.max(0, victim.hp - dmg)
    this.dmgNums.push({ x: victim.x, y: victim.y - 70, val: dmg, color: '#ff6b4a', life: 28 })

    if (victim.hp <= 0) {
      victim.dead = true
      victim.respawnTimer = 180 // 3 seconds
      victim.deaths += 1
      victim.killedBy = attacker ? attacker.name : 'The Canyon'

      if (attacker && attacker.id !== victim.id) {
        attacker.kills += 1
      }

      // Drop picked-up secondary weapon on the floor
      if (victim.secondaryWeapon && victim.secondaryAmmo > 0) {
        this.floorDrops.push({
          id: `drop-${this._dropSeq++}`,
          padId: null,
          x: victim.x,
          y: victim.y,
          kind: victim.secondaryWeapon,
          ammo: victim.secondaryAmmo,
          active: true,
          respawnTimer: 0,
        })
      }
      victim.secondaryWeapon = null
      victim.secondaryAmmo = 0

      this.killFeed.unshift({
        id: `${Date.now()}-${Math.random()}`,
        killer: attacker ? attacker.name : 'Canyon',
        weapon: weaponLabel || 'Six-Shooter',
        victim: victim.name,
      })
      if (this.killFeed.length > 5) this.killFeed.length = 5

      if (attacker && attacker.kills >= (this.config.killLimit || 25)) {
        this.winner = { id: attacker.id, name: attacker.name, kills: attacker.kills }
      }
    }
  }

  _broadcastHostState() {
    const players = Array.from(this.players.values()).map((p) => ({
      id: p.id, name: p.name, color: p.color, isBot: p.isBot,
      x: Math.round(p.x), y: Math.round(p.y), vx: p.vx, vy: p.vy,
      aimAngle: p.aimAngle, aimFace: p.aimFace, boosting: p.boosting,
      onGround: p.onGround, rollTimer: p.rollTimer, kickTimer: p.kickTimer,
      activeSlot: p.activeSlot, secondaryWeapon: p.secondaryWeapon, secondaryAmmo: p.secondaryAmmo,
      dynamite: p.dynamite, hp: p.hp, gas: Math.round(p.gas),
      kills: p.kills, deaths: p.deaths, dead: p.dead,
      respawnTimer: p.respawnTimer, killedBy: p.killedBy,
    }))
    this.net.broadcast({
      type: 'state',
      players,
      floorDrops: this.floorDrops,
      healthPacks: this.healthPacks,
      barrels: this.barrels,
      killFeed: this.killFeed,
      winner: this.winner,
    })
  }

  _boosterParticles(p) {
    this.particles.push({
      x: p.x - p.aimFace * 10 + rand(-3, 3),
      y: p.y - 24,
      vx: rand(-1.2, 1.2) - p.aimFace * 1.5,
      vy: rand(2.5, 5.5),
      g: 0.05,
      r: rand(3, 6),
      color: Math.random() < 0.6 ? '#ff7b1c' : '#ffd466',
      life: randInt(10, 18),
    })
  }

  _dust(x, y, count) {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: x + rand(-8, 8), y: y - 4,
        vx: rand(-2, 2), vy: rand(-2.2, -0.3), g: -0.02, r: rand(3, 6),
        color: '#d6a472', life: randInt(14, 24),
      })
    }
  }

  _sparks(x, y, count, color) {
    for (let i = 0; i < count; i++) {
      const a = rand(0, Math.PI * 2)
      const sp = rand(2, 7.5)
      this.particles.push({
        x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 1.5, g: 0.22,
        r: rand(2, 4.5), color, life: randInt(12, 24),
      })
    }
  }

  _callout(x, y, text, color, size = 24) {
    this.callouts.push({ x, y, text, color, size, rot: rand(-0.12, 0.12), life: 42, maxLife: 42 })
  }

  _updateFx() {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i]
      pt.x += pt.vx
      pt.y += pt.vy
      pt.vy += pt.g
      pt.life -= 1
      if (pt.life <= 0) this.particles.splice(i, 1)
    }
    for (let i = this.callouts.length - 1; i >= 0; i--) {
      this.callouts[i].y -= 0.7
      if (--this.callouts[i].life <= 0) this.callouts.splice(i, 1)
    }
    for (let i = this.dmgNums.length - 1; i >= 0; i--) {
      this.dmgNums[i].y -= 1.1
      if (--this.dmgNums[i].life <= 0) this.dmgNums.splice(i, 1)
    }
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const s = this.shockwaves[i]
      s.r += (s.maxR - s.r) * 0.28
      if (--s.life <= 0) this.shockwaves.splice(i, 1)
    }
  }

  _render() {
    const g = this.ctx
    const shakeAmt = this.settings.screenShake ? this.shake : 0
    const sx = (Math.random() - 0.5) * shakeAmt
    const sy = (Math.random() - 0.5) * shakeAmt

    // Sunset Canyon Sky
    const sky = g.createLinearGradient(0, 0, 0, VIEW_H)
    sky.addColorStop(0, '#1c0c18')
    sky.addColorStop(0.4, '#6e2324')
    sky.addColorStop(0.8, '#c25029')
    sky.addColorStop(1, '#e89b48')
    g.fillStyle = sky
    g.fillRect(0, 0, this.viewW, VIEW_H)

    g.save()
    g.scale(this.zoom, this.zoom)
    g.translate(-this.camX + sx, -this.camY + sy)

    // Underground Mine Backdrop below y=1400
    g.fillStyle = '#24130b'
    g.fillRect(0, 1400, ARENA_W, ARENA_H - 1400)
    g.fillStyle = '#3d2214'
    for (let tx = 200; tx < ARENA_W; tx += 360) {
      g.fillRect(tx, 1400, 20, ARENA_GROUND_Y - 1400)
    }

    // Platforms & Bridges
    for (const p of this.arena.platforms) {
      const isMine = p.kind === 'scaffold'
      const isCanyon = p.kind === 'canyon'
      fillRR(g, p.x, p.y, p.w, isCanyon ? 28 : 14, 3, isCanyon ? '#69361d' : isMine ? '#593720' : '#7a4726', '#241209', 2)
      fillRR(g, p.x + 1, p.y, p.w - 2, 5, 2, isCanyon ? '#b86c3b' : '#b2703d')
    }

    // Ground Floor
    g.fillStyle = '#5c311b'
    g.fillRect(0, ARENA_GROUND_Y, ARENA_W, ARENA_H - ARENA_GROUND_Y)
    g.fillStyle = '#9c5b34'
    g.fillRect(0, ARENA_GROUND_Y, ARENA_W, 6)

    // Floor Weapon Spawn Pads & Drops
    for (const d of this.floorDrops) {
      if (d.padId) {
        fillRR(g, d.x - 18, d.y - 4, 36, 4, 1, '#c98e3e')
      }
      if (!d.active) continue
      const bob = Math.sin(this.time * 5 + d.x) * 4
      drawGlow(g, 'rgba(255, 210, 95, 0.5)', d.x, d.y - 18 + bob, 26, 0.7)
      fillRR(g, d.x - 14, d.y - 24 + bob, 28, 12, 3, d.kind === 'dynamite' ? '#c92a2a' : '#2b180e', '#f0b854', 1.8)
      g.fillStyle = '#ffe5a3'
      g.font = 'bold 9px "Special Elite", monospace'
      g.textAlign = 'center'
      g.fillText(
        d.kind === 'dynamite' ? 'TNT' : d.kind === 'ammo' ? 'AMMO' : ARENA_WEAPONS[d.kind]?.short || 'GUN',
        d.x,
        d.y - 30 + bob
      )
    }

    // Health Packets
    for (const hp of this.healthPacks) {
      drawHealthPack(g, hp.x, hp.y, this.time, hp.active)
    }

    // Red TNT Barrels
    for (const b of this.barrels) {
      if (!b.active) continue
      fillRR(g, b.x - 16, b.y - 44, 32, 44, 5, '#b8281d', '#2b0b08', 2)
      fillRR(g, b.x - 11, b.y - 28, 22, 14, 2, '#f5d78e')
      g.fillStyle = '#9e1911'
      g.font = 'bold 10px "Special Elite", monospace'
      g.textAlign = 'center'
      g.fillText('TNT', b.x, b.y - 17)
    }

    for (const f of this.fires) drawFire(g, f, this.time)

    // Players
    for (const p of this.players.values()) {
      if (p.dead) continue
      this._drawArenaPlayer(g, p)
    }

    const me = this.players.get(this.config.localId)
    if (me && !me.dead && this.mouse.aimingDynamite && me.dynamite > 0) {
      const { sx: dx0, sy: dy0, vx, vy } = this._dynamiteVelocity(me)
      const pts = []
      let px = dx0, py = dy0, pvx = vx, pvy = vy
      for (let t = 0; t < 24; t++) {
        pvy += 0.42
        px += pvx
        py += pvy
        if (t % 2 === 0) pts.push({ x: px, y: py })
      }
      drawAimArc(g, pts)
    }

    for (const d of this.dynamites) drawDynamite(g, d, this.time)
    for (const b of this.bullets) drawBullet(g, b)
    for (const sw of this.shockwaves) {
      g.save()
      g.globalAlpha = Math.min(1, sw.life / 14)
      circle(g, sw.x, sw.y, sw.r, null, sw.color, 3)
      g.restore()
    }
    for (const pt of this.particles) {
      g.save()
      g.globalAlpha = Math.min(1, pt.life / 12)
      circle(g, pt.x, pt.y, pt.r, pt.color)
      g.restore()
    }
    for (const d of this.dmgNums) drawDamageNumber(g, d)
    for (const c of this.callouts) drawComicCallout(g, c)

    g.restore()

    // Crosshair
    if (!this.paused && !this.winner) {
      circle(g, this.mouse.x, this.mouse.y, 11, null, '#ffe082', 2)
      circle(g, this.mouse.x, this.mouse.y, 2.5, '#ff6a2b')
    }
  }

  _drawArenaPlayer(g, p) {
    g.save()
    g.translate(p.x, p.y)
    const face = p.aimFace
    const run = Math.abs(p.vx) > 0.6 && p.onGround ? Math.sin(p.walkAnim) : 0
    const bob = Math.abs(run) * -3
    const leg = run * 10

    // Brass Pressure-Booster Pack worn on back
    fillRR(g, -face * 15 - 5, -45 + bob, 10, 22, 3, '#b88235', '#241408', 2)
    circle(g, -face * 15, -34 + bob, 3, p.boosting ? '#ff7b1c' : '#66d9e8')

    // Legs & boots
    line(g, -5, -22 + bob, -6 - leg, -2, '#1e191b', 7)
    line(g, 5, -22 + bob, 6 + leg, -2, '#1e191b', 7)
    fillRR(g, -11 - leg, -7, 11, 7, 2, '#29170e', '#120905', 1.5)
    fillRR(g, 1 + leg, -7, 11, 7, 2, '#29170e', '#120905', 1.5)

    // Custom Coat Color + Bandolier
    poly(g, [[-14, -46 + bob], [14, -46 + bob], [16, -18 + bob], [-16, -18 + bob]], p.color, '#180808', 2.5)
    line(g, -11, -45 + bob, 11, -23 + bob, '#4d2b16', 5)

    // Bearded head + cowboy hat
    circle(g, 0, -54 + bob, 10, '#dfa980', '#241208', 2)
    poly(g, [[-9, -53 + bob], [9, -53 + bob], [7, -45 + bob], [0, -43 + bob], [-7, -45 + bob]], '#3d271a')
    fillRR(g, -11, -72 + bob, 22, 13, 4, '#291b14', '#120b07', 2)
    fillRR(g, -22, -61 + bob, 44, 5, 2.5, '#332219', '#120b07', 2)

    // Aimed Weapon
    g.save()
    g.translate(0, -39 + bob)
    g.rotate(p.aimAngle)
    if (Math.cos(p.aimAngle) < 0) g.scale(1, -1)
    line(g, 0, 0, 14, 0, p.color, 5)
    const wId = this._activeWeapon(p).id
    fillRR(g, 13, -5, wId === 'sniper' ? 30 : wId === 'revolver' ? 17 : 24, 5, 1, '#d9d9d9', '#1c1c1c', 1.5)
    g.restore()

    // Compact Booster Gas Arc beside local player
    if (p.id === this.config.localId) {
      g.beginPath()
      g.arc(-26, -38, 12, -Math.PI * 0.5, -Math.PI * 0.5 + (p.gas / 100) * Math.PI * 2)
      g.strokeStyle = p.gas > 25 ? '#66d9e8' : '#ff5252'
      g.lineWidth = 3
      g.stroke()
    }

    // Callsign & HP bar
    g.fillStyle = '#ffe5a3'
    g.font = 'bold 11px "Special Elite", monospace'
    g.textAlign = 'center'
    g.fillText(p.name, 0, -86)
    fillRR(g, -20, -82, 40, 5, 2, '#140805')
    fillRR(g, -19, -81, 38 * Math.max(0, p.hp / 100), 3, 1, p.id === this.config.localId ? '#51cf66' : '#ff5c40')

    g.restore()
  }

  _emitHud() {
    if (!this.onHudUpdate) return
    const me = this.players.get(this.config.localId)
    const leaderboard = Array.from(this.players.values())
      .map((p) => ({
        id: p.id,
        name: p.name,
        color: p.color,
        isBot: p.isBot,
        kills: p.kills,
        deaths: p.deaths,
        kd: p.deaths > 0 ? (p.kills / p.deaths).toFixed(2) : p.kills.toFixed(2),
      }))
      .sort((a, b) => b.kills - a.kills || a.deaths - b.deaths)

    const nearDrop = me
      ? this.floorDrops.find((d) => d.active && Math.hypot(d.x - me.x, d.y - me.y) < 70)
      : null

    this.onHudUpdate({
      me: me
        ? {
            hp: me.hp,
            gas: me.gas,
            kills: me.kills,
            deaths: me.deaths,
            dead: me.dead,
            respawnSec: Math.ceil(me.respawnTimer / 60),
            killedBy: me.killedBy,
            activeSlot: me.activeSlot,
            secondaryWeapon: me.secondaryWeapon ? ARENA_WEAPONS[me.secondaryWeapon]?.short : null,
            secondaryAmmo: me.secondaryAmmo,
            dynamite: me.dynamite,
          }
        : null,
      nearPrompt: nearDrop
        ? nearDrop.kind === 'dynamite'
          ? 'Press [F] for +2 Dynamite'
          : nearDrop.kind === 'ammo'
          ? 'Press [F] for Ammo Refill'
          : `Press [F] to equip ${ARENA_WEAPONS[nearDrop.kind]?.short}`
        : null,
      killFeed: [...this.killFeed],
      leaderboard,
      showScoreboard: this.showScoreboard || Boolean(this.winner),
      winner: this.winner,
      paused: this.paused,
      killLimit: this.config.killLimit || 25,
      radar: {
        platforms: this.arena.platforms,
        drops: this.floorDrops.filter((d) => d.active).map((d) => ({ x: d.x, y: d.y })),
        healthPacks: this.healthPacks.filter((h) => h.active).map((h) => ({ x: h.x, y: h.y })),
        players: Array.from(this.players.values())
          .filter((p) => !p.dead)
          .map((p) => ({ id: p.id, x: p.x, y: p.y, isMe: p.id === this.config.localId })),
      },
    })
  }
}
