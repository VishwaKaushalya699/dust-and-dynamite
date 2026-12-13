import { GROUND_Y, T1, T2, T3 } from './constants.js'

export const STAGE_BOSSES = {
  1: { name: 'RATTLER PETE', coat: '#6e3b1e', hat: '#2b180c', accent: '#f0b854' },
  2: { name: 'SUNSET KID CASSIDY', coat: '#8c2d19', hat: '#24120a', accent: '#ff9436' },
  3: { name: 'MIDNIGHT HARLAN', coat: '#1e2645', hat: '#0c1021', accent: '#7aa2f7' },
  4: { name: 'TIMBERJACK BOONE', coat: '#2d4732', hat: '#1a291d', accent: '#9ece6a' },
  5: { name: 'RED ROCK MORGAN', coat: '#802318', hat: '#290c08', accent: '#ff7a45' },
  6: { name: 'STORMCALLER COLE', coat: '#313f4d', hat: '#161d24', accent: '#7dcfff' },
  7: { name: 'FOREMAN GRAVES', coat: '#4a322c', hat: '#1f1411', accent: '#e0af68' },
  8: { name: 'FROSTBITE VANCE', coat: '#3b5d75', hat: '#1a2d3b', accent: '#b4f9f8' },
  9: { name: 'CINDERJACK KANE', coat: '#3b1512', hat: '#170706', accent: '#ff6e27' },
  10: { name: 'MARSHAL VANCE BLACKWOOD', coat: '#1f1b1d', hat: '#0d0a0b', accent: '#d4a138' },
}

export const STAGE_CONFIGS = [
  {
    id: 1,
    code: '01',
    name: 'Scorched Canyon',
    timeOfDay: 'Bright Noon / Day',
    subtitle: 'Bright Noon · Sunlit Desert',
    theme: 'scorched',
    width: 6400,
    exitX: 6200,
    hasBoss: false,
    trailPos: { x: 8, y: 74 },
    palette: {
      sky: ['#2e77b8', '#68aee0', '#b7dcf2', '#f7e5b7'],
      sunColor: '#fff5b8',
      sunCore: '#ffffff',
      sunY: 145,
      mesa: '#a6653c',
      far: '#7d4829',
      ground: ['#c48145', '#8c5328', '#4a2912'],
      crust: '#e0a462',
      haze: 'rgba(247, 229, 183, 0.25)',
    },
    description: 'Warm golden desert terrain under high noon sun with sandstone boulders & wooden crates.',
  },
  {
    id: 2,
    code: '02',
    name: 'Sunset Outpost',
    timeOfDay: 'Golden Hour / Dusk',
    subtitle: 'Golden Hour · Frontier Barricades',
    theme: 'sunset',
    width: 6600,
    exitX: 6400,
    hasBoss: false,
    trailPos: { x: 18, y: 34 },
    palette: {
      sky: ['#210f29', '#6e2836', '#c9532b', '#f2a14a'],
      sunColor: '#ffd47e',
      sunCore: '#ffe9a8',
      sunY: 215,
      mesa: '#522229',
      far: '#38181d',
      ground: ['#8f5430', '#63371e', '#331b0e'],
      crust: '#bd7946',
      haze: 'rgba(242, 161, 74, 0.30)',
    },
    description: 'Deep amber sunset over ruined watchtowers, frontier barricades & TNT barrels.',
  },
  {
    id: 3,
    code: '03',
    name: 'Midnight Badlands',
    timeOfDay: 'Night',
    subtitle: 'Moonlit Night · Camp Lanterns',
    theme: 'midnight',
    width: 6800,
    exitX: 6600,
    hasBoss: false,
    trailPos: { x: 28, y: 72 },
    palette: {
      sky: ['#050814', '#0b132b', '#172347', '#263661'],
      sunColor: '#e6eefc',
      sunCore: '#ffffff',
      sunY: 135,
      mesa: '#111833',
      far: '#0b1024',
      ground: ['#242b4a', '#171c33', '#0b0e1c'],
      crust: '#424e7d',
      haze: 'rgba(120, 150, 230, 0.16)',
    },
    stars: true,
    description: 'Starlit indigo badlands lit by warm camp lanterns and high-contrast muzzle flashes.',
  },
  {
    id: 4,
    code: '04',
    name: 'Misty Pine Woods',
    timeOfDay: 'Early Dawn',
    subtitle: 'Early Dawn · Forest Mist',
    theme: 'woods',
    width: 6800,
    exitX: 6600,
    hasBoss: false,
    trailPos: { x: 38, y: 32 },
    palette: {
      sky: ['#2a3b47', '#58717a', '#9ab0b3', '#dce3d8'],
      sunColor: '#fff2cc',
      sunCore: '#ffffff',
      sunY: 200,
      mesa: '#3b4f45',
      far: '#2a3b33',
      ground: ['#4a5938', '#334025', '#1b2413'],
      crust: '#6e8053',
      haze: 'rgba(220, 227, 216, 0.34)',
    },
    mist: true,
    description: 'Cool pale-morning mist weaving through fallen timber logs and pine cover clusters.',
  },
  {
    id: 5,
    code: '05',
    name: 'Red Rock Gorge',
    timeOfDay: 'Afternoon Heat',
    subtitle: 'Afternoon Heat · Narrow Corridors',
    theme: 'gorge',
    width: 7000,
    exitX: 6800,
    hasBoss: false,
    trailPos: { x: 48, y: 72 },
    palette: {
      sky: ['#421310', '#8f291c', '#cc5029', '#f29544'],
      sunColor: '#ffd080',
      sunCore: '#fff2bd',
      sunY: 170,
      mesa: '#782218',
      far: '#521710',
      ground: ['#a14025', '#702815', '#3b1309'],
      crust: '#cf5a36',
      haze: 'rgba(242, 149, 68, 0.30)',
    },
    description: 'Terracotta canyon walls forming tight choke-point corridors and towering rock pillars.',
  },
  {
    id: 6,
    code: '06',
    name: 'Stormy Mesa',
    timeOfDay: 'Thunderstorm / Overcast',
    subtitle: 'Thunderstorm · Wet Earth',
    theme: 'storm',
    width: 7000,
    exitX: 6800,
    hasBoss: false,
    trailPos: { x: 58, y: 34 },
    palette: {
      sky: ['#0f1621', '#1e2b3b', '#334659', '#536878'],
      sunColor: '#8fa3b5',
      sunCore: '#b0c2d1',
      sunY: 165,
      mesa: '#1f2833',
      far: '#151c24',
      ground: ['#36383b', '#232529', '#131417'],
      crust: '#595f66',
      haze: 'rgba(130, 160, 185, 0.22)',
    },
    rain: true,
    description: 'Slate-blue storm clouds, driving rain, lightning flashes, and weathered wood/iron shelters.',
  },
  {
    id: 7,
    code: '07',
    name: 'Abandoned Mining Town',
    timeOfDay: 'Twilight',
    subtitle: 'Twilight · Rail Tracks & Mine Carts',
    theme: 'mining',
    width: 7200,
    exitX: 7000,
    hasBoss: false,
    trailPos: { x: 68, y: 72 },
    palette: {
      sky: ['#161029', '#38224d', '#6b3b63', '#b86865'],
      sunColor: '#f5b082',
      sunCore: '#ffe0bd',
      sunY: 225,
      mesa: '#2e1d3b',
      far: '#1f1329',
      ground: ['#57413d', '#3b2b28', '#1f1614'],
      crust: '#856259',
      haze: 'rgba(184, 104, 101, 0.26)',
    },
    description: 'Dusty purple-blue twilight across old rail tracks, ore carts, and tight town-square lanes.',
  },
  {
    id: 8,
    code: '08',
    name: 'Frostbite Ridge',
    timeOfDay: 'Crisp Winter Day',
    subtitle: 'Crisp Winter Day · Snowfield',
    theme: 'frost',
    width: 7200,
    exitX: 7000,
    hasBoss: false,
    trailPos: { x: 78, y: 34 },
    palette: {
      sky: ['#2a5c8a', '#5b92bd', '#a3cde8', '#e6f4fa'],
      sunColor: '#ffffff',
      sunCore: '#ffffff',
      sunY: 150,
      mesa: '#6e8fa8',
      far: '#4c6d85',
      ground: ['#cfe6f2', '#93b8cf', '#4f7187'],
      crust: '#f2faff',
      haze: 'rgba(230, 244, 250, 0.35)',
    },
    snow: true,
    description: 'Bright icy-blue snowfield terrain, frosted boulders, and crisp high-visibility cover.',
  },
  {
    id: 9,
    code: '09',
    name: 'Obsidian Caldera',
    timeOfDay: 'Volcanic Night',
    subtitle: 'Volcanic Night · Ember Glow',
    theme: 'caldera',
    width: 7400,
    exitX: 7200,
    hasBoss: false,
    trailPos: { x: 87, y: 70 },
    palette: {
      sky: ['#0f0708', '#2b0d0e', '#591612', '#9e2f16'],
      sunColor: '#ff7029',
      sunCore: '#ffbe66',
      sunY: 245,
      mesa: '#1c1416',
      far: '#120c0d',
      ground: ['#262022', '#171314', '#0b090a'],
      crust: '#59291d',
      haze: 'rgba(255, 90, 30, 0.25)',
    },
    embers: true,
    description: 'Dark basalt ground with warm lava-glow accents and jagged obsidian cover formations.',
  },
  {
    id: 10,
    code: '10',
    name: 'Dynamite Fortress',
    timeOfDay: 'Blood Moon Night',
    subtitle: 'Final Showdown · Blood Moon',
    theme: 'fortress',
    width: 7400,
    exitX: 7200,
    hasBoss: true,
    trailPos: { x: 94, y: 36 },
    palette: {
      sky: ['#120406', '#38090c', '#6e1014', '#a8211b'],
      sunColor: '#e62e25',
      sunCore: '#ff7a66',
      sunY: 155,
      mesa: '#260b0d',
      far: '#170607',
      ground: ['#3d2320', '#261513', '#120908'],
      crust: '#73382e',
      haze: 'rgba(200, 35, 30, 0.28)',
    },
    stars: true,
    description: 'Dramatic blood moon sky over a fortified central bunker. Defeat Marshal Vance Blackwood!',
  },
]

export const MAPS = STAGE_CONFIGS

export function buildMapLevel(stageId) {
  const meta = STAGE_CONFIGS.find((m) => m.id === stageId) || STAGE_CONFIGS[0]
  const platforms = []
  const structures = []
  const covers = []
  const props = []
  const encounters = []
  const supplyPads = []

  const P = (x, y, w, kind = 'bridge') => {
    const p = { x, y, w, kind }
    platforms.push(p)
    return p
  }
  const addProp = (x, kind, y = GROUND_Y) => {
    props.push({ x, y, kind, hp: kind === 'barrel' ? 18 : 24, flash: 0 })
  }
  const addPad = (x, kind, y = GROUND_Y) => {
    supplyPads.push({ x, y, kind, active: true, respawnTimer: 0 })
  }
  const addCover = (x, style = 'wood') => {
    covers.push({ x, w: 96, h: 46, style })
  }

  const t = meta.theme

  if (t === 'scorched') {
    // Stage 01: Scorched Canyon (open sunlit desert, sandstone boulders & crates)
    P(300, T1, 240, 'bridge')
    P(640, T2, 320, 'bridge')
    P(1160, T1, 280, 'bridge')
    P(1640, T2, 360, 'bridge')
    P(2180, T1, 260, 'bridge')
    P(2620, T2, 340, 'bridge')
    P(3140, T1, 280, 'bridge')
    P(3620, T2, 320, 'bridge')

    ;[440, 1020, 1520, 2060, 2520, 3020, 3520, 4040].forEach((x) => addCover(x, 'boulder'))
    ;[580, 1340, 1940, 2860, 3400, 4180].forEach((x) => addProp(x, x % 120 === 0 ? 'crate' : 'barrel'))
    structures.push({ kind: 'saloon', x: 2040, w: 420, name: 'SCORCHED POST', pal: { wall: '#945b33', dark: '#5e371c', trim: '#f2c15a' }, top: false })
    addPad(780, 'healthpack', T2)
    addPad(1780, 'ammo', T2)
    addPad(2760, 'healthpack', T2)
    addPad(3760, 'ammo', T2)

    encounters.push(
      { id: 1, triggerX: 760, lockMin: 260, lockMax: 1420, enemies: ['desperado', 'desperado', 'bandit', 'desperado'] },
      { id: 2, triggerX: 1960, lockMin: 1480, lockMax: 2740, enemies: ['bandit', 'desperado', 'sharpshooter', 'bandit'] },
      { id: 3, triggerX: 3320, lockMin: 2820, lockMax: 4160, enemies: ['desperado', 'bandit', 'ironclad', 'bandit'] }
    )
  } else if (t === 'sunset') {
    // Stage 02: Sunset Outpost (watchtowers, frontier barricades & TNT barrels)
    P(260, T1, 380, 'balcony')
    P(320, T2, 260, 'roof')
    P(820, T2, 420, 'bridge')
    P(1420, T1, 220, 'dock')
    P(1820, T2, 360, 'bridge')
    P(1920, T3, 180, 'crown')
    P(2420, T1, 400, 'balcony')
    P(2480, T2, 280, 'roof')
    P(3040, T2, 440, 'bridge')
    P(3720, T1, 340, 'dock')

    structures.push({ kind: 'saloon', x: 260, w: 380, name: 'SUNSET OUTPOST', pal: { wall: '#7a4a2b', dark: '#4e2d19', trim: '#d9a441' }, top: false })
    structures.push({ kind: 'tower', x: 1440, w: 170, y: T2 })
    structures.push({ kind: 'saloon', x: 2420, w: 400, name: 'RED EYE SALOON', pal: { wall: '#693b2a', dark: '#402116', trim: '#e0b45c' }, top: false })

    ;[520, 1120, 1720, 2320, 2940, 3580, 4180].forEach((x) => addCover(x, 'wood'))
    ;[680, 1280, 1980, 2760, 3360, 4020].forEach((x, i) => addProp(x, i % 2 === 0 ? 'barrel' : 'crate'))
    addPad(980, 'healthpack', T2)
    addPad(1520, 'ammo', T1)
    addPad(2620, 'healthpack', T2)
    addPad(3240, 'ammo', T2)
    addPad(3880, 'healthpack', T1)

    encounters.push(
      { id: 1, triggerX: 820, lockMin: 260, lockMax: 1520, enemies: ['bandit', 'desperado', 'bandit', 'sharpshooter', 'desperado'] },
      { id: 2, triggerX: 2120, lockMin: 1620, lockMax: 2920, enemies: ['desperado', 'dynamiter', 'bandit', 'ironclad', 'bandit'] },
      { id: 3, triggerX: 3560, lockMin: 3040, lockMax: 4340, enemies: ['bandit', 'sharpshooter', 'ironclad', 'dynamiter', 'desperado'] }
    )
  } else if (t === 'midnight') {
    // Stage 03: Midnight Badlands (lanterns & elevated sniper ridges)
    for (let x = 320; x < 4400; x += 680) {
      structures.push({ kind: 'lantern', x: x + 120 })
      P(x, T1, 320, 'bridge')
      P(x + 120, T2, 240, 'roof')
    }
    ;[480, 1180, 1860, 2540, 3220, 3900, 4480].forEach((x) => addCover(x, 'boulder'))
    ;[660, 1360, 2040, 2720, 3400, 4120].forEach((x, i) => addProp(x, i % 2 === 0 ? 'barrel' : 'crate'))
    addPad(540, 'healthpack', T2)
    addPad(1560, 'ammo', T1)
    addPad(2580, 'healthpack', T2)
    addPad(3600, 'ammo', T1)
    addPad(4320, 'healthpack')

    encounters.push(
      { id: 1, triggerX: 840, lockMin: 280, lockMax: 1560, enemies: ['desperado', 'sharpshooter', 'bandit', 'desperado', 'bandit'] },
      { id: 2, triggerX: 2220, lockMin: 1680, lockMax: 3020, enemies: ['sharpshooter', 'dynamiter', 'ironclad', 'bandit', 'desperado'] },
      { id: 3, triggerX: 3680, lockMin: 3140, lockMax: 4520, enemies: ['ironclad', 'sharpshooter', 'dynamiter', 'bandit', 'desperado', 'sharpshooter'] }
    )
  } else if (t === 'woods') {
    // Stage 04: Misty Pine Woods (fallen logs & pine cover clusters)
    for (let x = 220; x < 4600; x += 420) {
      structures.push({ kind: 'pine', x, h: 160 + (x % 3) * 35 })
    }
    P(340, T1, 340, 'log')
    P(820, T2, 320, 'log')
    P(1340, T1, 360, 'log')
    P(1880, T2, 340, 'log')
    P(2420, T1, 380, 'log')
    P(2980, T2, 320, 'log')
    P(3540, T1, 360, 'log')
    P(4080, T2, 300, 'log')

    ;[520, 1140, 1740, 2320, 2880, 3460, 4140].forEach((x) => addCover(x, 'log'))
    ;[680, 1440, 2060, 2720, 3320, 3960].forEach((x, i) => addProp(x, i % 2 === 0 ? 'crate' : 'barrel'))
    addPad(960, 'healthpack', T2)
    addPad(1520, 'ammo', T1)
    addPad(2580, 'healthpack', T1)
    addPad(3120, 'ammo', T2)
    addPad(4220, 'healthpack', T2)

    encounters.push(
      { id: 1, triggerX: 860, lockMin: 280, lockMax: 1560, enemies: ['desperado', 'desperado', 'bandit', 'sharpshooter', 'dynamiter'] },
      { id: 2, triggerX: 2260, lockMin: 1680, lockMax: 3020, enemies: ['bandit', 'ironclad', 'desperado', 'sharpshooter', 'bandit'] },
      { id: 3, triggerX: 3720, lockMin: 3160, lockMax: 4540, enemies: ['ironclad', 'dynamiter', 'desperado', 'sharpshooter', 'ironclad'] }
    )
  } else if (t === 'gorge') {
    // Stage 05: Red Rock Gorge (narrow tactical choke points & towering rock pillars)
    for (let x = 440; x < 4500; x += 640) {
      structures.push({ kind: 'pillar', x })
      P(x - 100, T1, 220, 'bridge')
      P(x + 160, T2, 260, 'bridge')
    }
    ;[360, 960, 1600, 2240, 2880, 3520, 4160].forEach((x) => addCover(x, 'boulder'))
    ;[620, 1260, 1900, 2540, 3180, 3820, 4460].forEach((x, i) => addProp(x, i % 2 === 0 ? 'barrel' : 'crate'))
    addPad(680, 'healthpack', T2)
    addPad(1640, 'ammo', T1)
    addPad(2620, 'healthpack', T2)
    addPad(3580, 'ammo', T1)
    addPad(4540, 'healthpack', T2)

    encounters.push(
      { id: 1, triggerX: 880, lockMin: 280, lockMax: 1620, enemies: ['bandit', 'sharpshooter', 'ironclad', 'desperado', 'dynamiter'] },
      { id: 2, triggerX: 2320, lockMin: 1740, lockMax: 3120, enemies: ['ironclad', 'dynamiter', 'bandit', 'sharpshooter', 'ironclad'] },
      { id: 3, triggerX: 3840, lockMin: 3260, lockMax: 4680, enemies: ['sharpshooter', 'ironclad', 'dynamiter', 'bandit', 'desperado', 'ironclad'] }
    )
  } else if (t === 'storm') {
    // Stage 06: Stormy Mesa (weathered metal/wood shelters & rain/lightning)
    for (let x = 280; x < 4500; x += 740) {
      structures.push({ kind: 'shelter', x })
      P(x, T1, 260, 'scaffold')
      P(x + 280, T2, 280, 'bridge')
      P(x + 340, T3, 160, 'crown')
    }
    ;[460, 1180, 1920, 2660, 3400, 4140].forEach((x) => addCover(x, 'iron'))
    ;[660, 1380, 2120, 2860, 3600, 4340].forEach((x, i) => addProp(x, i % 2 === 0 ? 'barrel' : 'crate'))
    addPad(700, 'healthpack', T2)
    addPad(1780, 'ammo', T1)
    addPad(2900, 'healthpack', T2)
    addPad(3980, 'ammo', T1)
    addPad(4480, 'healthpack', T2)

    encounters.push(
      { id: 1, triggerX: 900, lockMin: 280, lockMax: 1640, enemies: ['desperado', 'bandit', 'ironclad', 'dynamiter', 'sharpshooter'] },
      { id: 2, triggerX: 2380, lockMin: 1780, lockMax: 3180, enemies: ['ironclad', 'sharpshooter', 'dynamiter', 'bandit', 'ironclad'] },
      { id: 3, triggerX: 3920, lockMin: 3320, lockMax: 4720, enemies: ['ironclad', 'dynamiter', 'sharpshooter', 'desperado', 'ironclad', 'bandit'] }
    )
  } else if (t === 'mining') {
    // Stage 07: Abandoned Mining Town (twilight rail tracks, mine carts & town square lanes)
    for (let x = 260; x < 4700; x += 780) {
      structures.push({ kind: 'mineshaft', x: x + 120, w: 240 })
      P(x, T1, 420, 'scaffold')
      P(x + 180, T2, 320, 'scaffold')
    }
    ;[520, 1260, 2000, 2740, 3480, 4220].forEach((x) => addCover(x, 'wood'))
    ;[680, 1440, 2180, 2940, 3680, 4460].forEach((x, i) => addProp(x, i % 2 === 0 ? 'barrel' : 'crate'))
    addPad(600, 'healthpack', T1)
    addPad(1640, 'ammo')
    addPad(2140, 'healthpack', T2)
    addPad(3160, 'ammo')
    addPad(3700, 'healthpack', T1)
    addPad(4620, 'ammo')

    encounters.push(
      { id: 1, triggerX: 940, lockMin: 300, lockMax: 1680, enemies: ['desperado', 'dynamiter', 'ironclad', 'bandit', 'sharpshooter'] },
      { id: 2, triggerX: 2460, lockMin: 1840, lockMax: 3260, enemies: ['ironclad', 'bandit', 'sharpshooter', 'ironclad', 'dynamiter'] },
      { id: 3, triggerX: 4020, lockMin: 3400, lockMax: 4860, enemies: ['ironclad', 'desperado', 'dynamiter', 'ironclad', 'sharpshooter', 'bandit'] }
    )
  } else if (t === 'frost') {
    // Stage 08: Frostbite Ridge (icy-blue snowfield, frosted rocks & crisp cover)
    P(280, T1, 320, 'frost')
    P(740, T2, 360, 'frost')
    P(1260, T1, 300, 'frost')
    P(1720, T2, 400, 'frost')
    P(1840, T3, 180, 'frost')
    P(2300, T1, 340, 'frost')
    P(2800, T2, 380, 'frost')
    P(3340, T1, 320, 'frost')
    P(3820, T2, 380, 'frost')
    P(4360, T1, 340, 'frost')

    ;[480, 1080, 1640, 2200, 2740, 3280, 3820, 4440].forEach((x) => addCover(x, 'frost'))
    ;[640, 1420, 2040, 2940, 3540, 4220].forEach((x, i) => addProp(x, i % 2 === 0 ? 'barrel' : 'crate'))
    addPad(900, 'healthpack', T2)
    addPad(1420, 'ammo', T1)
    addPad(2460, 'healthpack', T1)
    addPad(2980, 'ammo', T2)
    addPad(4000, 'healthpack', T2)
    addPad(4520, 'ammo', T1)

    encounters.push(
      { id: 1, triggerX: 940, lockMin: 280, lockMax: 1680, enemies: ['sharpshooter', 'bandit', 'ironclad', 'desperado', 'dynamiter'] },
      { id: 2, triggerX: 2480, lockMin: 1840, lockMax: 3280, enemies: ['ironclad', 'sharpshooter', 'dynamiter', 'ironclad', 'bandit'] },
      { id: 3, triggerX: 4040, lockMin: 3420, lockMax: 4880, enemies: ['ironclad', 'sharpshooter', 'dynamiter', 'desperado', 'ironclad', 'sharpshooter'] }
    )
  } else if (t === 'caldera') {
    // Stage 09: Obsidian Caldera (volcanic night, lava glow & jagged obsidian spires)
    for (let x = 320; x < 4700; x += 680) {
      structures.push({ kind: 'obsidian', x: x + 100 })
      P(x, T1, 300, 'obsidian')
      P(x + 240, T2, 280, 'obsidian')
    }
    ;[460, 1140, 1820, 2500, 3180, 3860, 4540].forEach((x) => addCover(x, 'obsidian'))
    ;[660, 1340, 2020, 2700, 3380, 4060, 4740].forEach((x, i) => addProp(x, i % 2 === 0 ? 'barrel' : 'crate'))
    addPad(700, 'healthpack', T2)
    addPad(1720, 'ammo', T1)
    addPad(2740, 'healthpack', T2)
    addPad(3760, 'ammo', T1)
    addPad(4680, 'healthpack', T2)

    encounters.push(
      { id: 1, triggerX: 960, lockMin: 280, lockMax: 1720, enemies: ['ironclad', 'dynamiter', 'sharpshooter', 'desperado', 'bandit', 'ironclad'] },
      { id: 2, triggerX: 2540, lockMin: 1880, lockMax: 3340, enemies: ['ironclad', 'sharpshooter', 'dynamiter', 'ironclad', 'bandit', 'desperado'] },
      { id: 3, triggerX: 4120, lockMin: 3480, lockMax: 4960, enemies: ['ironclad', 'dynamiter', 'sharpshooter', 'ironclad', 'dynamiter', 'bandit'] }
    )
  } else {
    // Stage 10: Dynamite Fortress (Final Showdown · Blood Moon Night + central bunker + Marshal Vance Blackwood)
    for (let x = 280; x < 3400; x += 820) {
      structures.push({ kind: 'fortwall', x, w: 320 })
      P(x, T1, 360, 'scaffold')
      P(x + 80, T2, 240, 'crown')
    }
    // Fortified central bunker & Boss courtyard (3600..5080)
    structures.push({ kind: 'fortwall', x: 4040, w: 360 })
    P(3640, T1, 260, 'scaffold')
    P(4020, T2, 400, 'crown')
    P(4540, T1, 260, 'scaffold')

    ;[520, 1340, 2180, 3020, 3860, 4220, 4560].forEach((x) => addCover(x, 'iron'))
    ;[740, 1220, 1680, 2380, 2880, 3740, 4180, 4660].forEach((x, i) => addProp(x, i % 2 === 0 ? 'barrel' : 'crate'))
    addPad(540, 'healthpack', T1)
    addPad(1720, 'ammo')
    addPad(2360, 'healthpack', T2)
    addPad(3380, 'ammo')
    addPad(3760, 'healthpack', T1)
    addPad(4220, 'healthpack', T2)
    addPad(4660, 'ammo', T1)

    encounters.push(
      { id: 1, triggerX: 880, lockMin: 260, lockMax: 1560, enemies: ['desperado', 'bandit', 'ironclad', 'sharpshooter', 'dynamiter'] },
      { id: 2, triggerX: 2320, lockMin: 1680, lockMax: 3060, enemies: ['ironclad', 'dynamiter', 'ironclad', 'sharpshooter', 'bandit', 'desperado'] },
      { id: 3, triggerX: 3820, lockMin: 3560, lockMax: 5060, enemies: ['boss', 'desperado', 'bandit'], isBoss: true }
    )
  }

  // Stretch stage coordinates across the spacious 6400-7400px arena width
  const sx = meta.width / 5000
  for (const p of platforms) {
    p.x = Math.round(p.x * sx)
    p.w = Math.round(p.w * Math.min(1.28, sx))
  }
  for (const s of structures) {
    s.x = Math.round(s.x * sx)
    if (s.w) s.w = Math.round(s.w * Math.min(1.25, sx))
  }
  for (const c of covers) {
    c.x = Math.round(c.x * sx)
  }
  for (const pr of props) {
    pr.x = Math.round(pr.x * sx)
  }
  for (const sp of supplyPads) {
    sp.x = Math.round(sp.x * sx)
  }
  for (const enc of encounters) {
    enc.triggerX = Math.round(enc.triggerX * sx)
    enc.lockMin = Math.round(enc.lockMin * sx)
    enc.lockMax = Math.min(meta.width - 40, Math.round(enc.lockMax * sx))
  }

  // Ensure every stage (01-10) has escalating squads & culminates in a Stage-End Boss Fight
  if (encounters.length > 0) {
    if (stageId >= 3) encounters[0].enemies.push('bandit')
    if (stageId >= 5 && encounters[1]) encounters[1].enemies.push('ironclad')
    if (stageId >= 7 && encounters[1]) encounters[1].enemies.push('sharpshooter')

    const last = encounters[encounters.length - 1]
    last.isBoss = true
    if (!last.enemies.includes('boss')) {
      last.enemies = stageId >= 6
        ? ['boss', 'desperado', 'bandit', 'sharpshooter']
        : ['boss', 'desperado', 'bandit']
    }
  }

  return { meta, platforms, structures, covers, props, encounters, supplyPads }
}
