// Shared constants for Dust & Dynamite Campaign (1890s Wild West)
export const VIEW_H = 720
export const GROUND_Y = 656
export const GRAVITY = 0.62
export const MAX_FALL = 16

// Platform tier heights (top surface y)
export const T1 = 542
export const T2 = 428
export const T3 = 314

export const WEAPONS = [
  {
    id: 'revolver', name: 'Six-Shooter Revolver', short: 'SIX-SHOOTER', color: '#e2e2e2',
    dmg: 25, cd: 16, speed: 27, spread: 0.01, pellets: 1, knock: 4, recoil: 4,
    shake: 2, ammoKey: null, life: 66, casing: true, auto: false,
  },
  {
    id: 'repeater', name: 'Lever-Action Repeater', short: 'REPEATER', color: '#c98f4a',
    dmg: 16, cd: 7, speed: 31, spread: 0.035, pellets: 1, knock: 2.5, recoil: 2.5,
    shake: 1.5, ammoKey: 'repeater', life: 66, casing: true, auto: true,
    startAmmo: 85, maxAmmo: 220, pickup: 50,
  },
  {
    id: 'shotgun', name: 'Blunderbuss Shotgun', short: 'SHOTGUN', color: '#b5762f',
    dmg: 10, cd: 46, speed: 25, spread: 0.28, pellets: 9, knock: 10, recoil: 10,
    shake: 7.5, ammoKey: 'shotgun', life: 24, casing: true, auto: false,
    startAmmo: 16, maxAmmo: 40, pickup: 10,
  },
  {
    id: 'coachgun', name: 'Incendiary Coach Gun', short: 'COACH GUN', color: '#ff7a1a',
    dmg: 85, cd: 54, speed: 18, spread: 0.012, pellets: 1, knock: 13, recoil: 12,
    shake: 9, ammoKey: 'coachgun', life: 115, casing: true, auto: false,
    startAmmo: 8, maxAmmo: 22, pickup: 5,
  },
]

export const TONIC_QUIPS = [
  'Smooth as a Kentucky sunrise!',
  'Straight from the apothecary, partner!',
  "That'll put fire in yer veins!",
  'Hot dang, that hit the spot!',
  'Back in the saddle!',
  'Tastes like whiskey & gunpowder!',
  "Doc Holliday's finest elixir!",
  'Locked, cocked, and ready to ride!',
  'Yeehaw! Steady as a hawk!',
  'Now THAT is a frontier tonic!',
  "Ain't dead yet, y'all!",
]

export const BANG_WORDS = ['BANG!', 'POW!', 'CRACK!', 'BLAM!']
export const KICK_WORDS = ['THUD!', 'WHUMP!', 'BOOT!', 'YEE-HAW!']
export const KILL_WORDS = ['DROPPED!', 'LIGHTS OUT!', 'GOODNIGHT!', 'DUSTED!']

export const PROP_SIZES = {
  crate: { w: 40, h: 40 },
  barrel: { w: 34, h: 46 },
}
