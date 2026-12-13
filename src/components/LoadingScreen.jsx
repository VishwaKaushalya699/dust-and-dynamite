import { useEffect, useState } from 'react'

const TIPS = [
  'Kick enemies with [E] or Right-Click into red TNT barrels for massive chain explosions.',
  'Use [Shift] Dodge-Roll to evade Frontier Sharpshooter sightlines and dynamite blasts.',
  'Press [S] + [Jump] to drop through wooden balconies, catwalks, and train roofs.',
  'Hold [G] or [Q] to aim your dynamite arc before releasing for precision ambushes.',
  'Shoot wooden supply crates to uncover Frontier Tonic bottles and heavy ammo.',
  'The Incendiary Coach Gun [4] leaves burning magnesium flames that roast pursuing outlaws.',
]

export default function LoadingScreen({ title, subtitle, progress }) {
  const [tipIdx, setTipIdx] = useState(() => Math.floor(Math.random() * TIPS.length))

  useEffect(() => {
    const id = setInterval(() => {
      setTipIdx((i) => (i + 1) % TIPS.length)
    }, 1800)
    return () => clearInterval(id)
  }, [])

  return (
    <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-[radial-gradient(circle_at_50%_35%,#63130f_0%,#240807_62%,#0d0404_100%)] text-[#f7dfb0] p-6 select-none">
      {/* Decorative Sunset Horizon Band */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-36 bg-gradient-to-t from-black/80 to-transparent" />

      <div className="relative z-10 max-w-xl w-full flex flex-col items-center text-center">
        {/* Spinning 6-Shooter Revolver Cylinder SVG */}
        <div className="mb-5 relative">
          <svg
            viewBox="0 0 100 100"
            className="w-24 h-24 animate-[spin_2.2s_linear_infinite] drop-shadow-[0_0_18px_rgba(232,163,60,0.45)]"
            aria-hidden="true"
          >
            <circle cx="50" cy="50" r="44" fill="#2a160c" stroke="#e6a945" strokeWidth="4" />
            <circle cx="50" cy="50" r="38" fill="#180b06" stroke="#8f5c23" strokeWidth="2" />
            {[0, 60, 120, 180, 240, 300].map((deg) => {
              const rad = (deg * Math.PI) / 180
              const cx = 50 + Math.cos(rad) * 24
              const cy = 50 + Math.sin(rad) * 24
              return (
                <g key={deg}>
                  <circle cx={cx} cy={cy} r="9.5" fill="#0d0503" stroke="#d99a38" strokeWidth="2" />
                  <circle cx={cx} cy={cy} r="4.5" fill="#e6b24c" />
                </g>
              )
            })}
            <circle cx="50" cy="50" r="8" fill="#d99a38" stroke="#140804" strokeWidth="2" />
          </svg>
        </div>

        <div className="text-xs tracking-[0.35em] uppercase text-[#e8a346] font-bold mb-1">
          Saddling Up...
        </div>
        <h2 className="font-western text-3xl md:text-4xl text-[#ffe3a3] drop-shadow mb-1">
          {title}
        </h2>
        <div className="text-sm text-[#d9a86c] mb-6">{subtitle}</div>

        {/* Distressed Crimson-and-Gold Loading Bar */}
        <div className="w-full max-w-md mb-2">
          <div className="h-5 w-full bg-[#120605] border-2 border-[#c98932] rounded-sm p-0.5 shadow-[inset_0_0_10px_rgba(0,0,0,0.85)]">
            <div
              className="h-full transition-all duration-75 rounded-[1px]"
              style={{
                width: `${Math.min(100, Math.max(0, progress))}%`,
                background: 'linear-gradient(90deg, #8f1612 0%, #c92b1e 55%, #f0b248 100%)',
              }}
            />
          </div>
          <div className="flex justify-between text-xs font-bold text-[#e6b973] mt-1.5">
            <span>LOADING FRONTIER</span>
            <span>{Math.round(progress)}%</span>
          </div>
        </div>

        {/* Rotating Gameplay Tip */}
        <div className="mt-6 bg-black/50 border border-[#8f5b22] rounded px-4 py-3 max-w-md w-full">
          <div className="text-[10px] tracking-[0.25em] uppercase text-[#e6a945] font-bold mb-1">
            Gunslinger&apos;s Tip
          </div>
          <p className="text-xs md:text-sm text-[#f5dfb3] leading-snug">
            {TIPS[tipIdx]}
          </p>
        </div>
      </div>
    </div>
  )
}
