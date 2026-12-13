import { AudioEngine } from './audio.js'
import {
  BANG_WORDS,
  GRAVITY,
  GROUND_Y,
  KICK_WORDS,
  KILL_WORDS,
  MAX_FALL,
  PROP_SIZES,
  TONIC_QUIPS,
  VIEW_H,
  WEAPONS,
} from './constants.js'
import { circle, clamp, drawGlow, pick, rand, randInt } from './gfx.js'
import { MAPS, STAGE_BOSSES, STAGE_CONFIGS, buildMapLevel } from './level.js'
import { drawBackground, resetLightning } from './renderBackground.js'
import {
  drawAimArc,
  drawBullet,
  drawComicCallout,
  drawDamageNumber,
  drawDynamite,
  drawEnemy,
  drawFire,
  drawPickup,
  drawPlayer,
  drawProp,
} from './renderEntities.js'
import { DIFFICULTIES, loadSettings, saveSettings } from './settings.js'

const PROGRESS_KEY = 'dust_and_dynamite_campaign_v2'

function loadProgress() {
  try {
    const raw = localStorage.getItem(PROGRESS_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      return {
        unlockedMap: clamp(Number(parsed.unlockedMap || 1), 1, MAPS.length),
        completedMaps: Array.isArray(parsed.completedMaps) ? parsed.completedMaps : [],
        highScore: Number(parsed.highScore || 0),
        mapBest: parsed.mapBest && typeof parsed.mapBest === 'object' ? parsed.mapBest : {},
      }
    }
  } catch {
    // ignore corrupt storage
  }
  return { unlockedMap: 1, completedMaps: [], highScore: 0, mapBest: {} }
}

function saveProgress(prog) {
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(prog))
  } catch {
    // ignore quota errors
  }
}

export class GameEngine {
  constructor(canvas, onHudUpdate) {
    this.canvas = canvas
    this.ctx = canvas.getContext('2d')
    this.onHudUpdate = onHudUpdate
    this.audio = new AudioEngine()

    this.viewW = 1280
    this.currentMapId = 1
    this.level = buildMapLevel(1)

    this.state = 'title' // 'title' | 'playing' | 'paused' | 'stageclear' | 'gameover'
    this.time = 0
    this.hitStop = 0
    this.shake = 0
    this.camX = 0

    this.keys = {}
    this.mouse = { x: 800, y: VIEW_H * 0.5, down: false, aimingDynamite: false }
    this.progress = loadProgress()
    this.settings = loadSettings()
    this._applyAudioSettings()

    this._raf = 0
    this._lastTs = 0
    this._accum = 0
    this._hudTick = 0

    this._resetForMap(1, null)
    this._bindEvents()
    this.resize(window.innerWidth, window.innerHeight)
  }

  _applyAudioSettings() {
    this.audio.setSfxVolume(this.settings.sfxVolume / 100)
    this.audio.setBgmVolume(this.settings.bgmVolume / 100)
    this.audio.setMuted(this.settings.muted)
  }

  applySettings(nextSettings) {
    this.settings = { ...this.settings, ...nextSettings }
    saveSettings(this.settings)
    this._applyAudioSettings()
    this._emitHud()
  }

  resetCampaignProgress() {
    this.progress = { unlockedMap: 1, completedMaps: [], highScore: 0, mapBest: {} }
    saveProgress(this.progress)
    this._emitHud()
  }

  _diff() {
    return DIFFICULTIES[this.settings.difficulty] || DIFFICULTIES.outlaw
  }

  resize(w, h) {
    if (!w || !h) return
    this.viewW = Math.max(960, Math.round((w / h) * VIEW_H))
    this.canvas.width = this.viewW
    this.canvas.height = VIEW_H
    const maxCam = Math.max(0, this.level.meta.width - this.viewW)
    this.camX = clamp(this.camX, 0, maxCam)
  }

  toggleFullscreen() {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {})
    } else {
      document.exitFullscreen?.().catch(() => {})
    }
  }

  _resetForMap(mapId, carryOver = null) {
    resetLightning()
    this.currentMapId = mapId
    this.level = buildMapLevel(mapId)
    this.score = carryOver ? carryOver.score : 0
    this.stageBounty = 0
    this.kills = 0
    this.shotsFired = 0
    this.shotsHit = 0
    this.mapElapsed = 0
    this.stageSummary = null

    this.encounters = this.level.encounters.map((e) => ({ ...e, state: 'pending' }))
    this.activeEncounter = null
    this.spawnQueue = []
    this.spawnTimer = 0
    this.goArrowTimer = 140
    this.stageBanner = 130
    this.bossBanner = 0
    this.combo = 0
    this.comboTimer = 0

    this.player = {
      x: 150,
      y: GROUND_Y,
      vx: 0,
      vy: 0,
      w: 28,
      h: 64,
      hp: carryOver ? Math.min(100, Math.max(60, carryOver.hp + 35)) : 100,
      maxHp: 100,
      onGround: true,
      jumpsLeft: 2,
      dropTimer: 0,
      rollTimer: 0,
      rollCd: 0,
      rollDir: 1,
      invuln: 0,
      kickTimer: 0,
      kickCd: 0,
      kickDir: 1,
      weaponIdx: carryOver ? carryOver.weaponIdx : 0,
      weapon: WEAPONS[carryOver ? carryOver.weaponIdx : 0],
      fireCd: 0,
      muzzleFlash: 0,
      aimAngle: 0,
      aimFace: 1,
      walkAnim: 0,
      dynamite: carryOver ? Math.max(2, carryOver.dynamite) : 3,
      ammo: carryOver
        ? { ...carryOver.ammo }
        : {
            repeater: WEAPONS[1].startAmmo,
            shotgun: WEAPONS[2].startAmmo,
            coachgun: WEAPONS[3].startAmmo,
          },
    }

    this.enemies = []
    this.bullets = []
    this.dynamites = []
    this.fires = []
    this.props = this.level.props.map((p) => ({ ...p }))
    this.supplyPads = (this.level.supplyPads || []).map((s) => ({ ...s }))
    this.pickups = []
    this.particles = []
    this.casings = []
    this.callouts = []
    this.dmgNums = []
    this.shockwaves = []

    this.camX = 0
  }

  startMap(mapId, carryOver = null) {
    if (mapId > this.progress.unlockedMap) return
    this.audio.init()
    this._resetForMap(mapId, carryOver)
    this.state = 'playing'
    this.audio.intensity = 0.35 + mapId * 0.1
    this.audio.bell()
    this._emitHud()
  }

  continueNextMap() {
    const nextId = this.currentMapId + 1
    if (nextId > MAPS.length) {
      this.returnToMenu()
      return
    }
    const carryOver = {
      score: this.score,
      hp: this.player.hp,
      weaponIdx: this.player.weaponIdx,
      dynamite: this.player.dynamite,
      ammo: { ...this.player.ammo },
    }
    this.startMap(nextId, carryOver)
  }

  returnToMenu() {
    this.state = 'title'
    this._emitHud()
  }

  togglePause() {
    if (this.state === 'playing') this.state = 'paused'
    else if (this.state === 'paused') this.state = 'playing'
    this._emitHud()
  }

  toggleMute() {
    const m = this.audio.toggleMute()
    this._emitHud()
    return m
  }

  toggleMusic() {
    this.audio.musicOn = !this.audio.musicOn
    this._emitHud()
    return this.audio.musicOn
  }

  mount() {
    this._lastTs = performance.now()
    const loop = (ts) => {
      const dt = Math.min(0.05, (ts - this._lastTs) / 1000)
      this._lastTs = ts
      this._accum += dt
      const step = 1 / 60
      while (this._accum >= step) {
        if (this.state === 'playing') this._update()
        else this.time += step * 0.6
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
    document.removeEventListener('fullscreenchange', this._onFullscreenChange)
    this.canvas.removeEventListener('mousemove', this._onMouseMove)
    this.canvas.removeEventListener('mousedown', this._onMouseDown)
    this.canvas.removeEventListener('wheel', this._onWheel)
    this.canvas.removeEventListener('contextmenu', this._onContextMenu)
  }

  _bindEvents() {
    this._onResize = () => this.resize(window.innerWidth, window.innerHeight)
    this._onFullscreenChange = () => this._emitHud()

    this._onKeyDown = (e) => {
      const k = e.key.toLowerCase()
      if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault()

      if (k === 'f') {
        this.toggleFullscreen()
        return
      }
      if (k === 'escape' || k === 'p') {
        if (this.state === 'playing' || this.state === 'paused') this.togglePause()
        return
      }
      if (this.state !== 'playing') return

      const wasDown = this.keys[k]
      this.keys[k] = true

      if (!wasDown) {
        if (k === 'w' || k === ' ' || k === 'arrowup') this._tryJump()
        if (k === 'shift') this._tryRoll()
        if (k === 'e') this._tryKick()
        if (k === 'g' || k === 'q') this.mouse.aimingDynamite = true
        if (k === '1') this._switchWeapon(0)
        if (k === '2') this._switchWeapon(1)
        if (k === '3') this._switchWeapon(2)
        if (k === '4') this._switchWeapon(3)
      }
    }

    this._onKeyUp = (e) => {
      const k = e.key.toLowerCase()
      this.keys[k] = false
      if ((k === 'g' || k === 'q') && this.mouse.aimingDynamite) {
        this.mouse.aimingDynamite = false
        if (this.state === 'playing') this._throwDynamite()
      }
    }

    this._onMouseMove = (e) => {
      const rect = this.canvas.getBoundingClientRect()
      this.mouse.x = ((e.clientX - rect.left) / rect.width) * this.viewW
      this.mouse.y = ((e.clientY - rect.top) / rect.height) * VIEW_H
    }

    this._onMouseDown = (e) => {
      this.audio.init()
      if (this.state !== 'playing') return
      if (e.button === 0) this.mouse.down = true
      if (e.button === 2) this._tryKick()
    }

    this._onMouseUp = (e) => {
      if (e.button === 0) this.mouse.down = false
    }

    this._onWheel = (e) => {
      if (this.state !== 'playing') return
      e.preventDefault()
      const dir = e.deltaY > 0 ? 1 : -1
      this._switchWeapon((this.player.weaponIdx + dir + WEAPONS.length) % WEAPONS.length)
    }

    this._onContextMenu = (e) => e.preventDefault()

    window.addEventListener('keydown', this._onKeyDown)
    window.addEventListener('keyup', this._onKeyUp)
    window.addEventListener('mouseup', this._onMouseUp)
    window.addEventListener('resize', this._onResize)
    document.addEventListener('fullscreenchange', this._onFullscreenChange)
    this.canvas.addEventListener('mousemove', this._onMouseMove)
    this.canvas.addEventListener('mousedown', this._onMouseDown)
    this.canvas.addEventListener('wheel', this._onWheel, { passive: false })
    this.canvas.addEventListener('contextmenu', this._onContextMenu)
  }

  _switchWeapon(idx) {
    if (this.player.weaponIdx === idx) return
    this.player.weaponIdx = idx
    this.player.weapon = WEAPONS[idx]
    this.audio.switchWeapon()
    this._emitHud()
  }

  _tryJump() {
    const p = this.player
    if (p.rollTimer > 0) return
    if ((this.keys['s'] || this.keys['arrowdown']) && p.onGround && p.y < GROUND_Y - 2) {
      p.dropTimer = 14
      p.onGround = false
      p.y += 4
      p.vy = 2
      return
    }
    if (p.onGround) {
      p.vy = -13.2
      p.onGround = false
      p.jumpsLeft = 1
      this.audio.jump()
      this._dust(p.x, p.y, 6)
    } else if (p.jumpsLeft > 0) {
      p.vy = -12.2
      p.jumpsLeft = 0
      this.audio.doubleJump()
      this._dust(p.x, p.y - 8, 9, '#f2e8d5')
    }
  }

  _tryRoll() {
    const p = this.player
    if (p.rollCd > 0 || p.rollTimer > 0) return
    const moveDir = (this.keys['d'] || this.keys['arrowright'] ? 1 : 0) - (this.keys['a'] || this.keys['arrowleft'] ? 1 : 0)
    p.rollDir = moveDir !== 0 ? moveDir : p.aimFace
    p.rollTimer = 20
    p.rollCd = 54
    p.invuln = Math.max(p.invuln, 22)
    this.audio.roll()
    this._dust(p.x, p.y, 10)
  }

  _tryKick() {
    const p = this.player
    if (p.kickCd > 0 || p.rollTimer > 0) return
    p.kickTimer = 14
    p.kickCd = 34
    p.kickDir = p.aimFace

    const hitX = p.x + p.kickDir * 42
    const hitY = p.y - 28
    this.shockwaves.push({ x: hitX, y: hitY, r: 10, maxR: 58, life: 14, color: '#f5d28c' })
    this._dust(hitX, p.y, 10)

    let landed = false
    for (const e of this.enemies) {
      const dx = e.x - hitX
      const dy = e.y - e.h * 0.5 - hitY
      if (Math.abs(dx) < 58 + e.w * 0.4 && Math.abs(dy) < 52 + e.h * 0.4) {
        landed = true
        const kb = e.kind === 'boss' ? 7 : e.kind === 'ironclad' ? 11 : 17
        e.vx = p.kickDir * kb
        e.vy = -5.5
        e.stun = e.kind === 'boss' ? 28 : 85
        this._damageEnemy(e, 18, p.kickDir * 4, '#ffd466', true)
      }
    }
    for (const pr of this.props) {
      if (Math.abs(pr.x - hitX) < 54 && Math.abs(pr.y - 20 - hitY) < 46) {
        landed = true
        this._damageProp(pr, 25)
      }
    }

    if (landed) {
      this.audio.kick()
      this.shake = Math.max(this.shake, 7)
      this._callout(hitX, hitY - 26, pick(KICK_WORDS), '#ffd95e', 28)
    } else {
      this.audio.whiff()
    }
  }

  _dynamiteVelocity() {
    const p = this.player
    const sx = p.x
    const sy = p.y - 40
    const wx = this.mouse.x + this.camX
    const wy = this.mouse.y
    const dx = wx - sx
    const dy = wy - sy
    const dist = Math.hypot(dx, dy) || 1
    const speed = clamp(dist * 0.036, 7, 17)
    const ang = Math.atan2(dy, dx)
    return {
      sx,
      sy,
      vx: Math.cos(ang) * speed,
      vy: Math.sin(ang) * speed - 3.8,
    }
  }

  _throwDynamite() {
    const p = this.player
    if (p.dynamite <= 0) {
      this.audio.empty()
      this._callout(p.x, p.y - 76, 'OUTTA DYNAMITE!', '#ff7a5c', 20)
      return
    }
    p.dynamite -= 1
    const { sx, sy, vx, vy } = this._dynamiteVelocity()
    this.dynamites.push({ x: sx, y: sy, vx, vy, rot: 0, vrot: (vx >= 0 ? 1 : -1) * 0.22, fuse: 105, fromEnemy: false })
    this.audio.throwSfx()
    this.audio.fuse(1.75)
    this._emitHud()
  }

  _spawnEnemy(kind, minX, maxX) {
    const diff = this._diff()
    const side = Math.random() < 0.28 ? -1 : 1
    let x = clamp(this.player.x + side * rand(360, 540), minX + 40, maxX - 40)
    let y = GROUND_Y

    // Frontier Sharpshooters perch on elevated roofs/bridges inside the zone when available
    if (kind === 'sharpshooter') {
      const elevated = this.level.platforms.filter((pl) => pl.x >= minX && pl.x + pl.w <= maxX && pl.y <= 542)
      if (elevated.length > 0) {
        const pl = pick(elevated)
        x = pl.x + pl.w * 0.5
        y = pl.y
      }
    }

    const scaleHp = (base) => Math.max(12, Math.round(base * diff.hpMult))
    const scaleScore = (base) => Math.round(base * diff.bountyMult)
    const stageScale = this.currentMapId * 0.6

    if (kind === 'desperado') {
      // Rusher / Bandit: Fast melee threat (2 revolver hits, scales across stages)
      const hp = scaleHp(32 + stageScale * 5)
      this.enemies.push({
        kind, x, y, vx: 0, vy: 0, w: 30, h: 60,
        hp, maxHp: hp,
        speed: (3.05 + this.currentMapId * 0.08) * diff.speedMult,
        dir: -side, anim: 0, cd: 34, flash: 0, stun: 0, score: scaleScore(100),
      })
    } else if (kind === 'bandit') {
      // Outlaw Gunner: Medium-speed ranged shooter with telegraphed shots
      const hp = scaleHp(48 + stageScale * 6)
      this.enemies.push({
        kind, x, y, vx: 0, vy: 0, w: 28, h: 62,
        hp, maxHp: hp,
        speed: (2.2 + this.currentMapId * 0.04) * diff.speedMult, dir: -side, anim: 0,
        cd: Math.round(80 * diff.cdMult), telegraph: 0, flash: 0, stun: 0,
        aimAngle: 0, score: scaleScore(150),
      })
    } else if (kind === 'sharpshooter') {
      const hp = scaleHp(42 + stageScale * 5)
      this.enemies.push({
        kind, x, y, vx: 0, vy: 0, w: 28, h: 62,
        hp, maxHp: hp,
        speed: 0, dir: -side, anim: 0,
        cd: Math.round(Math.max(70, 118 - this.currentMapId * 3) * diff.cdMult),
        glint: 0, flash: 0, stun: 0, aimAngle: Math.PI, score: scaleScore(200),
      })
    } else if (kind === 'dynamiter') {
      const hp = scaleHp(52 + stageScale * 6)
      this.enemies.push({
        kind, x, y, vx: 0, vy: 0, w: 28, h: 62,
        hp, maxHp: hp,
        speed: 2.0 * diff.speedMult, dir: -side, anim: 0,
        cd: Math.round(125 * diff.cdMult), flash: 0, stun: 0, score: scaleScore(180),
      })
    } else if (kind === 'ironclad') {
      // Dynamite Heavy / Bruiser: Armored heavy outlaw
      const hp = scaleHp(135 + stageScale * 15)
      this.enemies.push({
        kind, x, y, vx: 0, vy: 0, w: 48, h: 86,
        hp, maxHp: hp,
        speed: 1.5 * diff.speedMult, dir: -side, anim: 0,
        cd: Math.round(88 * diff.cdMult), flash: 0, stun: 0, score: scaleScore(300),
      })
    } else if (kind === 'boss') {
      const bMeta = STAGE_BOSSES[this.currentMapId] || STAGE_BOSSES[10]
      const hp = scaleHp(520 + this.currentMapId * 110)
      this.enemies.push({
        kind: 'boss',
        name: bMeta.name,
        coat: bMeta.coat,
        hat: bMeta.hat,
        accent: bMeta.accent,
        x: maxX - 200, y: GROUND_Y, vx: 0, vy: 0, w: 58, h: 128,
        hp, maxHp: hp, phase: 1,
        speed: (1.85 + this.currentMapId * 0.05) * diff.speedMult, dir: -1, anim: 0,
        cd: Math.round(76 * diff.cdMult), telegraph: 0,
        dynaCd: Math.round(180 * diff.cdMult), chargeCd: 210, reinforceCd: 300,
        flash: 0, stun: 0, aimAngle: Math.PI, score: scaleScore(1500 + this.currentMapId * 150),
      })
    }
  }

  _update() {
    this.time += 1 / 60
    this.mapElapsed += 1 / 60
    if (this.stageBanner > 0) this.stageBanner -= 1
    if (this.bossBanner > 0) this.bossBanner -= 1
    if (this.goArrowTimer > 0) this.goArrowTimer -= 1
    if (this.comboTimer > 0) {
      this.comboTimer -= 1
      if (this.comboTimer <= 0) this.combo = 0
    }

    if (this.hitStop > 0) {
      this.hitStop -= 1
      this.shake *= 0.88
      return
    }

    if (this.level.meta.theme === 'train' && Math.random() < 0.45) {
      this.particles.push({
        x: this.camX + this.viewW + 20,
        y: rand(80, GROUND_Y - 20),
        vx: rand(-18, -11),
        vy: rand(-0.6, 0.6),
        g: 0,
        r: rand(1.5, 3),
        color: 'rgba(210, 225, 255, 0.35)',
        life: 65,
      })
    }

    this._updatePlayer()
    this._updateEncounters()
    this._updateEnemies()
    this._updateBullets()
    this._updateDynamites()
    this._updateFires()
    this._updatePickups()
    this._updateFx()

    const allCleared = this.encounters.every((e) => e.state === 'cleared')
    if (!this.level.meta.hasBoss && allCleared && this.player.x >= this.level.meta.exitX - 24) {
      this._completeStage()
      return
    }

    const maxWorldCam = Math.max(0, this.level.meta.width - this.viewW)
    const lookAhead = (this.mouse.x - this.viewW * 0.5) * 0.14
    let targetCam = clamp(this.player.x + lookAhead - this.viewW * 0.42, 0, maxWorldCam)
    if (this.activeEncounter) {
      const enc = this.activeEncounter
      const zMin = clamp(enc.lockMin, 0, maxWorldCam)
      const zMax = clamp(enc.lockMax - this.viewW, zMin, maxWorldCam)
      targetCam = clamp(targetCam, zMin, zMax)
    }
    this.camX += (targetCam - this.camX) * 0.12
    this.shake *= 0.84
    if (this.shake < 0.2) this.shake = 0

    this._hudTick += 1
    if (this._hudTick % 4 === 0) this._emitHud()
  }

  _updateEncounters() {
    if (!this.activeEncounter) {
      const next = this.encounters.find((e) => e.state === 'pending' && this.player.x >= e.triggerX)
      if (next) {
        next.state = 'active'
        this.activeEncounter = next
        this.spawnQueue = [...next.enemies]
        this.spawnTimer = 15
        this.goArrowTimer = 0
        if (next.isBoss) {
          this.audio.whistle()
          this.audio.intensity = 1
          this.bossBanner = 120
        } else {
          this.audio.bell()
          this._callout(this.player.x + 120, 280, 'AMBUSH!', '#ffe066', 32)
        }
      }
      return
    }

    if (this.spawnQueue.length > 0) {
      this.spawnTimer -= 1
      if (this.spawnTimer <= 0) {
        const kind = this.spawnQueue.shift()
        this._spawnEnemy(kind, this.activeEncounter.lockMin, this.activeEncounter.lockMax)
        this.spawnTimer = 34
      }
    } else if (this.enemies.length === 0) {
      const finished = this.activeEncounter
      finished.state = 'cleared'
      this.activeEncounter = null
      this.goArrowTimer = 210
      this.audio.pickup()

      if (finished.isBoss) {
        this._completeStage()
      }
    }
  }

  _completeStage() {
    this.state = 'stageclear'
    const diff = this._diff()
    const acc = this.shotsFired > 0 ? Math.round((this.shotsHit / this.shotsFired) * 100) : 100
    const timeBonus = Math.round(Math.max(100, Math.round(Math.max(0, 180 - this.mapElapsed) * 8)) * diff.bountyMult)
    const accBonus = Math.round(acc * 5 * diff.bountyMult)
    this.score += timeBonus + accBonus
    this.stageBounty += timeBonus + accBonus

    if (!this.progress.completedMaps.includes(this.currentMapId)) {
      this.progress.completedMaps.push(this.currentMapId)
    }
    if (this.currentMapId >= this.progress.unlockedMap && this.currentMapId < MAPS.length) {
      this.progress.unlockedMap = this.currentMapId + 1
    }
    if (this.score > this.progress.highScore) {
      this.progress.highScore = this.score
    }
    const prevBest = this.progress.mapBest[this.currentMapId] || 0
    if (this.stageBounty > prevBest) {
      this.progress.mapBest[this.currentMapId] = this.stageBounty
    }
    saveProgress(this.progress)

    this.stageSummary = {
      mapId: this.currentMapId,
      mapCode: this.level.meta.code,
      totalStages: STAGE_CONFIGS.length,
      mapName: this.level.meta.name,
      timeOfDay: this.level.meta.timeOfDay,
      bountyEarned: this.stageBounty,
      kills: this.kills,
      accuracy: acc,
      timeBonus,
      elapsedSec: Math.round(this.mapElapsed),
      hasNext: this.currentMapId < MAPS.length,
    }
    this.audio.bell()
    this._emitHud()
  }

  _updatePlayer() {
    const p = this.player
    if (p.invuln > 0) p.invuln -= 1
    if (p.rollCd > 0) p.rollCd -= 1
    if (p.kickCd > 0) p.kickCd -= 1
    if (p.kickTimer > 0) p.kickTimer -= 1
    if (p.dropTimer > 0) p.dropTimer -= 1
    if (p.fireCd > 0) p.fireCd -= 1
    if (p.muzzleFlash > 0) p.muzzleFlash -= 1

    const wx = this.mouse.x + this.camX
    const wy = this.mouse.y
    p.aimAngle = Math.atan2(wy - (p.y - 39), wx - p.x)
    p.aimFace = Math.cos(p.aimAngle) >= 0 ? 1 : -1

    if (p.rollTimer > 0) {
      p.rollTimer -= 1
      p.vx = p.rollDir * 10.5
      if (p.rollTimer % 3 === 0) this._dust(p.x, p.y, 2)
    } else {
      const move = (this.keys['d'] || this.keys['arrowright'] ? 1 : 0) - (this.keys['a'] || this.keys['arrowleft'] ? 1 : 0)
      const targetVx = move * 5.7
      p.vx += (targetVx - p.vx) * 0.28
      if (Math.abs(p.vx) < 0.1) p.vx = 0
      if (Math.abs(p.vx) > 0.6 && p.onGround) {
        p.walkAnim += 0.28
      }
    }

    if (this.mouse.down && p.rollTimer <= 0 && p.fireCd <= 0) {
      this._fireWeapon()
    }

    const prevY = p.y
    p.vy = Math.min(MAX_FALL, p.vy + GRAVITY)
    const minX = this.activeEncounter ? this.activeEncounter.lockMin + 32 : 32
    const maxX = this.activeEncounter ? this.activeEncounter.lockMax - 32 : this.level.meta.width - 32
    p.x = clamp(p.x + p.vx, minX, maxX)
    p.y += p.vy

    let landed = false
    if (p.y >= GROUND_Y) {
      if (!p.onGround && p.vy > 4) this.audio.land()
      p.y = GROUND_Y
      p.vy = 0
      landed = true
    } else if (p.vy >= 0 && p.dropTimer <= 0) {
      for (const pl of this.level.platforms) {
        if (p.x >= pl.x - 8 && p.x <= pl.x + pl.w + 8 && prevY <= pl.y + 4 && p.y >= pl.y) {
          if (!p.onGround && p.vy > 4) this.audio.land()
          p.y = pl.y
          p.vy = 0
          landed = true
          break
        }
      }
    }
    p.onGround = landed
    if (landed) p.jumpsLeft = 2
  }

  _applyAimAssist(rawAngle, mx, my) {
    // Subtle magnetic aim-assist: gentle snap within a ~7 deg cone without auto-aiming
    let bestAngle = rawAngle
    let bestScore = Infinity
    for (const e of this.enemies) {
      const tx = e.x
      const ty = e.y - e.h * 0.55
      const dist = Math.hypot(tx - mx, ty - my)
      if (dist > 780) continue
      const ang = Math.atan2(ty - my, tx - mx)
      let diff = ang - rawAngle
      while (diff > Math.PI) diff -= Math.PI * 2
      while (diff < -Math.PI) diff += Math.PI * 2
      if (Math.abs(diff) < 0.12 && Math.abs(diff) * 400 + dist * 0.25 < bestScore) {
        bestScore = Math.abs(diff) * 400 + dist * 0.25
        bestAngle = rawAngle + diff * 0.55
      }
    }
    return bestAngle
  }

  _fireWeapon() {
    const p = this.player
    const w = p.weapon
    if (w.ammoKey) {
      if (p.ammo[w.ammoKey] <= 0) {
        p.fireCd = 16
        this.audio.empty()
        this._callout(p.x, p.y - 78, 'CLICK! NO AMMO', '#ffb347', 18)
        return
      }
      p.ammo[w.ammoKey] -= 1
    }

    p.fireCd = w.cd
    p.muzzleFlash = 4
    this.shake = Math.max(this.shake, w.shake)
    p.vx -= Math.cos(p.aimAngle) * w.recoil * 0.35
    this.shotsFired += 1

    const muzzleLen = w.id === 'revolver' ? 30 : 40
    const mx = p.x + Math.cos(p.aimAngle) * muzzleLen
    const my = p.y - 39 + Math.sin(p.aimAngle) * muzzleLen
    const assistedAngle = this._applyAimAssist(p.aimAngle, mx, my)

    for (let i = 0; i < w.pellets; i++) {
      const ang = assistedAngle + (Math.random() - 0.5) * w.spread
      this.bullets.push({
        x: mx, y: my,
        vx: Math.cos(ang) * w.speed,
        vy: Math.sin(ang) * w.speed,
        dmg: w.dmg, knock: w.knock, life: w.life,
        r: w.id === 'coachgun' ? 6.5 : w.id === 'shotgun' ? 2.5 : 3.2,
        kind: w.id, fromEnemy: false, countedHit: false,
      })
    }

    if (w.casing) {
      this.casings.push({
        x: p.x + Math.cos(p.aimAngle) * 14,
        y: p.y - 40,
        vx: -p.aimFace * rand(1.5, 3.8),
        vy: rand(-4.5, -2),
        rot: rand(0, Math.PI * 2),
        vrot: rand(-0.3, 0.3),
        life: 90,
      })
    }

    if (w.id === 'revolver') this.audio.revolver()
    else if (w.id === 'repeater') this.audio.repeater()
    else if (w.id === 'shotgun') {
      this.audio.shotgun()
      this._callout(mx, my - 18, 'BOOM!', '#ffae42', 24)
    } else {
      this.audio.cannon()
      this._callout(mx, my - 18, 'DRAGON BREATH!', '#ff6a1a', 26)
    }

    if (w.id !== 'repeater' && Math.random() < 0.22) {
      this._callout(mx, my - 20, pick(BANG_WORDS), '#ffe159', 22)
    }
    this._emitHud()
  }

  _updateEnemies() {
    const p = this.player
    const diff = this._diff()
    const minX = this.activeEncounter ? this.activeEncounter.lockMin + 36 : 40
    const maxX = this.activeEncounter ? this.activeEncounter.lockMax - 36 : this.level.meta.width - 40

    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i]
      if (e.flash > 0) e.flash -= 1
      if (e.stun > 0) {
        e.stun -= 1
        e.vx *= 0.88
      } else {
        const dx = p.x - e.x
        const dy = p.y - e.y
        const dist = Math.hypot(dx, dy)
        e.dir = dx >= 0 ? 1 : -1

        if (e.kind === 'desperado') {
          e.vx += (e.dir * e.speed - e.vx) * 0.2
          e.anim += 0.26
          if (Math.abs(dx) < 34 && Math.abs(dy) < 52 && e.cd <= 0) {
            this._hurtPlayer(11, e.dir * 6)
            e.cd = 40
          }
          if (e.cd > 0) e.cd -= 1
        } else if (e.kind === 'bandit') {
          e.aimAngle = Math.atan2(p.y - 38 - (e.y - 37), dx)
          let desiredVx = 0
          if (dist > 440) desiredVx = e.dir * e.speed
          else if (dist < 220) desiredVx = -e.dir * e.speed
          else {
            const nearCover = this.level.covers.find((c) => Math.abs(c.x + c.w * 0.5 - e.x) < 120)
            if (nearCover) {
              const cx = nearCover.x + nearCover.w * 0.5
              if (Math.abs(cx - e.x) > 10) desiredVx = Math.sign(cx - e.x) * e.speed * 0.8
            }
          }
          e.vx += (desiredVx - e.vx) * 0.2
          e.anim += 0.2
          e.cd -= 1
          e.telegraph = e.cd <= 18 && e.cd > 0 && Math.abs(dx) < 680 ? e.cd : 0
          if (e.cd <= 0 && Math.abs(dx) < 680) {
            e.cd = Math.round(Math.max(54, 105 - this.currentMapId * 4) * diff.cdMult)
            e.telegraph = 0
            this.audio.enemyShot()
            const ang = e.aimAngle + (Math.random() - 0.5) * 0.08
            const bSpd = 9.8 + this.currentMapId * 0.18
            this.bullets.push({
              x: e.x + Math.cos(ang) * 24,
              y: e.y - 37 + Math.sin(ang) * 24,
              vx: Math.cos(ang) * bSpd,
              vy: Math.sin(ang) * bSpd,
              dmg: 10, knock: 3, life: 105, r: 3.5, kind: 'enemy', fromEnemy: true,
            })
          }
        } else if (e.kind === 'sharpshooter') {
          e.aimAngle = Math.atan2(p.y - 38 - (e.y - 39), dx)
          e.cd -= 1
          const glintWindow = Math.round(28 * diff.cdMult)
          if (e.cd <= glintWindow && e.cd > 0) e.glint = e.cd
          else e.glint = 0
          if (e.cd <= 0 && Math.abs(dx) < 840) {
            e.cd = Math.round(Math.max(80, 125 - this.currentMapId * 3) * diff.cdMult)
            e.glint = 0
            this.audio.revolver()
            this.bullets.push({
              x: e.x + Math.cos(e.aimAngle) * 34,
              y: e.y - 39 + Math.sin(e.aimAngle) * 34,
              vx: Math.cos(e.aimAngle) * 16.5,
              vy: Math.sin(e.aimAngle) * 16.5,
              dmg: 16, knock: 5, life: 90, r: 3.8, kind: 'enemy', fromEnemy: true,
            })
          }
        } else if (e.kind === 'dynamiter') {
          let desiredVx = 0
          if (dist > 450) desiredVx = e.dir * e.speed
          else if (dist < 220) desiredVx = -e.dir * e.speed
          e.vx += (desiredVx - e.vx) * 0.18
          e.anim += 0.2
          e.cd -= 1
          if (e.cd <= 0 && Math.abs(dx) < 620) {
            e.cd = Math.round(145 * diff.cdMult)
            const throwVx = clamp(dx * 0.032, -11, 11)
            this.dynamites.push({
              x: e.x + e.dir * 14,
              y: e.y - 44,
              vx: throwVx,
              vy: -9.8,
              rot: 0,
              vrot: e.dir * 0.2,
              fuse: 95,
              fromEnemy: true,
            })
            this.audio.throwSfx()
            this.audio.fuse(1.5)
          }
        } else if (e.kind === 'ironclad') {
          e.vx += (e.dir * e.speed - e.vx) * 0.14
          e.anim += 0.14
          e.cd -= 1
          if (e.cd <= 0 && Math.abs(dx) < 420) {
            e.cd = Math.round(92 * diff.cdMult)
            this.audio.shotgun()
            const baseAng = Math.atan2(p.y - 38 - (e.y - 54), dx)
            for (let s = -1; s <= 2; s++) {
              const ang = baseAng + (s - 0.5) * 0.09
              this.bullets.push({
                x: e.x + e.dir * 26,
                y: e.y - 54,
                vx: Math.cos(ang) * 10.2,
                vy: Math.sin(ang) * 10.2,
                dmg: 8, knock: 4, life: 44, r: 3.2, kind: 'enemy', fromEnemy: true,
              })
            }
          }
        } else if (e.kind === 'boss') {
          if (e.phase === 1 && e.hp <= e.maxHp * 0.5) {
            e.phase = 2
            this.shake = 14
            this.audio.whistle()
            this._callout(e.x, e.y - 145, 'PHASE 2! SHOWDOWN!', '#ff4d1a', 34)
          }
          const spd = e.phase === 2 ? e.speed * 1.3 : e.speed
          if (Math.abs(dx) > 220) e.vx += (e.dir * spd - e.vx) * 0.12
          else e.vx *= 0.85
          e.anim += 0.14
          e.aimAngle = Math.atan2(p.y - 38 - (e.y - 82), dx)

          // Telegraphed Spread Shot
          e.cd -= 1
          e.telegraph = e.cd <= 22 && e.cd > 0 ? e.cd : 0
          if (e.cd <= 0) {
            e.cd = e.phase === 2 ? Math.max(40, 56 - this.currentMapId) : Math.max(62, 82 - this.currentMapId)
            e.telegraph = 0
            const shots = e.phase === 2 ? 4 : 3
            for (let s = 0; s < shots; s++) {
              const ang = e.aimAngle + (s - (shots - 1) * 0.5) * 0.12
              this.bullets.push({
                x: e.x + e.dir * 24 + Math.cos(ang) * 20,
                y: e.y - 82 + Math.sin(ang) * 20,
                vx: Math.cos(ang) * 10.5,
                vy: Math.sin(ang) * 10.5,
                dmg: 12, knock: 4.5, life: 110, r: 4.2, kind: 'enemy', fromEnemy: true,
              })
            }
            this.audio.revolver()
          }

          // Telegraphed Charge Burst
          e.chargeCd -= 1
          if (e.chargeCd <= 0) {
            e.chargeCd = e.phase === 2 ? 175 : 230
            e.vx = e.dir * 12
            this._callout(e.x, e.y - 140, 'CHARGE!', '#ff9429', 26)
          }

          // Dynamite volley
          e.dynaCd -= 1
          if (e.dynaCd <= 0) {
            e.dynaCd = e.phase === 2 ? 145 : 200
            const throwVx = clamp(dx * 0.032, -12, 12)
            this.dynamites.push({
              x: e.x + e.dir * 20,
              y: e.y - 90,
              vx: throwVx,
              vy: -10,
              rot: 0,
              vrot: e.dir * 0.25,
              fuse: 92,
              fromEnemy: true,
            })
            this.audio.throwSfx()
          }

          // Outlaw reinforcements in Phase 2
          if (e.phase === 2) {
            e.reinforceCd -= 1
            if (e.reinforceCd <= 0 && this.enemies.length < 4) {
              e.reinforceCd = 320
              this._spawnEnemy(Math.random() < 0.55 ? 'desperado' : 'bandit', minX, maxX)
            }
          }
        }
      }

      e.vy = Math.min(MAX_FALL, e.vy + GRAVITY)
      e.x = clamp(e.x + e.vx, minX, maxX)
      e.y += e.vy
      // Keep sharpshooters on their platform if spawned above ground
      let landed = false
      if (e.y >= GROUND_Y) {
        e.y = GROUND_Y
        e.vy = 0
        landed = true
      } else if (e.kind === 'sharpshooter' && e.vy >= 0) {
        for (const pl of this.level.platforms) {
          if (e.x >= pl.x && e.x <= pl.x + pl.w && Math.abs(e.y - pl.y) < 12) {
            e.y = pl.y
            e.vy = 0
            landed = true
            break
          }
        }
      }
      if (!landed && e.y >= GROUND_Y) {
        e.y = GROUND_Y
        e.vy = 0
      }

      if (e.hp <= 0) {
        this._killEnemy(e, i)
      }
    }
  }

  _updateBullets() {
    const p = this.player
    const worldW = this.level.meta.width
    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const b = this.bullets[i]
      b.x += b.vx
      b.y += b.vy
      b.life -= 1
      if (b.kind === 'coachgun') b.vy += 0.16

      let remove = b.life <= 0 || b.x < 0 || b.x > worldW || b.y > GROUND_Y

      if (b.y >= GROUND_Y && b.kind === 'coachgun') {
        this._explode(b.x, GROUND_Y - 6, 95, 70, true, false)
        remove = true
      }

      if (!remove && b.fromEnemy) {
        for (const c of this.level.covers) {
          if (b.x >= c.x && b.x <= c.x + c.w && b.y >= GROUND_Y - c.h) {
            this._sparks(b.x, b.y, 4, '#d9a441')
            this.audio.ricochet()
            remove = true
            break
          }
        }
        if (!remove && Math.abs(b.x - p.x) < 16 && b.y >= p.y - p.h && b.y <= p.y) {
          this._hurtPlayer(b.dmg, Math.sign(b.vx) * b.knock)
          remove = true
        }
      } else if (!remove) {
        for (const e of this.enemies) {
          const hitW = e.w * 0.68 + b.r
          if (Math.abs(b.x - e.x) < hitW && b.y >= e.y - e.h - 6 && b.y <= e.y + 4) {
            if (!b.countedHit) {
              this.shotsHit += 1
              b.countedHit = true
            }
            if (b.kind === 'coachgun') {
              this._explode(b.x, b.y, 100, 75, true, false)
            } else {
              this._damageEnemy(e, b.dmg, Math.sign(b.vx) * b.knock, '#fff0b3')
              this._sparks(b.x, b.y, 5, e.kind === 'ironclad' ? '#ffd466' : '#ff5c40')
              if (e.kind === 'ironclad') this.audio.clang()
              else this.audio.hit()
            }
            remove = true
            break
          }
        }
        if (!remove) {
          for (const pr of this.props) {
            const sz = PROP_SIZES[pr.kind]
            if (Math.abs(b.x - pr.x) < sz.w * 0.55 && b.y >= pr.y - sz.h && b.y <= pr.y) {
              if (b.kind === 'coachgun') this._explode(b.x, b.y, 95, 70, true, false)
              else this._damageProp(pr, b.dmg)
              remove = true
              break
            }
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
      if (d.y >= GROUND_Y - 5) {
        d.y = GROUND_Y - 5
        d.vy = -d.vy * 0.42
        d.vx *= 0.72
        d.vrot *= 0.7
      }
      if (d.fuse <= 0) {
        this._explode(d.x, d.y, d.fromEnemy ? 110 : 145, d.fromEnemy ? 24 : 130, false, d.fromEnemy)
        this.dynamites.splice(i, 1)
      }
    }
  }

  _explode(x, y, radius, dmg, leaveFire, hurtPlayerToo = false) {
    this.audio.explosion(radius / 110)
    this.hitStop = Math.max(this.hitStop, 3)
    this.shake = Math.max(this.shake, 16)
    this._callout(x, y - 34, 'KABOOM!', '#ff6a1a', 34)
    this.shockwaves.push({ x, y, r: 12, maxR: radius, life: 18, color: '#ff9429' })
    this._sparks(x, y, 26, '#ffae42')
    this._dust(x, y, 16, '#4a3830')

    if (leaveFire) {
      this.fires.push({ x, y: GROUND_Y, r: 44, life: 240, tick: 0 })
    }

    if (hurtPlayerToo) {
      const p = this.player
      const pDist = Math.hypot(p.x - x, p.y - 32 - y)
      if (pDist <= radius) {
        this._hurtPlayer(dmg, Math.sign(p.x - x || 1) * 9)
      }
    } else {
      for (const e of this.enemies) {
        const dist = Math.hypot(e.x - x, e.y - e.h * 0.5 - y)
        if (dist <= radius + e.w * 0.4) {
          const falloff = 1 - (dist / (radius + e.w * 0.4)) * 0.55
          const kb = Math.sign(e.x - x || 1) * 11
          this._damageEnemy(e, Math.round(dmg * falloff), kb, '#ff9f43', true)
        }
      }
    }

    for (let i = this.props.length - 1; i >= 0; i--) {
      const pr = this.props[i]
      if (Math.hypot(pr.x - x, pr.y - 20 - y) <= radius) {
        this._damageProp(pr, 999)
      }
    }
  }

  _updateFires() {
    for (let i = this.fires.length - 1; i >= 0; i--) {
      const f = this.fires[i]
      f.life -= 1
      f.tick += 1
      if (f.tick % 18 === 0) {
        for (const e of this.enemies) {
          if (Math.abs(e.x - f.x) < f.r + e.w * 0.3 && e.y > f.y - 36) {
            this._damageEnemy(e, 10, 0, '#ff7a1a')
          }
        }
      }
      if (f.life <= 0) this.fires.splice(i, 1)
    }
  }

  _damageProp(pr, dmg) {
    pr.hp -= dmg
    pr.flash = 5
    this._sparks(pr.x, pr.y - 20, 6, pr.kind === 'barrel' ? '#ff6a1a' : '#b87638')
    if (pr.hp > 0) return

    const idx = this.props.indexOf(pr)
    if (idx !== -1) this.props.splice(idx, 1)

    if (pr.kind === 'barrel') {
      this._explode(pr.x, pr.y - 22, 155, 140, true, false)
    } else {
      this.audio.smash()
      this._callout(pr.x, pr.y - 28, 'SMASH!', '#e0a458', 22)
      const diff = this._diff()
      const r = Math.random()
      const kind = r < diff.tonicWeight ? 'tonic' : r < diff.tonicWeight + 0.25 ? 'dynamite' : 'ammo'
      this.pickups.push({ x: pr.x, y: pr.y, kind, life: 900 })
    }
  }

  _damageEnemy(e, dmg, kbX, color = '#fff0b3', big = false) {
    e.hp -= dmg
    e.flash = 5
    e.vx += kbX * (e.kind === 'boss' ? 0.15 : e.kind === 'ironclad' ? 0.45 : 1)
    this.dmgNums.push({
      x: e.x + rand(-10, 10),
      y: e.y - e.h - 6,
      val: dmg,
      color,
      big,
      life: 32,
    })
  }

  _killEnemy(e, idx) {
    this.enemies.splice(idx, 1)
    this.kills += 1
    this.combo += 1
    this.comboTimer = 270 // 4.5s streak window
    const comboMult = 1 + Math.min(3, Math.floor(this.combo / 3) * 0.5)
    const earned = Math.round(e.score * comboMult)
    this.score += earned
    this.stageBounty += earned
    if (this.score > this.progress.highScore) {
      this.progress.highScore = this.score
      saveProgress(this.progress)
    }

    this._sparks(e.x, e.y - e.h * 0.5, e.kind === 'boss' ? 45 : 14, '#ffd466')
    this._callout(
      e.x,
      e.y - e.h - 14,
      e.kind === 'boss' ? `${e.name} DOWN!` : pick(KILL_WORDS),
      '#ffd95e',
      e.kind === 'boss' ? 36 : 24
    )
    if (e.kind === 'boss') {
      this.audio.explosion(1.5)
      this.hitStop = 6
      this.shake = 20
      this.pickups.push({ x: e.x - 22, y: e.y, kind: 'healthpack', life: 1200 })
      this.pickups.push({ x: e.x + 22, y: e.y, kind: 'ammo', life: 1200 })
    } else if (e.kind === 'ironclad') {
      // Heavy Bruiser drops bonus ammo (and occasional tonic)
      this.pickups.push({ x: e.x - 10, y: e.y, kind: 'ammo', life: 900 })
      if (Math.random() < 0.45) {
        this.pickups.push({ x: e.x + 14, y: e.y, kind: 'tonic', life: 900 })
      }
    } else {
      const diff = this._diff()
      const p = this.player
      const lowAmmo = p.ammo.repeater < 25 || p.ammo.shotgun < 5 || p.ammo.coachgun < 2
      const dropChance = Math.max(0.28, (lowAmmo ? 0.55 : 0.38) + diff.dropBonus * 0.5)
      if (Math.random() < dropChance) {
        const r = Math.random()
        let kind = 'ammo'
        if (!lowAmmo || p.hp < 50) {
          kind = r < diff.tonicWeight ? 'tonic' : r < diff.tonicWeight + 0.22 ? 'dynamite' : 'ammo'
        } else {
          kind = r < 0.65 ? 'ammo' : r < 0.85 ? 'tonic' : 'dynamite'
        }
        this.pickups.push({
          x: e.x,
          y: e.y,
          kind,
          life: 900,
        })
      }
    }
    this._emitHud()
  }

  _hurtPlayer(dmg, kbX) {
    const p = this.player
    if (p.invuln > 0) return
    const scaledDmg = Math.max(1, Math.round(dmg * this._diff().dmgMult))
    p.hp = Math.max(0, p.hp - scaledDmg)
    p.invuln = 42
    p.vx += kbX
    this.shake = Math.max(this.shake, 9)
    this.audio.hurt()
    this._sparks(p.x, p.y - 36, 10, '#ff4d4d')
    this._emitHud()

    if (p.hp <= 0) {
      this.state = 'gameover'
      this.audio.gameOver()
      this._emitHud()
    }
  }

  _updatePickups() {
    const p = this.player

    // Respawning level Health Packets & Ammo Caches
    for (const sp of this.supplyPads) {
      if (!sp.active) {
        sp.respawnTimer -= 1
        if (sp.respawnTimer <= 0) sp.active = true
        continue
      }
      if (Math.abs(sp.x - p.x) < 36 && Math.abs(sp.y - p.y) < 54) {
        if (sp.kind === 'healthpack') {
          if (p.hp >= p.maxHp) continue // Full-HP guard: do not waste Health Packet
          p.hp = Math.min(p.maxHp, p.hp + 35)
          this.audio.tonic()
          this._callout(p.x, p.y - 84, '+35 HP!', '#ff6b6b', 22)
          sp.active = false
          sp.respawnTimer = 1200 // 20s respawn cooldown
          this._emitHud()
        } else if (sp.kind === 'ammo') {
          const needsAmmo =
            p.ammo.repeater < WEAPONS[1].maxAmmo ||
            p.ammo.shotgun < WEAPONS[2].maxAmmo ||
            p.ammo.coachgun < WEAPONS[3].maxAmmo
          if (!needsAmmo) continue
          p.ammo.repeater = Math.min(WEAPONS[1].maxAmmo, p.ammo.repeater + WEAPONS[1].pickup)
          p.ammo.shotgun = Math.min(WEAPONS[2].maxAmmo, p.ammo.shotgun + WEAPONS[2].pickup)
          p.ammo.coachgun = Math.min(WEAPONS[3].maxAmmo, p.ammo.coachgun + WEAPONS[3].pickup)
          this.audio.pickup()
          this._callout(p.x, p.y - 80, '+AMMO REFILL!', '#ffe066', 20)
          sp.active = false
          sp.respawnTimer = 720 // 12s respawn cooldown
          this._emitHud()
        }
      }
    }

    // Transient crate/enemy drops
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const pk = this.pickups[i]
      pk.life -= 1
      if (pk.life <= 0) {
        this.pickups.splice(i, 1)
        continue
      }
      if (Math.abs(pk.x - p.x) < 34 && Math.abs(pk.y - p.y) < 52) {
        if (pk.kind === 'tonic' || pk.kind === 'healthpack') {
          if (p.hp >= p.maxHp) continue // Full-HP guard
          const heal = pk.kind === 'healthpack' ? 40 : 35
          p.hp = Math.min(p.maxHp, p.hp + heal)
          this.audio.tonic()
          this._callout(p.x, p.y - 84, pk.kind === 'healthpack' ? '+40 HP!' : pick(TONIC_QUIPS), '#6ef293', 20)
        } else if (pk.kind === 'dynamite') {
          if (p.dynamite >= 9) continue
          p.dynamite = Math.min(9, p.dynamite + 2)
          this.audio.pickup()
          this._callout(p.x, p.y - 80, '+2 DYNAMITE!', '#ff8c42', 20)
        } else {
          p.ammo.repeater = Math.min(WEAPONS[1].maxAmmo, p.ammo.repeater + WEAPONS[1].pickup)
          p.ammo.shotgun = Math.min(WEAPONS[2].maxAmmo, p.ammo.shotgun + WEAPONS[2].pickup)
          p.ammo.coachgun = Math.min(WEAPONS[3].maxAmmo, p.ammo.coachgun + WEAPONS[3].pickup)
          this.audio.pickup()
          this._callout(p.x, p.y - 80, '+AMMO!', '#ffe066', 20)
        }
        this.pickups.splice(i, 1)
        this._emitHud()
      }
    }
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
    for (let i = this.casings.length - 1; i >= 0; i--) {
      const c = this.casings[i]
      c.vy += 0.35
      c.x += c.vx
      c.y += c.vy
      c.rot += c.vrot
      if (c.y >= GROUND_Y) {
        c.y = GROUND_Y
        c.vy = -c.vy * 0.35
        c.vx *= 0.65
      }
      c.life -= 1
      if (c.life <= 0) this.casings.splice(i, 1)
    }
    for (let i = this.callouts.length - 1; i >= 0; i--) {
      const c = this.callouts[i]
      c.y -= 0.7
      c.life -= 1
      if (c.life <= 0) this.callouts.splice(i, 1)
    }
    for (let i = this.dmgNums.length - 1; i >= 0; i--) {
      const d = this.dmgNums[i]
      d.y -= 1.1
      d.life -= 1
      if (d.life <= 0) this.dmgNums.splice(i, 1)
    }
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const s = this.shockwaves[i]
      s.r += (s.maxR - s.r) * 0.28
      s.life -= 1
      if (s.life <= 0) this.shockwaves.splice(i, 1)
    }
    for (const pr of this.props) {
      if (pr.flash > 0) pr.flash -= 1
    }
  }

  _dust(x, y, count, color = '#d6a472') {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: x + rand(-8, 8),
        y: y - rand(0, 8),
        vx: rand(-2.2, 2.2),
        vy: rand(-2.4, -0.3),
        g: -0.02,
        r: rand(3, 7),
        color,
        life: randInt(14, 26),
      })
    }
  }

  _sparks(x, y, count, color) {
    for (let i = 0; i < count; i++) {
      const a = rand(0, Math.PI * 2)
      const sp = rand(2, 7.5)
      this.particles.push({
        x, y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 1.5,
        g: 0.22,
        r: rand(2, 4.5),
        color,
        life: randInt(12, 24),
      })
    }
  }

  _callout(x, y, text, color, size = 24) {
    this.callouts.push({
      x, y, text, color, size,
      rot: rand(-0.14, 0.14),
      life: 48,
      maxLife: 48,
    })
  }

  _render() {
    const g = this.ctx
    const shakeAmt = this.settings.screenShake ? this.shake : 0
    const sx = (Math.random() - 0.5) * shakeAmt
    const sy = (Math.random() - 0.5) * shakeAmt
    const exitUnlocked = this.encounters.every((e) => e.state === 'cleared')

    g.save()
    g.translate(sx, sy)
    drawBackground(g, this.camX, this.time, this.level, this.viewW, exitUnlocked)

    g.save()
    g.translate(-this.camX, 0)

    for (const f of this.fires) drawFire(g, f, this.time)
    for (const pr of this.props) drawProp(g, pr)
    for (const sp of this.supplyPads) drawPickup(g, sp, this.time)
    for (const pk of this.pickups) drawPickup(g, pk, this.time)
    for (const c of this.casings) {
      g.save()
      g.translate(c.x, c.y)
      g.rotate(c.rot)
      g.fillStyle = '#e6b85c'
      g.fillRect(-3, -1.5, 6, 3)
      g.restore()
    }
    for (const e of this.enemies) drawEnemy(g, e, this.time)
    drawPlayer(g, this.player, this.time)

    if (this.mouse.aimingDynamite && this.player.dynamite > 0) {
      const { sx: dx0, sy: dy0, vx, vy } = this._dynamiteVelocity()
      const pts = []
      let px = dx0, py = dy0, pvx = vx, pvy = vy
      for (let t = 0; t < 26; t++) {
        pvy += 0.42
        px += pvx
        py += pvy
        if (t % 2 === 0) pts.push({ x: px, y: py })
        if (py >= GROUND_Y) break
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

    if (this.stageBanner > 0 && this.state === 'playing') {
      const a = Math.min(1, this.stageBanner / 25)
      g.save()
      g.globalAlpha = a
      g.font = 'bold 38px "Rye", Georgia, serif'
      g.textAlign = 'center'
      g.lineWidth = 6
      g.strokeStyle = '#1f0e06'
      const label = `STAGE ${this.level.meta.code} / ${STAGE_CONFIGS.length} · ${this.level.meta.name.toUpperCase()}`
      g.strokeText(label, this.viewW * 0.5, 165)
      g.fillStyle = '#ffe082'
      g.fillText(label, this.viewW * 0.5, 165)
      g.restore()
    }

    if (this.bossBanner > 0 && this.state === 'playing') {
      const a = Math.min(1, this.bossBanner / 20)
      const bMeta = STAGE_BOSSES[this.currentMapId] || STAGE_BOSSES[10]
      g.save()
      g.globalAlpha = a
      g.font = 'bold 46px "Bangers", Impact, sans-serif'
      g.textAlign = 'center'
      g.lineWidth = 7
      g.strokeStyle = '#1f0805'
      g.strokeText('⚠ BOSS INCOMING! ⚠', this.viewW * 0.5, 210)
      g.fillStyle = '#ff5c33'
      g.fillText('⚠ BOSS INCOMING! ⚠', this.viewW * 0.5, 210)
      g.font = 'bold 26px "Rye", Georgia, serif'
      g.strokeText(bMeta.name, this.viewW * 0.5, 250)
      g.fillStyle = '#ffe082'
      g.fillText(bMeta.name, this.viewW * 0.5, 250)
      g.restore()
    }

    if (this.goArrowTimer > 0 && !this.activeEncounter && this.state === 'playing') {
      const bob = Math.sin(this.time * 12) * 10
      const ax = this.viewW - 140 + bob
      const ay = VIEW_H * 0.42
      g.save()
      g.font = 'bold 46px "Bangers", Impact, sans-serif'
      g.textAlign = 'center'
      g.lineWidth = 6
      g.strokeStyle = '#1b0d06'
      g.strokeText('GO ➔', ax, ay)
      g.fillStyle = '#8ef5a0'
      g.fillText('GO ➔', ax, ay)
      g.restore()
    }

    if (this.state === 'playing') {
      const mx = this.mouse.x
      const my = this.mouse.y
      drawGlow(g, 'rgba(255, 200, 90, 0.22)', mx, my, 18, 0.6)
      circle(g, mx, my, 11, null, '#ffe082', 2)
      circle(g, mx, my, 2.5, '#ff6a2b')
    }

    g.restore()
  }

  _emitHud() {
    if (!this.onHudUpdate) return
    const p = this.player
    const boss = this.enemies.find((e) => e.kind === 'boss')
    const w = p.weapon
    const remainingInZone = this.activeEncounter
      ? this.spawnQueue.length + this.enemies.length
      : 0

    this.onHudUpdate({
      state: this.state,
      hp: p.hp,
      maxHp: p.maxHp,
      rollReady: p.rollCd <= 0 ? 1 : 1 - p.rollCd / 54,
      kickReady: p.kickCd <= 0 ? 1 : 1 - p.kickCd / 34,
      weaponIdx: p.weaponIdx,
      weaponName: w.name,
      weaponShort: w.short,
      ammo: w.ammoKey ? p.ammo[w.ammoKey] : '∞',
      allAmmo: { ...p.ammo },
      dynamite: p.dynamite,
      mapId: this.currentMapId,
      mapCode: this.level.meta.code,
      totalStages: STAGE_CONFIGS.length,
      mapName: this.level.meta.name,
      timeOfDay: this.level.meta.timeOfDay,
      mapProgress: clamp(p.x / this.level.meta.exitX, 0, 1),
      hasBossMap: this.level.meta.hasBoss,
      inAmbush: Boolean(this.activeEncounter),
      remainingInZone,
      score: this.score,
      highScore: this.progress.highScore,
      kills: this.kills,
      combo: this.combo,
      comboMult: 1 + Math.min(3, Math.floor(this.combo / 3) * 0.5),
      muted: this.audio.muted,
      musicOn: this.audio.musicOn,
      isFullscreen: Boolean(document.fullscreenElement),
      boss: boss ? { name: boss.name, hp: boss.hp, maxHp: boss.maxHp, phase: boss.phase } : null,
      campaign: { ...this.progress },
      stageSummary: this.stageSummary,
    })
  }
}
