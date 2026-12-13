// Fully procedural audio: every sound is synthesized with the Web Audio API.
// No external audio files are used anywhere in the project.

const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12)

export class AudioEngine {
  constructor() {
    this.ctx = null
    this.muted = false
    this.musicOn = true
    this.sfxVol = 0.9
    this.bgmVol = 0.55
    this.intensity = 0
    this._timer = null
    this._step = 0
    this._nextTime = 0
    this._lastPlay = {}
  }

  init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume()
      return
    }
    const AC = window.AudioContext || window.webkitAudioContext
    if (!AC) return
    const ctx = (this.ctx = new AC())
    this.master = ctx.createGain()
    this.master.gain.value = this.muted ? 0 : 0.8
    const comp = ctx.createDynamicsCompressor()
    comp.threshold.value = -14
    comp.knee.value = 18
    comp.ratio.value = 6
    comp.attack.value = 0.003
    comp.release.value = 0.2
    this.master.connect(comp)
    comp.connect(ctx.destination)

    this.sfx = ctx.createGain()
    this.sfx.gain.value = this.sfxVol
    this.sfx.connect(this.master)

    this.musicBus = ctx.createGain()
    this.musicBus.gain.value = this.bgmVol
    this.musicBus.connect(this.master)

    // Canyon-ish reverb from a generated impulse response
    const len = Math.floor(ctx.sampleRate * 1.8)
    const ir = ctx.createBuffer(2, len, ctx.sampleRate)
    for (let c = 0; c < 2; c++) {
      const d = ir.getChannelData(c)
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2)
    }
    this.reverb = ctx.createConvolver()
    this.reverb.buffer = ir
    this.revSend = ctx.createGain()
    this.revSend.gain.value = 0.28
    this.revSend.connect(this.reverb)
    this.reverb.connect(this.master)

    // shared noise buffer
    const nl = ctx.sampleRate * 2
    this.noiseBuf = ctx.createBuffer(1, nl, ctx.sampleRate)
    const nd = this.noiseBuf.getChannelData(0)
    for (let i = 0; i < nl; i++) nd[i] = Math.random() * 2 - 1

    this._startWind()
    this._startMusic()
  }

  setMuted(m) {
    this.muted = m
    if (this.master) this.master.gain.setTargetAtTime(m ? 0 : 0.8, this.ctx.currentTime, 0.03)
  }

  setSfxVolume(v) {
    this.sfxVol = Math.max(0, Math.min(1, v))
    if (this.sfx) this.sfx.gain.setTargetAtTime(this.sfxVol, this.ctx.currentTime, 0.03)
  }

  setBgmVolume(v) {
    this.bgmVol = Math.max(0, Math.min(1, v))
    this.musicOn = this.bgmVol > 0.005
    if (this.musicBus) this.musicBus.gain.setTargetAtTime(this.bgmVol, this.ctx.currentTime, 0.03)
  }

  toggleMute() {
    this.setMuted(!this.muted)
    return this.muted
  }

  // Rate-limit helper so spammy sounds don't stack up
  _ok(key, gap) {
    if (!this.ctx) return false
    const now = this.ctx.currentTime
    if (this._lastPlay[key] && now - this._lastPlay[key] < gap) return false
    this._lastPlay[key] = now
    return true
  }

  _out(node, send = 0.2, bus) {
    node.connect(bus || this.sfx)
    if (send > 0) {
      const g = this.ctx.createGain()
      g.gain.value = send
      node.connect(g)
      g.connect(this.revSend)
    }
  }

  tone({ type = 'sine', f0 = 440, f1 = null, dur = 0.2, vol = 0.3, delay = 0, attack = 0.002, send = 0.2, bus, curve = 'exp', detune = 0 }) {
    const ctx = this.ctx
    if (!ctx) return
    const t = ctx.currentTime + delay
    const o = ctx.createOscillator()
    const g = ctx.createGain()
    o.type = type
    o.detune.value = detune
    o.frequency.setValueAtTime(f0, t)
    if (f1 != null) {
      if (curve === 'exp') o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + dur)
      else o.frequency.linearRampToValueAtTime(f1, t + dur)
    }
    g.gain.setValueAtTime(0.0001, t)
    g.gain.linearRampToValueAtTime(vol, t + attack)
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    o.connect(g)
    this._out(g, send, bus)
    o.start(t)
    o.stop(t + dur + 0.05)
  }

  noise({ type = 'lowpass', f0 = 2000, f1 = null, q = 0.7, dur = 0.2, vol = 0.3, delay = 0, attack = 0.001, send = 0.2, bus }) {
    const ctx = this.ctx
    if (!ctx) return
    const t = ctx.currentTime + delay
    const s = ctx.createBufferSource()
    s.buffer = this.noiseBuf
    s.loop = true
    const f = ctx.createBiquadFilter()
    f.type = type
    f.Q.value = q
    f.frequency.setValueAtTime(f0, t)
    if (f1 != null) f.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur)
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, t)
    g.gain.linearRampToValueAtTime(vol, t + attack)
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    s.connect(f)
    f.connect(g)
    this._out(g, send, bus)
    s.start(t, Math.random())
    s.stop(t + dur + 0.05)
  }

  // ---------------------------------------------------------------- weapons
  revolver() {
    this.noise({ type: 'highpass', f0: 1800, f1: 900, dur: 0.14, vol: 0.55, send: 0.35 })
    this.noise({ type: 'lowpass', f0: 3200, f1: 300, dur: 0.22, vol: 0.4, send: 0.3 })
    this.tone({ type: 'sine', f0: 220, f1: 55, dur: 0.14, vol: 0.55, send: 0.1 })
    this.tone({ type: 'square', f0: 2400, f1: 600, dur: 0.03, vol: 0.12, send: 0 })
  }

  repeater() {
    if (!this._ok('rep', 0.03)) return
    this.noise({ type: 'bandpass', f0: 3200, f1: 1100, q: 0.9, dur: 0.1, vol: 0.45, send: 0.2 })
    this.noise({ type: 'lowpass', f0: 2200, f1: 250, dur: 0.14, vol: 0.28, send: 0.2 })
    this.tone({ type: 'triangle', f0: 260, f1: 70, dur: 0.09, vol: 0.4, send: 0.05 })
  }

  shotgun() {
    this.noise({ type: 'lowpass', f0: 3800, f1: 120, dur: 0.6, vol: 0.9, send: 0.5 })
    this.noise({ type: 'highpass', f0: 1200, f1: 600, dur: 0.12, vol: 0.5, send: 0.3 })
    this.tone({ type: 'sine', f0: 140, f1: 32, dur: 0.38, vol: 0.9, send: 0.2 })
    this.tone({ type: 'sawtooth', f0: 90, f1: 30, dur: 0.25, vol: 0.2, send: 0.1 })
    // pump action chunk-chunk
    this.noise({ type: 'bandpass', f0: 1800, q: 6, dur: 0.05, vol: 0.2, delay: 0.32, send: 0.05 })
    this.noise({ type: 'bandpass', f0: 1300, q: 6, dur: 0.06, vol: 0.2, delay: 0.42, send: 0.05 })
  }

  cannon() {
    this.noise({ type: 'lowpass', f0: 600, f1: 2400, dur: 0.12, vol: 0.5, send: 0.2 })
    this.noise({ type: 'lowpass', f0: 2600, f1: 140, dur: 0.55, vol: 0.7, delay: 0.05, send: 0.45 })
    this.tone({ type: 'sawtooth', f0: 160, f1: 38, dur: 0.45, vol: 0.5, send: 0.2 })
    this.tone({ type: 'sine', f0: 90, f1: 28, dur: 0.5, vol: 0.7, send: 0.1 })
    this.noise({ type: 'highpass', f0: 5000, dur: 0.5, vol: 0.12, delay: 0.1, send: 0.1 }) // steam hiss
  }

  enemyShot() {
    if (!this._ok('eshot', 0.05)) return
    this.noise({ type: 'bandpass', f0: 1500, f1: 600, q: 0.7, dur: 0.15, vol: 0.28, send: 0.4 })
    this.tone({ type: 'triangle', f0: 180, f1: 60, dur: 0.12, vol: 0.28, send: 0.2 })
  }

  explosion(size = 1) {
    const s = Math.min(1.6, size)
    this.noise({ type: 'lowpass', f0: 4200, f1: 70, dur: 0.9 + s * 0.6, vol: 1.0, send: 0.6 })
    this.noise({ type: 'lowpass', f0: 900, f1: 50, dur: 1.2 + s * 0.4, vol: 0.9, delay: 0.02, send: 0.5 })
    this.tone({ type: 'sine', f0: 100, f1: 22, dur: 0.9 + s * 0.4, vol: 1.0, send: 0.2 })
    this.tone({ type: 'sawtooth', f0: 70, f1: 25, dur: 0.6, vol: 0.25, send: 0.2 })
    // debris crackle tail
    for (let i = 0; i < 6; i++) {
      this.noise({ type: 'highpass', f0: 2500 + Math.random() * 3000, dur: 0.05, vol: 0.18, delay: 0.15 + Math.random() * 0.7, send: 0.3 })
    }
  }

  fuse(dur = 2) {
    const ctx = this.ctx
    if (!ctx) return
    const t = ctx.currentTime
    const s = ctx.createBufferSource()
    s.buffer = this.noiseBuf
    s.loop = true
    const f = ctx.createBiquadFilter()
    f.type = 'bandpass'
    f.frequency.value = 6500
    f.Q.value = 0.8
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, t)
    for (let k = 0; k < dur * 28; k++) {
      g.gain.linearRampToValueAtTime(0.05 + Math.random() * 0.1, t + k / 28 + 0.01)
    }
    g.gain.linearRampToValueAtTime(0.0001, t + dur)
    s.connect(f)
    f.connect(g)
    g.connect(this.sfx)
    s.start(t, Math.random())
    s.stop(t + dur + 0.05)
  }

  kick() {
    this.tone({ type: 'sine', f0: 170, f1: 45, dur: 0.2, vol: 0.9, send: 0.15 })
    this.noise({ type: 'lowpass', f0: 1600, f1: 200, dur: 0.16, vol: 0.5, send: 0.2 })
    this.tone({ type: 'triangle', f0: 3000, f1: 2000, dur: 0.18, vol: 0.08, delay: 0.01, send: 0.4 }) // spur jingle
    this.tone({ type: 'triangle', f0: 3600, f1: 2600, dur: 0.15, vol: 0.06, delay: 0.04, send: 0.4 })
  }

  whiff() {
    this.noise({ type: 'bandpass', f0: 600, f1: 1800, q: 1.5, dur: 0.14, vol: 0.22, send: 0.05 })
  }

  ricochet() {
    if (!this._ok('ric', 0.05)) return
    const d = Math.random() * 600
    this.tone({ type: 'sine', f0: 2600 + d, f1: 800 + d * 0.3, dur: 0.32, vol: 0.2, send: 0.5 })
    this.tone({ type: 'triangle', f0: 5200 + d, f1: 1500, dur: 0.1, vol: 0.1, send: 0.3 })
    this.noise({ type: 'highpass', f0: 6000, dur: 0.03, vol: 0.2, send: 0.1 })
  }

  clang() {
    if (!this._ok('clang', 0.04)) return
    const b = 300 + Math.random() * 200
    ;[1, 2.76, 5.4, 8.9].forEach((m, i) => {
      this.tone({ type: 'sine', f0: b * m, dur: 0.5 / (i + 1) + 0.1, vol: 0.14 / (i + 1), send: 0.4 })
    })
  }

  pickup() {
    this.tone({ type: 'triangle', f0: 880, dur: 0.12, vol: 0.28, send: 0.4 })
    this.tone({ type: 'triangle', f0: 1318, dur: 0.22, vol: 0.28, delay: 0.07, send: 0.5 })
    this.tone({ type: 'sine', f0: 2637, dur: 0.3, vol: 0.08, delay: 0.07, send: 0.5 })
  }

  tonic() {
    ;[523, 659, 784, 1047].forEach((f, i) => {
      this.tone({ type: 'triangle', f0: f, dur: 0.25, vol: 0.26, delay: i * 0.07, send: 0.5 })
    })
    this.noise({ type: 'bandpass', f0: 900, f1: 2400, q: 3, dur: 0.25, vol: 0.12, send: 0.1 }) // gulp/cork pop
  }

  jump() {
    this.noise({ type: 'bandpass', f0: 500, f1: 1100, q: 1, dur: 0.1, vol: 0.1, send: 0.05 })
    this.tone({ type: 'sine', f0: 200, f1: 380, dur: 0.1, vol: 0.12, send: 0.05 })
  }

  doubleJump() {
    this.noise({ type: 'bandpass', f0: 800, f1: 2400, q: 1, dur: 0.14, vol: 0.14, send: 0.1 })
    this.tone({ type: 'triangle', f0: 340, f1: 640, dur: 0.12, vol: 0.14, send: 0.1 })
    this.noise({ type: 'highpass', f0: 5000, dur: 0.12, vol: 0.07, send: 0.1 }) // steam puff
  }

  land() {
    if (!this._ok('land', 0.08)) return
    this.tone({ type: 'sine', f0: 110, f1: 50, dur: 0.1, vol: 0.2, send: 0.05 })
    this.noise({ type: 'lowpass', f0: 900, dur: 0.08, vol: 0.12, send: 0.05 })
  }

  roll() {
    this.noise({ type: 'bandpass', f0: 400, f1: 1500, q: 0.8, dur: 0.3, vol: 0.28, send: 0.1 })
    this.noise({ type: 'lowpass', f0: 800, dur: 0.3, vol: 0.14, send: 0.05 })
  }

  hurt() {
    this.tone({ type: 'sawtooth', f0: 260, f1: 90, dur: 0.3, vol: 0.3, send: 0.2 })
    this.noise({ type: 'lowpass', f0: 1200, f1: 200, dur: 0.2, vol: 0.4, send: 0.1 })
  }

  smash() {
    this.noise({ type: 'bandpass', f0: 1800, f1: 400, q: 1.2, dur: 0.22, vol: 0.55, send: 0.2 })
    for (let i = 0; i < 4; i++) {
      this.tone({ type: 'square', f0: 300 + Math.random() * 500, f1: 120, dur: 0.05, vol: 0.12, delay: i * 0.03, send: 0.1 })
    }
  }

  empty() {
    if (!this._ok('empty', 0.2)) return
    this.tone({ type: 'square', f0: 1400, f1: 700, dur: 0.03, vol: 0.12, send: 0.05 })
  }

  switchWeapon() {
    this.tone({ type: 'square', f0: 1000, f1: 500, dur: 0.025, vol: 0.12, send: 0.05 })
    this.tone({ type: 'square', f0: 1400, f1: 700, dur: 0.03, vol: 0.12, delay: 0.06, send: 0.05 })
  }

  throwSfx() {
    this.noise({ type: 'bandpass', f0: 500, f1: 1400, q: 1.2, dur: 0.18, vol: 0.2, send: 0.05 })
  }

  whistle() {
    const ctx = this.ctx
    if (!ctx) return
    const t = ctx.currentTime
    const mk = (f, v) => {
      const o = ctx.createOscillator()
      o.type = 'sawtooth'
      const lfo = ctx.createOscillator()
      lfo.frequency.value = 6
      const lg = ctx.createGain()
      lg.gain.value = 8
      lfo.connect(lg)
      lg.connect(o.frequency)
      o.frequency.setValueAtTime(f * 0.8, t)
      o.frequency.linearRampToValueAtTime(f, t + 0.25)
      o.frequency.linearRampToValueAtTime(f * 0.78, t + 1.6)
      const lp = ctx.createBiquadFilter()
      lp.type = 'lowpass'
      lp.frequency.value = 1400
      const g = ctx.createGain()
      g.gain.setValueAtTime(0.0001, t)
      g.gain.linearRampToValueAtTime(v, t + 0.15)
      g.gain.setValueAtTime(v, t + 1.1)
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.7)
      o.connect(lp)
      lp.connect(g)
      this._out(g, 0.5)
      o.start(t)
      lfo.start(t)
      o.stop(t + 1.8)
      lfo.stop(t + 1.8)
    }
    mk(330, 0.16)
    mk(415, 0.12)
    mk(494, 0.1)
    this.noise({ type: 'highpass', f0: 4000, dur: 1.4, vol: 0.08, send: 0.2 })
  }

  bell() {
    ;[0, 0.14].forEach((d, i) => {
      const f = i ? 784 : 587
      this.tone({ type: 'sine', f0: f, dur: 0.9, vol: 0.28, delay: d, send: 0.6 })
      this.tone({ type: 'sine', f0: f * 2.76, dur: 0.5, vol: 0.1, delay: d, send: 0.6 })
      this.tone({ type: 'triangle', f0: f / 2, dur: 0.7, vol: 0.2, delay: d, send: 0.4 })
    })
  }

  steam(vol = 0.2) {
    if (!this._ok('steam', 0.15)) return
    this.noise({ type: 'highpass', f0: 3500, f1: 2000, dur: 0.5, vol, send: 0.2 })
  }

  stomp() {
    this.tone({ type: 'sine', f0: 90, f1: 28, dur: 0.4, vol: 0.9, send: 0.3 })
    this.noise({ type: 'lowpass', f0: 800, f1: 80, dur: 0.35, vol: 0.5, send: 0.3 })
  }

  gameOver() {
    ;[392, 330, 262, 196].forEach((f, i) => {
      this.tone({ type: 'triangle', f0: f, dur: 0.5, vol: 0.25, delay: i * 0.22, send: 0.5 })
    })
  }

  hit(heavy = false) {
    if (!this._ok('hit', 0.04)) return
    this.tone({ type: 'sine', f0: heavy ? 180 : 320, f1: 90, dur: 0.07, vol: 0.18, send: 0.05 })
  }

  // ---------------------------------------------------------------- ambience
  _startWind() {
    const ctx = this.ctx
    const s = ctx.createBufferSource()
    s.buffer = this.noiseBuf
    s.loop = true
    const f = ctx.createBiquadFilter()
    f.type = 'bandpass'
    f.frequency.value = 500
    f.Q.value = 0.6
    const lfo = ctx.createOscillator()
    lfo.frequency.value = 0.12
    const lg = ctx.createGain()
    lg.gain.value = 250
    lfo.connect(lg)
    lg.connect(f.frequency)
    const g = ctx.createGain()
    g.gain.value = 0.05
    s.connect(f)
    f.connect(g)
    g.connect(this.master)
    s.start()
    lfo.start()
  }

  // Spaghetti-western flavoured procedural score
  _startMusic() {
    const ctx = this.ctx
    this._step = 0
    this._nextTime = ctx.currentTime + 0.2
    this._timer = setInterval(() => this._schedule(), 90)
  }

  _schedule() {
    const ctx = this.ctx
    if (!ctx) return
    const bpm = 108 + this.intensity * 14
    const sixteenth = 60 / bpm / 4
    while (this._nextTime < ctx.currentTime + 0.35) {
      this._playStep(this._step, this._nextTime)
      this._nextTime += sixteenth
      this._step = (this._step + 1) % 64
    }
  }

  _pluck(freq, t, dur, vol, type = 'triangle', lp = 1800) {
    if (!this.musicOn) return
    const ctx = this.ctx
    const o = ctx.createOscillator()
    o.type = type
    o.frequency.setValueAtTime(freq, t)
    const f = ctx.createBiquadFilter()
    f.type = 'lowpass'
    f.frequency.setValueAtTime(lp, t)
    f.frequency.exponentialRampToValueAtTime(300, t + dur)
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, t)
    g.gain.linearRampToValueAtTime(vol, t + 0.004)
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    o.connect(f)
    f.connect(g)
    g.connect(this.musicBus)
    const send = ctx.createGain()
    send.gain.value = 0.35
    g.connect(send)
    send.connect(this.revSend)
    o.start(t)
    o.stop(t + dur + 0.05)
  }

  _perc(t, kind, vol) {
    if (!this.musicOn) return
    const ctx = this.ctx
    if (kind === 'kick') {
      const o = ctx.createOscillator()
      const g = ctx.createGain()
      o.frequency.setValueAtTime(130, t)
      o.frequency.exponentialRampToValueAtTime(40, t + 0.15)
      g.gain.setValueAtTime(vol, t)
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2)
      o.connect(g)
      g.connect(this.musicBus)
      o.start(t)
      o.stop(t + 0.25)
    } else {
      const s = ctx.createBufferSource()
      s.buffer = this.noiseBuf
      const f = ctx.createBiquadFilter()
      f.type = kind === 'hat' ? 'highpass' : 'bandpass'
      f.frequency.value = kind === 'hat' ? 7000 : 1800
      const g = ctx.createGain()
      g.gain.setValueAtTime(vol, t)
      g.gain.exponentialRampToValueAtTime(0.0001, t + (kind === 'hat' ? 0.04 : 0.14))
      s.connect(f)
      f.connect(g)
      g.connect(this.musicBus)
      s.start(t, Math.random())
      s.stop(t + 0.2)
    }
  }

  _playStep(step, t) {
    const bar = Math.floor(step / 16)
    const s = step % 16
    const roots = [45, 45, 41, 40] // A2 A2 F2 E2 (midi)
    const root = roots[bar]
    // galloping bass
    const gallop = [0, 2, 3, 4, 6, 7, 8, 10, 11, 12, 14, 15]
    if (gallop.includes(s)) {
      const accent = s % 4 === 0
      this._pluck(mtof(root + (s === 7 || s === 15 ? 12 : 0)), t, 0.22, accent ? 0.22 : 0.13, 'triangle', 900)
    }
    // drums
    if (s === 0 || s === 8) this._perc(t, 'kick', 0.35)
    if (s === 4 || s === 12) this._perc(t, 'snare', 0.1)
    if (this.intensity > 0.5 && s % 2 === 0) this._perc(t, 'hat', 0.04)
    // twangy melody (A harmonic minor) – [step in 64, midi, length in steps]
    const mel = {
      0: [69, 6], 6: [72, 2], 8: [71, 4], 12: [69, 4],
      16: [64, 6], 22: [67, 2], 24: [69, 8],
      32: [65, 6], 38: [69, 2], 40: [68, 4], 44: [65, 4],
      48: [64, 4], 52: [68, 4], 56: [69, 4], 60: [64, 4],
    }
    const m = mel[step]
    if (m) {
      const f = mtof(m[0])
      const dur = Math.min(1.1, m[1] * 0.14)
      this._pluck(f, t, dur, 0.1, 'sawtooth', 2600)
      this._pluck(f * 1.003, t, dur, 0.05, 'square', 1800)
    }
  }
}
