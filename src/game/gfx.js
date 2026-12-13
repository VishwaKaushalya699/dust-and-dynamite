// Small drawing / math helpers shared by the renderer
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v)
export const lerp = (a, b, t) => a + (b - a) * t
export const rand = (a, b) => a + Math.random() * (b - a)
export const randInt = (a, b) => Math.floor(rand(a, b + 1))
export const pick = (arr) => arr[Math.floor(Math.random() * arr.length)]

export function mulberry32(a) {
  return function () {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function rrect(g, x, y, w, h, r = 4) {
  r = Math.min(r, w / 2, h / 2)
  g.beginPath()
  g.moveTo(x + r, y)
  g.lineTo(x + w - r, y)
  g.quadraticCurveTo(x + w, y, x + w, y + r)
  g.lineTo(x + w, y + h - r)
  g.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
  g.lineTo(x + r, y + h)
  g.quadraticCurveTo(x, y + h, x, y + h - r)
  g.lineTo(x, y + r)
  g.quadraticCurveTo(x, y, x + r, y)
  g.closePath()
}

export function fillRR(g, x, y, w, h, r, fill, stroke, lw = 1) {
  rrect(g, x, y, w, h, r)
  if (fill) {
    g.fillStyle = fill
    g.fill()
  }
  if (stroke) {
    g.strokeStyle = stroke
    g.lineWidth = lw
    g.stroke()
  }
}

export function circle(g, x, y, r, fill, stroke, lw = 1) {
  g.beginPath()
  g.arc(x, y, r, 0, Math.PI * 2)
  if (fill) {
    g.fillStyle = fill
    g.fill()
  }
  if (stroke) {
    g.strokeStyle = stroke
    g.lineWidth = lw
    g.stroke()
  }
}

export function line(g, x1, y1, x2, y2, color, lw = 1, cap = 'round') {
  g.beginPath()
  g.moveTo(x1, y1)
  g.lineTo(x2, y2)
  g.strokeStyle = color
  g.lineWidth = lw
  g.lineCap = cap
  g.stroke()
}

export function poly(g, pts, fill, stroke, lw = 1) {
  g.beginPath()
  g.moveTo(pts[0][0], pts[0][1])
  for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1])
  g.closePath()
  if (fill) {
    g.fillStyle = fill
    g.fill()
  }
  if (stroke) {
    g.strokeStyle = stroke
    g.lineWidth = lw
    g.lineJoin = 'round'
    g.stroke()
  }
}

export function gear(g, x, y, r, teeth, rot, fill = '#b8863b', stroke = '#3a2410', hole = '#2a1a10') {
  g.save()
  g.translate(x, y)
  g.rotate(rot)
  const ri = r * 0.78
  g.beginPath()
  const step = (Math.PI * 2) / teeth
  for (let i = 0; i < teeth; i++) {
    const a = i * step
    g.lineTo(Math.cos(a - step * 0.28) * ri, Math.sin(a - step * 0.28) * ri)
    g.lineTo(Math.cos(a - step * 0.16) * r, Math.sin(a - step * 0.16) * r)
    g.lineTo(Math.cos(a + step * 0.16) * r, Math.sin(a + step * 0.16) * r)
    g.lineTo(Math.cos(a + step * 0.28) * ri, Math.sin(a + step * 0.28) * ri)
  }
  g.closePath()
  g.fillStyle = fill
  g.fill()
  g.lineWidth = Math.max(1, r * 0.08)
  g.strokeStyle = stroke
  g.stroke()
  circle(g, 0, 0, r * 0.38, hole, stroke, Math.max(1, r * 0.06))
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI * 2) / 3
    line(g, 0, 0, Math.cos(a) * r * 0.7, Math.sin(a) * r * 0.7, stroke, Math.max(1, r * 0.1), 'butt')
  }
  circle(g, 0, 0, r * 0.14, fill, stroke, 1)
  g.restore()
}

// ---- cached radial glow sprites (additive lights) ----
const glowCache = {}
export function glowSprite(color) {
  if (glowCache[color]) return glowCache[color]
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const g = c.getContext('2d')
  const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64)
  grd.addColorStop(0, color)
  grd.addColorStop(0.25, color)
  grd.addColorStop(1, 'rgba(0,0,0,0)')
  g.fillStyle = grd
  g.fillRect(0, 0, 128, 128)
  glowCache[color] = c
  return c
}

export function drawGlow(g, color, x, y, r, alpha = 1) {
  const prev = g.globalCompositeOperation
  const pa = g.globalAlpha
  g.globalCompositeOperation = 'lighter'
  g.globalAlpha = alpha
  g.drawImage(glowSprite(color), x - r, y - r, r * 2, r * 2)
  g.globalCompositeOperation = prev
  g.globalAlpha = pa
}

export function shade(hex, amt) {
  // lighten (amt>0) or darken (amt<0) a #rrggbb colour
  const n = parseInt(hex.slice(1), 16)
  let r = (n >> 16) & 255
  let g = (n >> 8) & 255
  let b = n & 255
  if (amt >= 0) {
    r += (255 - r) * amt
    g += (255 - g) * amt
    b += (255 - b) * amt
  } else {
    r *= 1 + amt
    g *= 1 + amt
    b *= 1 + amt
  }
  return `rgb(${r | 0},${g | 0},${b | 0})`
}
