import { GROUND_Y, VIEW_H } from './constants.js'
import { circle, drawGlow, fillRR, line, mulberry32, poly } from './gfx.js'

const rng = mulberry32(1890)
const MESAS = Array.from({ length: 16 }, (_, i) => ({
  x: i * 260 - 100,
  w: 150 + rng() * 190,
  h: 95 + rng() * 155,
  flat: 0.35 + rng() * 0.35,
}))

const STARS = Array.from({ length: 75 }, () => ({
  x: rng() * 2400,
  y: rng() * (GROUND_Y - 140),
  r: 0.8 + rng() * 1.8,
  twinkle: rng() * Math.PI * 2,
}))

const WEATHER_PARTICLES = Array.from({ length: 55 }, () => ({
  x: rng() * 2000,
  y: rng() * GROUND_Y,
  speed: 0.6 + rng() * 0.9,
  size: 1.5 + rng() * 2,
}))

const FAR_BUILDINGS = Array.from({ length: 12 }, (_, i) => ({
  x: i * 360 + 60 + rng() * 120,
  w: 44 + rng() * 36,
  h: 75 + rng() * 85,
  hasWindmill: rng() > 0.45,
  phase: rng() * Math.PI * 2,
}))

const VULTURES = Array.from({ length: 5 }, (_, i) => ({
  baseX: 220 + i * 240,
  baseY: 110 + (i % 3) * 38,
  speed: 18 + (i % 2) * 8,
  phase: i * 1.4,
}))

const CACTI = Array.from({ length: 28 }, (_, i) => ({
  x: i * 210 + 40 + rng() * 120,
  h: 36 + rng() * 34,
  armL: 10 + rng() * 12,
  armR: 8 + rng() * 14,
}))

// Precomputed gradient cache per stage theme
const gradientCache = new Map()

// Background lightning strike & sky-flash state
const lightning = {
  lastTime: 0,
  nextAt: 2.5,
  startAt: -10,
  duration: 0.28,
  doubleBurst: false,
  intensity: 0.35,
  bolt: null,
}

export function resetLightning() {
  lightning.lastTime = 0
  lightning.nextAt = 2.2 + Math.random() * 2.5
  lightning.startAt = -10
  lightning.bolt = null
}

function buildLightningBolt(viewW) {
  const startX = viewW * (0.14 + Math.random() * 0.72)
  const endY = GROUND_Y - 115 - Math.random() * 60
  const steps = 10
  const main = [[startX, 0]]
  const branches = []

  let cx = startX
  for (let i = 1; i <= steps; i++) {
    const cy = (endY * i) / steps
    cx += (Math.random() - 0.5) * 56
    main.push([cx, cy])
    if (i >= 2 && i <= 7 && Math.random() < 0.42 && branches.length < 2) {
      const dir = Math.random() < 0.5 ? -1 : 1
      const b = [[cx, cy]]
      let bx = cx
      let by = cy
      for (let k = 0; k < 3; k++) {
        bx += dir * (14 + Math.random() * 24)
        by += 22 + Math.random() * 24
        b.push([bx, by])
      }
      branches.push(b)
    }
  }
  return { main, branches }
}

function drawLightningBackdrop(g, time, meta, viewW) {
  if (time < lightning.lastTime) {
    resetLightning()
  }
  lightning.lastTime = time

  const theme = meta.theme
  const isStorm = theme === 'storm'
  const isDark = isStorm || theme === 'midnight' || theme === 'mining' || theme === 'caldera' || theme === 'fortress'

  if (time >= lightning.nextAt) {
    lightning.startAt = time
    lightning.duration = isStorm ? 0.26 + Math.random() * 0.1 : 0.2 + Math.random() * 0.12
    lightning.doubleBurst = isStorm ? Math.random() < 0.45 : Math.random() < 0.25
    lightning.intensity = isStorm ? 0.38 : isDark ? 0.28 : 0.14
    lightning.bolt = buildLightningBolt(viewW)
    const gap = isStorm ? 3.0 + Math.random() * 3.5 : isDark ? 5.2 + Math.random() * 5.0 : 8.5 + Math.random() * 6.5
    lightning.nextAt = time + gap
  }

  const elapsed = time - lightning.startAt
  if (elapsed < 0 || elapsed > lightning.duration || !lightning.bolt) return

  // Smooth fade with optional crisp double-flicker burst
  const t = elapsed / lightning.duration
  let pulse = Math.pow(1 - t, 1.8)
  if (lightning.doubleBurst) {
    const first = Math.max(0, 1 - Math.abs(t - 0.12) * 5.5)
    const second = Math.max(0, 1 - Math.abs(t - 0.52) * 4.5) * 0.85
    pulse = Math.max(first, second)
  }

  const flashAlpha = lightning.intensity * pulse
  const isWarm = theme === 'caldera' || theme === 'fortress' || theme === 'sunset'
  const flashCol = isWarm
    ? `rgba(255, 224, 168, ${flashAlpha})`
    : `rgba(215, 236, 255, ${flashAlpha})`

  // Soft ambient sky illumination behind mesas & entities
  g.fillStyle = flashCol
  g.fillRect(0, 0, viewW, GROUND_Y)

  // Jagged forked lightning bolt in the sky
  const boltAlpha = Math.min(1, pulse * (isDark ? 1.15 : 0.72))
  const glowStroke = isWarm ? `rgba(255, 195, 110, ${boltAlpha * 0.5})` : `rgba(140, 205, 255, ${boltAlpha * 0.55})`
  const coreStroke = `rgba(255, 252, 240, ${boltAlpha})`

  const strokePath = (pts, color, width) => {
    g.beginPath()
    g.moveTo(pts[0][0], pts[0][1])
    for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1])
    g.strokeStyle = color
    g.lineWidth = width
    g.lineJoin = 'round'
    g.lineCap = 'round'
    g.stroke()
  }

  g.save()
  strokePath(lightning.bolt.main, glowStroke, 8)
  strokePath(lightning.bolt.main, coreStroke, 2.6)
  for (const br of lightning.bolt.branches) {
    strokePath(br, glowStroke, 4.5)
    strokePath(br, coreStroke, 1.4)
  }
  g.restore()
}

function getCachedGradients(g, meta, viewW) {
  const key = `${meta.theme}-${viewW}`
  if (gradientCache.has(key)) return gradientCache.get(key)
  const pal = meta.palette

  const sky = g.createLinearGradient(0, 0, 0, GROUND_Y)
  sky.addColorStop(0, pal.sky[0])
  sky.addColorStop(0.32, pal.sky[1])
  sky.addColorStop(0.68, pal.sky[2])
  sky.addColorStop(1, pal.sky[3])

  const haze = g.createLinearGradient(0, GROUND_Y - 120, 0, GROUND_Y)
  haze.addColorStop(0, 'rgba(0,0,0,0)')
  haze.addColorStop(1, pal.haze)

  const ground = g.createLinearGradient(0, GROUND_Y, 0, VIEW_H)
  ground.addColorStop(0, pal.ground[0])
  ground.addColorStop(0.22, pal.ground[1])
  ground.addColorStop(1, pal.ground[2])

  const cached = { sky, haze, ground }
  gradientCache.set(key, cached)
  return cached
}

export function drawBackground(g, camX, time, level, viewW, exitUnlocked) {
  const meta = level.meta
  const pal = meta.palette
  const themeKey = meta.theme
  const worldW = meta.width
  const grads = getCachedGradients(g, meta, viewW)

  // 1. Precomputed Sky Gradient
  g.fillStyle = grads.sky
  g.fillRect(0, 0, viewW, VIEW_H)

  // Stars on Night / Blood Moon stages
  if (meta.stars) {
    for (const s of STARS) {
      const sx = (s.x - camX * 0.04 + 2400) % Math.max(viewW, 1400)
      const alpha = 0.45 + 0.55 * Math.sin(time * 2.4 + s.twinkle)
      g.fillStyle = `rgba(235, 245, 255, ${alpha})`
      circle(g, sx, s.y, s.r, g.fillStyle)
    }
  }

  // Sun, Moon, or Blood Moon
  const sunX = viewW * 0.72 - camX * 0.03
  const sunY = pal.sunY
  const glowColor =
    themeKey === 'fortress'
      ? 'rgba(230, 45, 35, 0.45)'
      : themeKey === 'midnight'
      ? 'rgba(210, 230, 255, 0.35)'
      : 'rgba(255, 190, 95, 0.42)'
  drawGlow(g, glowColor, sunX, sunY, 220, 0.7)
  circle(g, sunX, sunY, 64, pal.sunColor)
  circle(g, sunX, sunY, 52, pal.sunCore)

  // Background lightning strike & sky-flash illumination (behind mesas & gameplay entities)
  drawLightningBackdrop(g, time, meta, viewW)

  // Circling Vultures on non-storm, non-night stages
  if (!meta.stars && !meta.rain) {
    for (const v of VULTURES) {
      const vx = ((v.baseX + time * v.speed) % (viewW + 160)) - 80
      const vy = v.baseY + Math.sin(time * 1.4 + v.phase) * 14
      drawVulture(g, vx, vy, time + v.phase)
    }
  }

  // 2. Far Mesas / Ridges
  const mesaShift = -((camX * 0.14) % 4160)
  for (const offset of [mesaShift, mesaShift + 4160]) {
    for (const m of MESAS) {
      const mx = m.x + offset
      if (mx + m.w < -100 || mx > viewW + 100) continue
      const topW = m.w * m.flat
      const leftIn = (m.w - topW) * 0.5
      poly(
        g,
        [
          [mx, GROUND_Y],
          [mx + leftIn, GROUND_Y - m.h],
          [mx + leftIn + topW, GROUND_Y - m.h],
          [mx + m.w, GROUND_Y],
        ],
        pal.mesa
      )
    }
  }

  // 3. Mid-distance silhouettes & wooden windmills
  const midShift = -((camX * 0.28) % 4320)
  for (const offset of [midShift, midShift + 4320]) {
    for (const t of FAR_BUILDINGS) {
      const tx = t.x + offset
      if (tx + 120 < 0 || tx - 120 > viewW) continue
      const topY = GROUND_Y - 50 - t.h
      fillRR(g, tx, topY, t.w, t.h + 50, 2, pal.far)
      if (t.hasWindmill) {
        drawWindmillVane(g, tx + t.w * 0.5, topY - 12, 22, time * 0.8 + t.phase, pal.far)
      }
    }
  }

  // Dawn Mist band (Stage 04)
  if (meta.mist) {
    g.fillStyle = 'rgba(220, 232, 224, 0.22)'
    g.fillRect(0, GROUND_Y - 180, viewW, 180)
  }

  // Precomputed Horizon Haze
  g.fillStyle = grads.haze
  g.fillRect(0, GROUND_Y - 120, viewW, 120)

  // 4. World-space structures, platforms & covers
  g.save()
  g.translate(-camX, 0)

  if (themeKey !== 'caldera' && themeKey !== 'fortress') {
    drawTelegraphLine(g, camX, viewW, worldW)
  }

  if (themeKey === 'scorched' || themeKey === 'sunset' || themeKey === 'gorge') {
    for (const c of CACTI) {
      if (c.x < camX - 80 || c.x > camX + viewW + 80) continue
      drawCactus(g, c.x, GROUND_Y, c.h, c.armL, c.armR)
    }
  }

  // Old Rail Tracks in Abandoned Mining Town (Stage 07)
  if (themeKey === 'mining') {
    g.fillStyle = '#4a3222'
    for (let tx = Math.max(0, Math.floor(camX / 44) * 44); tx < camX + viewW + 44; tx += 44) {
      g.fillRect(tx, GROUND_Y - 4, 18, 4)
    }
    g.fillStyle = '#7c848c'
    g.fillRect(Math.max(0, camX - 20), GROUND_Y - 6, viewW + 40, 3)
  }

  for (const s of level.structures) {
    if (s.x + (s.w || 160) < camX - 200 || s.x > camX + viewW + 200) continue
    if (s.kind === 'saloon') drawSaloon(g, s)
    else if (s.kind === 'tower') drawWaterTower(g, s, time)
    else if (s.kind === 'mineshaft') drawMineShaft(g, s, time)
    else if (s.kind === 'fortwall') drawFortWall(g, s)
    else if (s.kind === 'lantern') drawCampLantern(g, s.x, time)
    else if (s.kind === 'pine') drawPineTree(g, s.x, s.h)
    else if (s.kind === 'pillar') drawRockPillar(g, s.x)
    else if (s.kind === 'shelter') drawStormShelter(g, s.x)
    else if (s.kind === 'obsidian') drawObsidianSpire(g, s.x, time)
  }

  for (const p of level.platforms) {
    if (p.x + p.w < camX - 40 || p.x > camX + viewW + 40) continue
    drawPlatform(g, p)
  }

  for (const c of level.covers) {
    if (c.x + c.w < camX - 40 || c.x > camX + viewW + 40) continue
    drawCover(g, c)
  }

  if (!meta.hasBoss) {
    drawExitGate(g, meta.exitX, time, exitUnlocked)
  }

  // Precomputed Ground Gradient
  g.fillStyle = grads.ground
  g.fillRect(Math.max(0, camX - 20), GROUND_Y, viewW + 40, VIEW_H - GROUND_Y)
  g.fillStyle = pal.crust
  g.fillRect(Math.max(0, camX - 20), GROUND_Y, viewW + 40, 5)

  for (const bx of [24, worldW - 24]) {
    if (bx < camX - 60 || bx > camX + viewW + 60) continue
    fillRR(g, bx - 8, GROUND_Y - 120, 16, 120, 3, '#4a2b18', '#24130a', 2)
    circle(g, bx, GROUND_Y - 126, 10, '#d99b38', '#4a2b18', 2)
  }

  g.restore()

  // Lightweight Screen-Space Weather Ambiance (Rain, Snow, Embers)
  if (meta.rain) {
    g.strokeStyle = 'rgba(185, 210, 235, 0.35)'
    g.lineWidth = 1.2
    g.beginPath()
    for (const w of WEATHER_PARTICLES) {
      const rx = (w.x - time * 180 + 2000) % viewW
      const ry = (w.y + time * 520 * w.speed) % GROUND_Y
      g.moveTo(rx, ry)
      g.lineTo(rx - 5, ry + 14)
    }
    g.stroke()
  } else if (meta.snow) {
    g.fillStyle = 'rgba(255, 255, 255, 0.72)'
    for (const w of WEATHER_PARTICLES) {
      const sx = (w.x + Math.sin(time + w.y) * 18 + 2000) % viewW
      const sy = (w.y + time * 75 * w.speed) % GROUND_Y
      circle(g, sx, sy, w.size, 'rgba(255,255,255,0.7)')
    }
  } else if (meta.embers) {
    for (const w of WEATHER_PARTICLES) {
      const ex = (w.x + Math.sin(time * 2 + w.y) * 22 + 2000) % viewW
      const ey = GROUND_Y - ((w.y + time * 95 * w.speed) % GROUND_Y)
      circle(g, ex, ey, w.size * 0.9, 'rgba(255, 130, 40, 0.75)')
    }
  }
}

function drawVulture(g, x, y, phase) {
  const flap = Math.sin(phase * 3.5) * 6
  g.strokeStyle = '#1f1012'
  g.lineWidth = 2.2
  g.beginPath()
  g.moveTo(x - 13, y + flap)
  g.quadraticCurveTo(x - 6, y - 5, x, y)
  g.quadraticCurveTo(x + 6, y - 5, x + 13, y + flap)
  g.stroke()
}

function drawWindmillVane(g, x, y, r, rot, color) {
  g.save()
  g.translate(x, y)
  g.rotate(rot)
  for (let i = 0; i < 6; i++) {
    g.rotate(Math.PI / 3)
    line(g, 0, 0, r, 0, color, 2.5)
    fillRR(g, r * 0.45, -3, r * 0.5, 6, 1, color)
  }
  g.restore()
}

function drawTelegraphLine(g, camX, viewW, worldW) {
  const step = 420
  const start = Math.max(80, Math.floor((camX - 100) / step) * step)
  const end = Math.min(worldW - 80, camX + viewW + step)
  for (let px = start; px <= end; px += step) {
    fillRR(g, px - 4, GROUND_Y - 185, 8, 185, 1, '#3b2112')
    fillRR(g, px - 18, GROUND_Y - 172, 36, 5, 1, '#4a2a16')
    if (px + step <= worldW - 80) {
      g.strokeStyle = 'rgba(30, 15, 10, 0.4)'
      g.lineWidth = 1.2
      g.beginPath()
      g.moveTo(px - 14, GROUND_Y - 170)
      g.quadraticCurveTo(px + step * 0.5, GROUND_Y - 145, px + step - 14, GROUND_Y - 170)
      g.stroke()
    }
  }
}

function drawCampLantern(g, x, time) {
  fillRR(g, x - 3, GROUND_Y - 96, 6, 96, 1, '#3b2416')
  fillRR(g, x - 2, GROUND_Y - 96, 22, 5, 1, '#3b2416')
  const lx = x + 16
  const ly = GROUND_Y - 78
  const flicker = 0.8 + Math.sin(time * 12 + x) * 0.18
  drawGlow(g, 'rgba(255, 195, 85, 0.65)', lx, ly, 65 * flicker, 0.8)
  fillRR(g, lx - 5, ly - 7, 10, 14, 2, '#ffd470', '#2b160a', 1.5)
}

function drawPineTree(g, x, h) {
  fillRR(g, x - 7, GROUND_Y - 48, 14, 48, 2, '#3d2414')
  for (let tier = 0; tier < 3; tier++) {
    const base = GROUND_Y - 36 - tier * (h * 0.24)
    const w = 54 - tier * 11
    poly(g, [[x - w, base], [x, base - h * 0.36], [x + w, base]], '#243b2a', '#132117', 2)
  }
}

function drawRockPillar(g, x) {
  poly(
    g,
    [[x - 36, GROUND_Y], [x - 26, GROUND_Y - 260], [x + 22, GROUND_Y - 275], [x + 38, GROUND_Y]],
    '#702418',
    '#36100a',
    2.5
  )
}

function drawStormShelter(g, x) {
  fillRR(g, x + 20, GROUND_Y - 125, 180, 125, 3, '#2d333b', '#14171a', 2.5)
  poly(g, [[x + 8, GROUND_Y - 125], [x + 110, GROUND_Y - 165], [x + 212, GROUND_Y - 125]], '#3f4752', '#14171a', 2.5)
}

function drawObsidianSpire(g, x, time) {
  poly(
    g,
    [[x - 30, GROUND_Y], [x - 8, GROUND_Y - 210], [x + 12, GROUND_Y - 230], [x + 32, GROUND_Y]],
    '#1b1518',
    '#090608',
    2.5
  )
  const pulse = 0.6 + Math.sin(time * 4 + x) * 0.25
  drawGlow(g, 'rgba(255, 85, 25, 0.5)', x, GROUND_Y - 14, 42, pulse)
}

function drawExitGate(g, x, time, unlocked) {
  fillRR(g, x - 44, GROUND_Y - 150, 16, 150, 3, '#4c3828', '#1d120a', 2.5)
  fillRR(g, x + 28, GROUND_Y - 150, 16, 150, 3, '#4c3828', '#1d120a', 2.5)
  fillRR(g, x - 54, GROUND_Y - 178, 108, 32, 4, '#2b190f', '#d9a441', 2.5)
  g.fillStyle = unlocked ? '#8ef5a0' : '#ff9f43'
  g.font = 'bold 14px "Rye", Georgia, serif'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.fillText(unlocked ? 'STAGE EXIT' : 'LOCKED', x, GROUND_Y - 162)

  if (unlocked) {
    const pulse = 0.65 + Math.sin(time * 6) * 0.25
    drawGlow(g, 'rgba(110, 255, 145, 0.55)', x, GROUND_Y - 75, 76, pulse)
    circle(g, x, GROUND_Y - 75, 26, 'rgba(110, 255, 145, 0.22)', '#8ef5a0', 2)
  }
}

function drawMineShaft(g, s, time) {
  const { x, w } = s
  fillRR(g, x, GROUND_Y - 140, w, 140, 4, '#291710', '#140b07', 3)
  fillRR(g, x + 16, GROUND_Y - 126, w - 32, 126, 2, '#170c08')
  fillRR(g, x + 10, GROUND_Y - 134, 16, 134, 2, '#693c1e', '#241208', 2)
  fillRR(g, x + w - 26, GROUND_Y - 134, 16, 134, 2, '#693c1e', '#241208', 2)
  fillRR(g, x + 6, GROUND_Y - 136, w - 12, 16, 2, '#7d4825', '#241208', 2)

  const flicker = 0.75 + Math.sin(time * 10 + x) * 0.2
  const lx = x + w * 0.5
  const ly = GROUND_Y - 104
  line(g, lx, GROUND_Y - 120, lx, ly - 8, '#3a2b22', 2)
  drawGlow(g, 'rgba(255, 180, 75, 0.65)', lx, ly, 58 * flicker, 0.75)
  fillRR(g, lx - 6, ly - 8, 12, 16, 3, '#ffd27a', '#3b2410', 1.5)

  fillRR(g, x + 58, GROUND_Y - 40, 62, 28, 3, '#5c3c28', '#1e1008', 2)
  circle(g, x + 72, GROUND_Y - 9, 9, '#3d3430', '#181412', 2)
  circle(g, x + 106, GROUND_Y - 9, 9, '#3d3430', '#181412', 2)
}

function drawFortWall(g, s) {
  const { x, w } = s
  for (let lx = x; lx < x + w; lx += 22) {
    poly(
      g,
      [[lx, GROUND_Y], [lx, 446], [lx + 10, 426], [lx + 20, 446], [lx + 20, GROUND_Y]],
      '#5c361d',
      '#241208',
      2
    )
  }
  fillRR(g, x - 4, 496, w + 8, 12, 2, '#3d2210', '#1c0e06', 2)
  fillRR(g, x - 4, 586, w + 8, 12, 2, '#3d2210', '#1c0e06', 2)
}

function drawCactus(g, x, y, h, armL, armR) {
  fillRR(g, x - 5, y - h, 10, h, 4, '#3c4b34')
  fillRR(g, x - 16, y - h * 0.65, 11, 6, 3, '#3c4b34')
  fillRR(g, x - 16, y - h * 0.65 - armL, 6, armL + 4, 3, '#3c4b34')
  fillRR(g, x + 5, y - h * 0.52, 11, 6, 3, '#3c4b34')
  fillRR(g, x + 10, y - h * 0.52 - armR, 6, armR + 4, 3, '#3c4b34')
}

function drawSaloon(g, s) {
  const { x, w, name, pal } = s
  const wallTop = 430
  const wallH = GROUND_Y - wallTop
  fillRR(g, x, wallTop, w, wallH, 2, pal.wall, '#2a160c', 3)
  fillRR(g, x + 28, 360, w - 56, 72, 3, pal.dark, '#241209', 3)
  const signW = Math.min(260, w - 80)
  const signX = x + w * 0.5 - signW * 0.5
  fillRR(g, signX, 374, signW, 38, 4, '#24140c', pal.trim, 2.5)
  g.fillStyle = '#fce09b'
  g.font = 'bold 17px "Rye", Georgia, serif'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.fillText(name, x + w * 0.5, 394)
}

function drawWaterTower(g, s, time) {
  const { x, w } = s
  const tankTop = 428
  const tankH = 105
  line(g, x + 16, tankTop + tankH, x + 4, GROUND_Y, '#4d2c18', 10, 'butt')
  line(g, x + w - 16, tankTop + tankH, x + w - 4, GROUND_Y, '#4d2c18', 10, 'butt')
  fillRR(g, x + 4, tankTop, w - 8, tankH, 6, '#7a4928', '#2a160c', 3)
  poly(g, [[x - 8, tankTop], [x + w * 0.5, 314], [x + w + 8, tankTop]], '#4d2a18', '#241209', 3)
  drawWindmillVane(g, x + w * 0.5, 385, 22, time * 1.1, '#c98e3e')
}

function drawPlatform(g, p) {
  let base = '#7a4726'
  let top = '#b2703d'
  if (p.kind === 'frost') {
    base = '#5c7c94'
    top = '#e8f6ff'
  } else if (p.kind === 'obsidian') {
    base = '#241d20'
    top = '#7d301c'
  } else if (p.kind === 'log') {
    base = '#4a301c'
    top = '#6e4e32'
  } else if (p.kind === 'scaffold' || p.kind === 'crown') {
    base = '#5c4128'
    top = '#b57b3c'
  }
  fillRR(g, p.x, p.y, p.w, 14, 3, base, '#241209', 2)
  fillRR(g, p.x + 1, p.y, p.w - 2, 5, 2, top)
}

function drawCover(g, c) {
  if (c.style === 'boulder' || c.style === 'frost') {
    const col = c.style === 'frost' ? '#9ec0d6' : '#8c5a3c'
    const top = c.style === 'frost' ? '#eef8ff' : '#b87d56'
    poly(
      g,
      [[c.x, GROUND_Y], [c.x + 10, GROUND_Y - c.h], [c.x + c.w - 14, GROUND_Y - c.h + 4], [c.x + c.w, GROUND_Y]],
      col,
      '#24140a',
      2.5
    )
    line(g, c.x + 14, GROUND_Y - c.h + 6, c.x + c.w - 18, GROUND_Y - c.h + 8, top, 4)
  } else if (c.style === 'obsidian') {
    poly(
      g,
      [[c.x, GROUND_Y], [c.x + 18, GROUND_Y - c.h - 6], [c.x + c.w - 16, GROUND_Y - c.h], [c.x + c.w, GROUND_Y]],
      '#1c1618',
      '#ff6a2b',
      2
    )
  } else if (c.style === 'iron') {
    fillRR(g, c.x, GROUND_Y - c.h, c.w, c.h, 3, '#495057', '#181a1c', 2.5)
    fillRR(g, c.x + 4, GROUND_Y - c.h + 4, c.w - 8, 8, 2, '#6c757d')
  } else {
    fillRR(g, c.x, GROUND_Y - c.h, c.w, c.h, 4, '#6d4123', '#29150b', 2.5)
    fillRR(g, c.x + 4, GROUND_Y - c.h + 4, c.w - 8, 10, 2, '#996038')
    line(g, c.x + 10, GROUND_Y - c.h + 18, c.x + c.w - 10, GROUND_Y - 8, '#3b2010', 4)
    line(g, c.x + c.w - 10, GROUND_Y - c.h + 18, c.x + 10, GROUND_Y - 8, '#3b2010', 4)
  }
}
