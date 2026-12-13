import { ARENA_H, ARENA_W } from '../arena/arenaData.js'

export default function RadarMiniMap({ radar }) {
  if (!radar) return null
  const size = 132
  const sx = size / ARENA_W
  const sy = size / ARENA_H

  return (
    <div
      className="relative rounded-full border-3 border-[#d99a38] bg-[#140a06]/85 shadow-[0_0_20px_rgba(0,0,0,0.8)] overflow-hidden"
      style={{ width: size, height: size }}
      title="Deadwood Canyon Radar"
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        {/* Subtle crosshairs */}
        <line x1={size / 2} y1={0} x2={size / 2} y2={size} stroke="rgba(217,154,56,0.18)" strokeWidth="1" />
        <line x1={0} y1={size / 2} x2={size} y2={size / 2} stroke="rgba(217,154,56,0.18)" strokeWidth="1" />

        {/* Terrain Platforms */}
        {radar.platforms?.map((p, i) => (
          <rect
            key={i}
            x={p.x * sx}
            y={p.y * sy}
            width={Math.max(2, p.w * sx)}
            height={2}
            fill="rgba(214, 164, 114, 0.55)"
          />
        ))}

        {/* Floor Weapon Crates */}
        {radar.drops?.map((d, i) => (
          <rect
            key={i}
            x={d.x * sx - 1.5}
            y={d.y * sy - 1.5}
            width={3}
            height={3}
            fill="#ffe066"
          />
        ))}

        {/* Health Packets */}
        {radar.healthPacks?.map((h, i) => (
          <circle
            key={`hp-${i}`}
            cx={h.x * sx}
            cy={h.y * sy}
            r={2.5}
            fill="#69db7c"
            stroke="#140805"
            strokeWidth="0.6"
          />
        ))}

        {/* Player Blips */}
        {radar.players?.map((pl) => (
          <circle
            key={pl.id}
            cx={pl.x * sx}
            cy={pl.y * sy}
            r={pl.isMe ? 3.5 : 2.6}
            fill={pl.isMe ? '#51cf66' : '#ff5c40'}
            stroke="#140805"
            strokeWidth="0.8"
          />
        ))}
      </svg>
    </div>
  )
}
