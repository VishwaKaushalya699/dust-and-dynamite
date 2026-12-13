export const SETTINGS_KEY = 'dust_dynamite_settings'

export const DIFFICULTIES = {
  greenhorn: {
    id: 'greenhorn',
    label: 'Greenhorn',
    tag: 'Easy',
    hpMult: 0.75,
    dmgMult: 0.75,
    cdMult: 1.25, // slower enemy reaction
    speedMult: 0.9,
    dropBonus: 0.35, // +35% drop chance
    tonicWeight: 0.45,
    bountyMult: 0.8,
    summary: '0.75x enemy HP & damage, slower reaction, +35% Tonic/ammo drops, 0.8x Bounty.',
  },
  outlaw: {
    id: 'outlaw',
    label: 'Outlaw',
    tag: 'Normal',
    hpMult: 1.0,
    dmgMult: 1.0,
    cdMult: 1.0,
    speedMult: 1.0,
    dropBonus: 0,
    tonicWeight: 0.35,
    bountyMult: 1.0,
    summary: '1.0x balanced outlaw HP, damage, drops, and standard 1.0x Bounty.',
  },
  deadeye: {
    id: 'deadeye',
    label: 'Deadeye',
    tag: 'Hard',
    hpMult: 1.35,
    dmgMult: 1.5,
    cdMult: 0.75, // faster sharpshooter lock-on & firing
    speedMult: 1.15, // aggressive outlaw rushes
    dropBonus: -0.1,
    tonicWeight: 0.2, // scarcer Tonic drops
    bountyMult: 1.5,
    summary: '1.35x enemy HP, 1.5x damage, faster sharpshooters & rushes, scarcer Tonics, 1.5x Bounty.',
  },
}

export const DEFAULT_SETTINGS = {
  brightness: 100,
  difficulty: 'outlaw',
  sfxVolume: 90,
  bgmVolume: 55,
  muted: false,
  screenShake: true,
}

export function loadSettings() {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY)
    if (raw) {
      const p = JSON.parse(raw)
      return {
        brightness: Math.max(50, Math.min(150, Number(p.brightness ?? 100))),
        difficulty: DIFFICULTIES[p.difficulty] ? p.difficulty : 'outlaw',
        sfxVolume: Math.max(0, Math.min(100, Number(p.sfxVolume ?? 90))),
        bgmVolume: Math.max(0, Math.min(100, Number(p.bgmVolume ?? 55))),
        muted: Boolean(p.muted),
        screenShake: p.screenShake !== false,
      }
    }
  } catch {
    // ignore corrupt storage
  }
  return { ...DEFAULT_SETTINGS }
}

export function saveSettings(s) {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(s))
  } catch {
    // ignore
  }
}
