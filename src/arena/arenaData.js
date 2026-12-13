export const ARENA_W = 3800
export const ARENA_H = 2100
export const ARENA_GROUND_Y = 1960

export const COAT_COLORS = [
  { id: 'crimson', name: 'Crimson', hex: '#a31e1c' },
  { id: 'navy', name: 'Navy', hex: '#1e3a6e' },
  { id: 'emerald', name: 'Emerald', hex: '#226b3a' },
  { id: 'gold', name: 'Gold', hex: '#c98e2b' },
  { id: 'violet', name: 'Violet', hex: '#632b6c' },
  { id: 'charcoal', name: 'Charcoal', hex: '#332f31' },
]

export const ARENA_WEAPONS = {
  revolver: {
    id: 'revolver', name: 'Six-Shooter', short: 'SIX-SHOOTER',
    dmg: 22, cd: 17, speed: 24, spread: 0.015, pellets: 1, knock: 3,
    life: 58, auto: false, maxAmmo: Infinity, zoom: 1,
  },
  repeater: {
    id: 'repeater', name: 'Lever-Action Repeater', short: 'REPEATER',
    dmg: 14, cd: 7, speed: 27, spread: 0.045, pellets: 1, knock: 2.5,
    life: 62, auto: true, maxAmmo: 75, zoom: 1,
  },
  sawedoff: {
    id: 'sawedoff', name: 'Sawed-Off Shotgun', short: 'SAWED-OFF',
    dmg: 11, cd: 42, speed: 22, spread: 0.34, pellets: 8, knock: 9,
    life: 20, auto: false, maxAmmo: 20, zoom: 1,
  },
  sniper: {
    id: 'sniper', name: 'Buffalo Sniper Rifle', short: 'BUFFALO SNIPER',
    dmg: 68, cd: 54, speed: 38, spread: 0.002, pellets: 1, knock: 7,
    life: 80, auto: false, maxAmmo: 16, zoom: 0.8,
  },
  gatling: {
    id: 'gatling', name: 'Crank Gatling Gun', short: 'GATLING GUN',
    dmg: 10, cd: 4, speed: 26, spread: 0.09, pellets: 1, knock: 1.5,
    life: 56, auto: true, maxAmmo: 140, zoom: 0.96,
  },
  coachgun: {
    id: 'coachgun', name: 'Incendiary Coach Gun', short: 'COACH GUN',
    dmg: 62, cd: 55, speed: 16, spread: 0.02, pellets: 1, knock: 11,
    life: 95, auto: false, maxAmmo: 10, zoom: 1, explosive: true,
  },
}

export const BOT_NAMES = [
  'Deadeye Dan',
  'Calamity Kate',
  'Bowie Bill',
  'Redwood Jack',
  'Sundance Sal',
  'Coyote Kid',
  'Blackhat Buck',
]

export function buildDeadwoodArena() {
  const platforms = [
    // Main canyon ground level & mesa ledges (y ~ 1380..1420)
    { x: 60, y: 1400, w: 680, kind: 'canyon', solid: true },
    { x: 900, y: 1400, w: 780, kind: 'canyon', solid: true },
    { x: 1840, y: 1400, w: 820, kind: 'canyon', solid: true },
    { x: 2820, y: 1400, w: 920, kind: 'canyon', solid: true },

    // Suspension bridges spanning canyon gaps
    { x: 720, y: 1260, w: 210, kind: 'bridge' },
    { x: 1660, y: 1240, w: 220, kind: 'bridge' },
    { x: 2640, y: 1260, w: 220, kind: 'bridge' },

    // Left Saloon ("DEADWOOD SALOON") 2nd & 3rd floors
    { x: 180, y: 1220, w: 420, kind: 'balcony' },
    { x: 220, y: 1040, w: 340, kind: 'roof' },

    // Left Sniper Watchtower
    { x: 760, y: 920, w: 180, kind: 'tower' },
    { x: 780, y: 740, w: 140, kind: 'crown' },

    // Center Grand Hotel & Skywalk
    { x: 1120, y: 1200, w: 460, kind: 'balcony' },
    { x: 1160, y: 1010, w: 380, kind: 'roof' },
    { x: 1250, y: 820, w: 200, kind: 'crown' },

    // High Canyon Suspension Sky-Bridge
    { x: 1620, y: 760, w: 560, kind: 'bridge' },

    // Right Watchtower & Assay Office
    { x: 2260, y: 1180, w: 420, kind: 'balcony' },
    { x: 2300, y: 990, w: 340, kind: 'roof' },
    { x: 2880, y: 900, w: 200, kind: 'tower' },
    { x: 2900, y: 710, w: 160, kind: 'crown' },

    // Far Right Cliffside Fort
    { x: 3220, y: 1210, w: 460, kind: 'balcony' },
    { x: 3280, y: 1020, w: 340, kind: 'roof' },

    // Underground Mine Shafts (y ~ 1580..1820)
    { x: 220, y: 1740, w: 460, kind: 'scaffold' },
    { x: 840, y: 1620, w: 360, kind: 'scaffold' },
    { x: 1320, y: 1780, w: 520, kind: 'scaffold' },
    { x: 2020, y: 1640, w: 440, kind: 'scaffold' },
    { x: 2620, y: 1780, w: 520, kind: 'scaffold' },
    { x: 3260, y: 1620, w: 380, kind: 'scaffold' },
  ]

  // 14 Floor Weapon & Dynamite Spawn Pads
  const weaponPads = [
    { id: 1, x: 390, y: 1040, kind: 'sniper' },
    { id: 2, x: 850, y: 740, kind: 'sniper' },
    { id: 3, x: 1350, y: 1010, kind: 'repeater' },
    { id: 4, x: 1350, y: 820, kind: 'gatling' },
    { id: 5, x: 1900, y: 760, kind: 'coachgun' },
    { id: 6, x: 2470, y: 990, kind: 'sawedoff' },
    { id: 7, x: 2980, y: 710, kind: 'sniper' },
    { id: 8, x: 3450, y: 1020, kind: 'repeater' },
    { id: 9, x: 450, y: 1740, kind: 'sawedoff' },
    { id: 10, x: 1020, y: 1620, kind: 'dynamite' },
    { id: 11, x: 1580, y: 1780, kind: 'gatling' },
    { id: 12, x: 2240, y: 1640, kind: 'coachgun' },
    { id: 13, x: 2880, y: 1780, kind: 'dynamite' },
    { id: 14, x: 1900, y: 1400, kind: 'repeater' },
    { id: 15, x: 1350, y: 1400, kind: 'ammo' },
    { id: 16, x: 2470, y: 1180, kind: 'ammo' },
  ]

  // 5 Respawning Health Packets across rooftops, bridges, and mine shafts
  const healthPads = [
    { id: 1, x: 390, y: 1220 },
    { id: 2, x: 1350, y: 1200 },
    { id: 3, x: 2980, y: 900 },
    { id: 4, x: 1020, y: 1620 },
    { id: 5, x: 2240, y: 1640 },
  ]

  // Respawning Red TNT Barrels
  const barrelPads = [
    { id: 1, x: 300, y: 1400 },
    { id: 2, x: 1060, y: 1400 },
    { id: 3, x: 1750, y: 1240 },
    { id: 4, x: 2150, y: 1400 },
    { id: 5, x: 3050, y: 1400 },
    { id: 6, x: 1480, y: 1780 },
    { id: 7, x: 2780, y: 1780 },
  ]

  const spawnPoints = [
    { x: 240, y: 1400 },
    { x: 1240, y: 1400 },
    { x: 2100, y: 1400 },
    { x: 3180, y: 1400 },
    { x: 390, y: 1220 },
    { x: 1350, y: 1200 },
    { x: 2470, y: 1180 },
    { x: 3450, y: 1210 },
    { x: 450, y: 1740 },
    { x: 1580, y: 1780 },
    { x: 2880, y: 1780 },
  ]

  return { platforms, weaponPads, healthPads, barrelPads, spawnPoints }
}
