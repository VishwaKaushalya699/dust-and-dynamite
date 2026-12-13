import { PROP_SIZES } from './constants.js'
import { circle, drawGlow, fillRR, line, poly } from './gfx.js'

export function drawPlayer(g, p, time) {
  g.save()
  g.translate(p.x, p.y)

  if (p.invuln > 0 && p.rollTimer <= 0 && Math.floor(p.invuln / 3) % 2 === 1) {
    g.globalAlpha = 0.45
  }

  if (p.onGround) {
    g.fillStyle = 'rgba(0,0,0,0.28)'
    g.beginPath()
    g.ellipse(0, 0, 20, 5, 0, 0, Math.PI * 2)
    g.fill()
  }

  // Dodge roll spin
  if (p.rollTimer > 0) {
    g.translate(0, -24)
    g.rotate(p.rollDir * (1 - p.rollTimer / 20) * Math.PI * 2)
    fillRR(g, -16, -18, 32, 36, 12, '#9e1c1c', '#180808', 2.5)
    fillRR(g, -20, -20, 40, 6, 3, '#2b1b12', '#120a06', 2)
    g.restore()
    return
  }

  const face = p.aimFace
  const runCycle = Math.abs(p.vx) > 0.6 && p.onGround ? Math.sin(p.walkAnim) : 0
  const bob = Math.abs(runCycle) * -3
  const legSpread = runCycle * 11

  // Dark trousers & boots
  if (p.kickTimer > 0) {
    const kDir = p.kickDir
    line(g, 0, -22, -kDir * 6, -2, '#1f1a1c', 7.5)
    line(g, 0, -24, kDir * 28, -22, '#282022', 8.5)
    fillRR(g, kDir * 24 - (kDir > 0 ? 0 : 12), -29, 14, 12, 3, '#26150c', '#c9933b', 1.5)
  } else {
    line(g, -5, -22 + bob, -6 - legSpread, -2, '#1e191b', 7.5)
    line(g, 5, -22 + bob, 6 + legSpread, -2, '#1e191b', 7.5)
    fillRR(g, -11 - legSpread, -7, 11, 7, 2, '#29170e', '#120905', 1.5)
    fillRR(g, 1 + legSpread, -7, 11, 7, 2, '#29170e', '#120905', 1.5)
  }

  // Crimson-red outlaw coat / shirt
  const sway = -p.vx * 0.9
  poly(
    g,
    [
      [-14, -46 + bob],
      [14, -46 + bob],
      [16 + sway * 0.35, -18 + bob],
      [-16 + sway * 0.35, -18 + bob],
    ],
    '#a31e1c',
    '#1f0808',
    2.5
  )
  // Dark lapel / coat shadow
  line(g, 0, -45 + bob, 0, -20 + bob, '#59100f', 2)

  // Diagonal brown leather bullet bandolier with brass cartridges
  line(g, -12, -45 + bob, 12, -23 + bob, '#4d2b16', 5.5)
  for (let i = -2; i <= 2; i++) {
    const bx = i * 4.5
    const by = -34 + bob + i * 4
    fillRR(g, bx - 1.5, by - 2, 3, 5, 1, '#e6b84c', '#291508', 0.8)
  }

  // Dark neckerchief around collar
  poly(
    g,
    [
      [-9, -47 + bob],
      [9, -47 + bob],
      [face * 3, -39 + bob],
    ],
    '#1f1918',
    '#0d0908',
    1.5
  )

  // Rugged bearded face with thick mustache & stubble
  circle(g, 0, -54 + bob, 10, '#dfa980', '#241208', 2)
  // Beard & jawline stubble
  poly(
    g,
    [
      [-9, -53 + bob],
      [9, -53 + bob],
      [7, -45 + bob],
      [0, -43 + bob],
      [-7, -45 + bob],
    ],
    '#3d271a'
  )
  // Thick mustache
  fillRR(g, face * 2 - 5, -51 + bob, 10, 3.2, 1.5, '#2b1a10')
  // Determined eye
  circle(g, face * 4, -56 + bob, 1.8, '#140c08')

  // Glowing cigar
  const cigarX = face * 6
  const cigarY = -49 + bob
  line(g, cigarX, cigarY, cigarX + face * 8.5, cigarY - 1, '#efe4cf', 2.3)
  const ember = 0.7 + Math.sin(time * 16) * 0.3
  circle(g, cigarX + face * 9, cigarY - 1, 2, '#ff6a1a')
  drawGlow(g, 'rgba(255, 115, 30, 0.7)', cigarX + face * 9, cigarY - 1, 11 * ember, 0.65)

  // Dark weathered wide-brim cowboy hat with braided leather hatband
  fillRR(g, -11, -72 + bob, 22, 13, 4, '#291b14', '#120b07', 2)
  fillRR(g, -11, -63 + bob, 22, 3.5, 1, '#784624') // braided leather hatband
  fillRR(g, -23, -61 + bob, 46, 5, 2.5, '#332219', '#120b07', 2)

  // 360-degree aimed weapon arm
  g.save()
  g.translate(0, -39 + bob)
  g.rotate(p.aimAngle)
  if (Math.cos(p.aimAngle) < 0) g.scale(1, -1)

  // Crimson sleeve + hand
  line(g, 0, 0, 14, 0, '#941a18', 5.5)
  circle(g, 14, 0, 3, '#dfa980', '#241208', 1)

  const wId = p.weapon.id
  if (wId === 'revolver') {
    // Gleaming silver six-shooter revolver
    fillRR(g, 11, -3, 7, 9, 2, '#5c3318', '#1b0e07', 1.5)
    fillRR(g, 14, -6, 18, 4.8, 1, '#e8e8e8', '#222', 1.5)
    circle(g, 17, -2, 3.5, '#cfcfcf', '#222', 1)
  } else if (wId === 'repeater') {
    fillRR(g, 8, -3, 14, 6, 2, '#7d4420', '#241208', 1.5)
    fillRR(g, 18, -5, 24, 4, 1, '#4c5258', '#181a1c', 1.5)
    fillRR(g, 16, -4, 6, 5, 1, '#d9a441', '#241208', 1)
  } else if (wId === 'shotgun') {
    fillRR(g, 8, -3, 12, 7, 2, '#6b3818', '#241208', 1.5)
    poly(g, [[18, -5], [40, -7], [40, 2], [18, 0]], '#8c8c8c', '#1c1c1c', 1.5)
  } else {
    // Incendiary Coach Gun (double-barrel brass & walnut)
    fillRR(g, 8, -4, 13, 8, 2, '#693416', '#241208', 1.5)
    fillRR(g, 19, -6, 22, 5, 1, '#b8762f', '#241208', 1.5)
    fillRR(g, 19, -2, 22, 5, 1, '#4d4d4d', '#181818', 1.5)
  }

  if (p.muzzleFlash > 0) {
    const mx = wId === 'revolver' ? 33 : 43
    drawGlow(g, 'rgba(255, 200, 80, 0.9)', mx, -3, 28, 0.85)
    poly(g, [[mx - 2, -6], [mx + 14, -3], [mx - 2, 0]], '#fff6b3')
  }

  g.restore()
  g.restore()
}

export function drawEnemy(g, e, time) {
  g.save()
  g.translate(e.x, e.y)
  if (e.flash > 0) g.filter = 'brightness(2.2)'

  if (e.kind === 'desperado') {
    // Bowie Desperado: dusty vest, rolled sleeves, bandana, bowie knife
    const stride = Math.sin(e.anim) * 9
    line(g, -5, -18, -6 - stride, 0, '#3b2e26', 6)
    line(g, 5, -18, 6 + stride, 0, '#3b2e26', 6)
    fillRR(g, -12, -45, 24, 28, 3, '#c7b299', '#24160e', 2) // shirt
    fillRR(g, -10, -45, 20, 26, 2, '#613c24', '#24160e', 1.5) // vest
    circle(g, 0, -54, 9, '#d69e78', '#241208', 2)
    poly(g, [[-8, -53], [8, -53], [6, -45], [-6, -45]], '#8c221c', '#240b0a', 1.5) // red bandana
    fillRR(g, -14, -63, 28, 4, 2, '#3d2618', '#180e08', 1.5) // brim
    fillRR(g, -8, -70, 16, 8, 2, '#3d2618', '#180e08', 1.5)
    // Bowie knife slash
    line(g, e.dir * 8, -36, e.dir * 18, -32, '#d69e78', 4.5)
    poly(g, [[e.dir * 18, -34], [e.dir * 32, -37], [e.dir * 20, -29]], '#e6e6e6', '#222', 1.5)
  } else if (e.kind === 'bandit') {
    // Bandit Gunslinger: tan/brown duster coat & cowboy hat
    const stride = Math.abs(e.vx) > 0.3 ? Math.sin(e.anim) * 8 : 0
    line(g, -5, -20, -6 - stride, 0, '#2a2220', 6)
    line(g, 5, -20, 6 + stride, 0, '#2a2220', 6)
    fillRR(g, -13, -46, 26, 30, 3, '#8c6239', '#24140a', 2) // tan duster
    circle(g, 0, -54, 9, '#d8a682', '#1d120c', 2)
    poly(g, [[-8, -53], [8, -53], [6, -45], [-6, -45]], '#2b2528', '#110d0f', 1.5)
    fillRR(g, -9, -70, 18, 10, 3, '#2b2019', '#0d0a0b', 1.5)
    fillRR(g, -18, -61, 36, 4, 2, '#2b2019', '#0d0a0b', 1.5)
    g.save()
    g.translate(0, -37)
    g.rotate(e.aimAngle)
    if (Math.cos(e.aimAngle) < 0) g.scale(1, -1)
    fillRR(g, 8, -4, 18, 5, 1, '#c8c8c8', '#1b1b1b', 1.5)
    if (e.telegraph > 0) {
      drawGlow(g, 'rgba(255, 210, 80, 0.95)', 27, -2, 14, 0.9)
      circle(g, 27, -2, 3.5, '#fff3b0')
    }
    g.restore()
  } else if (e.kind === 'sharpshooter') {
    // Frontier Sharpshooter: flat-brim hat, Winchester rifle, brief sightline glint
    line(g, -5, -20, -6, 0, '#241f1c', 6)
    line(g, 5, -20, 6, 0, '#241f1c', 6)
    fillRR(g, -12, -46, 24, 28, 3, '#3b4238', '#161a14', 2)
    circle(g, 0, -54, 9, '#d8a682', '#1d120c', 2)
    // Flat-brim gambler hat
    fillRR(g, -10, -68, 20, 8, 2, '#1f1b1a', '#0a0808', 1.5)
    fillRR(g, -20, -61, 40, 3.5, 1.5, '#1f1b1a', '#0a0808', 1.5)
    // Winchester rifle
    g.save()
    g.translate(0, -39)
    g.rotate(e.aimAngle)
    if (Math.cos(e.aimAngle) < 0) g.scale(1, -1)
    fillRR(g, 6, -3, 34, 4.5, 1, '#5c341a', '#1b0e07', 1.5)
    fillRR(g, 20, -4, 22, 3, 1, '#3a3f45', '#121417', 1.2)
    if (e.glint > 0) {
      // Sightline glint warning before sniper shot
      line(g, 42, -2, 560, -2, 'rgba(255, 70, 50, 0.55)', 1.5)
      drawGlow(g, 'rgba(255, 220, 120, 0.95)', 42, -2, 16, 0.9)
    }
    g.restore()
  } else if (e.kind === 'dynamiter') {
    // Dynamite Thrower: bandolier-wearing outlaw lobbing lit dynamite
    const stride = Math.abs(e.vx) > 0.3 ? Math.sin(e.anim) * 8 : 0
    line(g, -5, -20, -6 - stride, 0, '#2e241e', 6)
    line(g, 5, -20, 6 + stride, 0, '#2e241e', 6)
    fillRR(g, -13, -46, 26, 28, 3, '#783228', '#240d0a', 2)
    line(g, -11, -44, 11, -24, '#4d2b16', 4) // bandolier
    circle(g, 0, -54, 9, '#d69e78', '#241208', 2)
    fillRR(g, -16, -63, 32, 4, 2, '#5c3c24', '#1a0f08', 1.5)
    fillRR(g, -9, -70, 18, 8, 2, '#5c3c24', '#1a0f08', 1.5)
    // Lit dynamite in hand
    fillRR(g, e.dir * 12, -44, 5, 14, 1, '#d62828', '#240808', 1.2)
    circle(g, e.dir * 14.5, -46, 2.5, '#ffe066')
  } else if (e.kind === 'ironclad') {
    // Iron-Clad Outlaw Brute: forged blacksmith iron chestplate, spiked shoulder guard, sawed-off shotgun
    const stride = Math.sin(e.anim) * 7
    line(g, -10, -24, -12 - stride, 0, '#2b2420', 11)
    line(g, 10, -24, 12 + stride, 0, '#2b2420', 11)
    fillRR(g, -22, -74, 44, 52, 6, '#5c321c', '#1f0e06', 2.5)
    // Forged blacksmith iron chestplate + rivets
    fillRR(g, -20, -70, 40, 40, 4, '#595f66', '#1e2124', 2.5)
    for (const rx of [-14, 14]) {
      for (const ry of [-64, -38]) circle(g, rx, ry, 2, '#adb5bd')
    }
    // Spiked shoulder guard
    fillRR(g, -26, -74, 16, 14, 3, '#495057', '#1a1d20', 2)
    poly(g, [[-24, -74], [-20, -84], [-16, -74]], '#ced4da', '#222', 1.5)
    // Massive bearded head
    circle(g, 0, -84, 12, '#dfa980', '#241208', 2)
    poly(g, [[-11, -83], [11, -83], [8, -70], [-8, -70]], '#2e1d12')
    fillRR(g, -15, -94, 30, 4, 2, '#2b1b12', '#120a06', 1.5)
    // Heavy sawed-off shotgun
    fillRR(g, e.dir * 10, -54, e.dir * 26, 7, 2, '#3d3530', '#111', 2)
  } else if (e.kind === 'boss') {
    // Stage-End Boss (unique coat, hat, and accent per stage)
    const stride = Math.sin(e.anim) * 8
    const p2 = e.phase === 2
    const coatCol = e.coat || '#1f1b1d'
    const hatCol = e.hat || '#1a1618'
    const accentCol = e.accent || '#d4a138'
    line(g, -11, -30, -12 - stride * 0.5, 0, '#141112', 11)
    line(g, 11, -30, 12 + stride * 0.5, 0, '#141112', 11)
    // Flowing duster coat
    poly(g, [[-26, -104], [26, -104], [32, -16], [-32, -16]], coatCol, '#080607', 3)
    // Vest & tarnished badge
    fillRR(g, -15, -102, 30, 46, 3, p2 ? '#8c1d18' : '#5e1a18', '#140808', 2)
    circle(g, -10, -86, 6.5, accentCol, '#422809', 1.8)
    // Head & scar/beard
    circle(g, 0, -116, 14, '#dfa980', '#1c0f08', 2.5)
    poly(g, [[-12, -114], [12, -114], [9, -101], [-9, -101]], '#2b1a10')
    circle(g, e.dir * 5, -119, 2.2, p2 ? '#ff4d1a' : '#140c08')
    // Wide-brim Boss hat
    fillRR(g, -14, -142, 28, 16, 4, hatCol, '#080607', 2)
    fillRR(g, -14, -129, 28, 4, 1, accentCol)
    fillRR(g, -30, -127, 60, 6, 3, hatCol, '#080607', 2)
    // Twin revolvers + attack telegraph glint
    g.save()
    g.translate(e.dir * 20, -82)
    g.rotate(e.aimAngle)
    if (Math.cos(e.aimAngle) < 0) g.scale(1, -1)
    fillRR(g, 4, -5, 24, 6, 1.5, '#e0e0e0', '#181818', 1.8)
    if (e.telegraph > 0) {
      drawGlow(g, 'rgba(255, 110, 40, 0.95)', 30, -2, 22, 0.95)
      circle(g, 30, -2, 4.5, '#ffe899')
    }
    g.restore()
  }

  // Stun stars
  if (e.stun > 0) {
    for (let i = 0; i < 3; i++) {
      const a = time * 8 + (i * Math.PI * 2) / 3
      circle(g, Math.cos(a) * 14, -e.h - 10 + Math.sin(a) * 4, 3, '#ffe066', '#5a3a08', 1)
    }
  }

  // Enemy HP bar
  if (e.kind !== 'boss' && e.hp < e.maxHp) {
    const bw = Math.max(30, e.w)
    fillRR(g, -bw * 0.5, -e.h - 14, bw, 5, 2, '#24120c')
    fillRR(g, -bw * 0.5 + 1, -e.h - 13, (bw - 2) * Math.max(0, e.hp / e.maxHp), 3, 1, '#e84838')
  }

  g.restore()
}

export function drawProp(g, pr) {
  const { w, h } = PROP_SIZES[pr.kind]
  g.save()
  g.translate(pr.x, pr.y)
  if (pr.flash > 0) g.filter = 'brightness(2)'

  if (pr.kind === 'barrel') {
    fillRR(g, -w * 0.5, -h, w, h, 6, '#b8281d', '#2b0b08', 2.5)
    fillRR(g, -w * 0.5 - 1, -h + 7, w + 2, 5, 2, '#3d3530', '#181412', 1.5)
    fillRR(g, -w * 0.5 - 1, -12, w + 2, 5, 2, '#3d3530', '#181412', 1.5)
    fillRR(g, -13, -h * 0.5 - 8, 26, 16, 2, '#f5d78e', '#3a1a0e', 1.5)
    g.fillStyle = '#9e1911'
    g.font = 'bold 11px "Special Elite", monospace'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillText('TNT', 0, -h * 0.5 + 1)
  } else {
    fillRR(g, -w * 0.5, -h, w, h, 3, '#8c542b', '#2b160a', 2.5)
    fillRR(g, -w * 0.5 + 4, -h + 4, w - 8, h - 8, 2, '#a66838', '#4d2b14', 1.5)
    line(g, -w * 0.5 + 5, -h + 5, w * 0.5 - 5, -5, '#593319', 3)
    line(g, w * 0.5 - 5, -h + 5, -w * 0.5 + 5, -5, '#593319', 3)
  }
  g.restore()
}

export function drawHealthPack(g, x, y, time, active = true) {
  if (!active) {
    // Subtle empty medical pad outline while on respawn cooldown
    g.save()
    g.translate(x, y)
    fillRR(g, -14, -5, 28, 5, 2, 'rgba(60, 28, 22, 0.55)', 'rgba(220, 90, 70, 0.4)', 1)
    g.restore()
    return
  }
  const bob = Math.sin(time * 4.5 + x * 0.05) * 4
  const pulse = 0.75 + Math.sin(time * 6 + x * 0.02) * 0.25
  g.save()
  g.translate(x, y - 16 + bob)
  drawGlow(g, 'rgba(255, 95, 95, 0.55)', 0, 0, 28 * pulse, 0.8)
  // Cream/white medical satchel with dark ink outline & brass latch
  fillRR(g, -13, -10, 26, 20, 4, '#f7efe0', '#24120a', 2.2)
  fillRR(g, -5, -14, 10, 5, 2, '#c98e3e', '#24120a', 1.5)
  // Bold red medical cross
  fillRR(g, -2.5, -6.5, 5, 13, 1, '#d62828')
  fillRR(g, -6.5, -2.5, 13, 5, 1, '#d62828')
  g.restore()
}

export function drawPickup(g, pk, time) {
  if (pk.kind === 'healthpack') {
    drawHealthPack(g, pk.x, pk.y, time, pk.active !== false)
    return
  }
  const bob = Math.sin(time * 5 + pk.x) * 4
  g.save()
  g.translate(pk.x, pk.y - 16 + bob)
  drawGlow(g, pk.kind === 'tonic' ? 'rgba(90,255,140,0.45)' : 'rgba(255,205,90,0.45)', 0, 0, 22, 0.7)

  if (pk.kind === 'tonic') {
    fillRR(g, -7, -8, 14, 18, 4, '#2dc653', '#13421f', 2)
    fillRR(g, -3, -14, 6, 7, 1, '#b8f2c8', '#13421f', 1.5)
    fillRR(g, -3, -17, 6, 3, 1, '#9c6631')
    fillRR(g, -5, -2, 10, 7, 1, '#fce9b8')
  } else if (pk.kind === 'dynamite') {
    fillRR(g, -8, -9, 5, 18, 2, '#d63024', '#2e0b08', 1.5)
    fillRR(g, -2, -9, 5, 18, 2, '#d63024', '#2e0b08', 1.5)
    fillRR(g, 4, -9, 5, 18, 2, '#d63024', '#2e0b08', 1.5)
    fillRR(g, -9, -2, 19, 4, 1, '#2a2220')
  } else {
    fillRR(g, -11, -8, 22, 16, 3, '#b58435', '#2e1d08', 2)
    fillRR(g, -11, -8, 22, 5, 2, '#e6b85c', '#2e1d08', 1.5)
    circle(g, 0, 2, 3, '#fff0b3')
  }
  g.restore()
}

export function drawBullet(g, b) {
  g.save()
  if (b.kind === 'coachgun') {
    drawGlow(g, 'rgba(255, 110, 25, 0.75)', b.x, b.y, 20, 0.9)
    circle(g, b.x, b.y, 6.5, '#ff9429', '#4a1706', 2)
    circle(g, b.x, b.y, 3, '#fff3b0')
  } else if (b.fromEnemy) {
    drawGlow(g, 'rgba(255, 65, 45, 0.65)', b.x, b.y, 12, 0.8)
    line(g, b.x - b.vx * 0.7, b.y - b.vy * 0.7, b.x, b.y, '#ff5c40', 3.5)
    circle(g, b.x, b.y, 3, '#ffd4c4')
  } else {
    line(g, b.x - b.vx * 0.8, b.y - b.vy * 0.8, b.x, b.y, '#ffd97d', b.r * 1.4)
    circle(g, b.x, b.y, b.r, '#fff8d6')
  }
  g.restore()
}

export function drawDynamite(g, d, time) {
  g.save()
  g.translate(d.x, d.y)
  g.rotate(d.rot)
  fillRR(g, -4, -10, 8, 20, 2, '#d62828', '#2a0909', 1.5)
  fillRR(g, -4, -2, 8, 4, 1, '#222')
  const spark = 3 + Math.sin(time * 40) * 2
  line(g, 0, -10, 4, -15, '#e8d7b0', 1.5)
  drawGlow(g, 'rgba(255, 210, 70, 0.95)', 4, -15, 14, 0.9)
  circle(g, 4, -15, spark, '#fff3a8')
  g.restore()
}

export function drawFire(g, f, time) {
  const ratio = Math.min(1, f.life / 45)
  g.save()
  drawGlow(g, 'rgba(255, 110, 20, 0.45)', f.x, f.y - 10, f.r * 1.2 * ratio, 0.65)
  for (let i = -2; i <= 2; i++) {
    const fx = f.x + i * (f.r * 0.34)
    const fh = (14 + Math.sin(time * 18 + i * 2 + f.x) * 7) * ratio
    poly(g, [[fx - 6, f.y], [fx, f.y - fh], [fx + 6, f.y]], i % 2 === 0 ? '#ff6d1a' : '#ffbe3d')
  }
  g.restore()
}

export function drawAimArc(g, pts) {
  if (!pts.length) return
  g.save()
  for (let i = 0; i < pts.length; i++) {
    const a = 0.75 * (1 - i / pts.length)
    circle(g, pts[i].x, pts[i].y, 3.2, `rgba(255, 224, 110, ${a})`)
  }
  const last = pts[pts.length - 1]
  circle(g, last.x, last.y, 8, null, 'rgba(255, 120, 60, 0.8)', 2)
  g.restore()
}

export function drawComicCallout(g, c) {
  const s = Math.min(1.2, 0.6 + (1 - c.life / c.maxLife) * 2.5)
  const alpha = Math.min(1, c.life / 16)
  g.save()
  g.translate(c.x, c.y)
  g.rotate(c.rot)
  g.scale(s, s)
  g.globalAlpha = alpha
  g.font = `bold ${c.size || 26}px "Bangers", Impact, sans-serif`
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.lineWidth = 5
  g.strokeStyle = '#1b0d06'
  g.strokeText(c.text, 0, 0)
  g.fillStyle = c.color || '#ffe159'
  g.fillText(c.text, 0, 0)
  g.restore()
}

export function drawDamageNumber(g, d) {
  const alpha = Math.min(1, d.life / 14)
  g.save()
  g.globalAlpha = alpha
  g.font = `bold ${d.big ? 19 : 14}px "Bangers", Impact, sans-serif`
  g.textAlign = 'center'
  g.lineWidth = 3
  g.strokeStyle = '#1a0b05'
  g.strokeText(String(d.val), d.x, d.y)
  g.fillStyle = d.color || '#fff3c4'
  g.fillText(String(d.val), d.x, d.y)
  g.restore()
}
