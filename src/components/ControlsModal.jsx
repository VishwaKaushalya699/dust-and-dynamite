export default function ControlsModal({ onClose }) {
  const rows = [
    ['Run Left / Right', 'A / D or Arrow Keys'],
    ['Jump & Double-Jump', 'W or Space'],
    ['Drop Down Platform', 'S + Jump'],
    ['Dodge-Roll (i-frames)', 'Shift'],
    ['360° Aim & Shoot', 'Mouse + Left-Click'],
    ['Spurs Boot-Kick (Stun & Knockback)', 'E or Right-Click'],
    ['Quick-Switch Arsenal', '1, 2, 3, 4 or Mouse Wheel'],
    ['Aim & Throw Dynamite', 'Hold & Release G or Q'],
    ['Pause / Settings', 'ESC or P'],
    ['Toggle Fullscreen', 'F'],
  ]

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="wanted-poster rounded-lg max-w-xl w-full p-6">
        <div className="flex items-center justify-between border-b-2 border-[#6e3d1c] pb-3 mb-4">
          <div>
            <div className="text-[10px] tracking-[0.3em] uppercase font-bold text-[#6e3d1c]">
              Gunfighter&apos;s Manual
            </div>
            <h2 className="font-western text-3xl text-[#2a1207] leading-none mt-0.5">CONTROLS</h2>
          </div>
          <button
            onClick={onClose}
            className="font-western text-sm px-3.5 py-1.5 rounded bg-[#4e2a13] text-[#ffe9b8] border-2 border-[#2a1306] cursor-pointer"
          >
            CLOSE
          </button>
        </div>

        <div className="space-y-2 mb-4">
          {rows.map(([action, keys]) => (
            <div
              key={action}
              className="flex items-center justify-between bg-[#e6ca96]/80 border border-[#7a4b26] rounded px-3 py-2 text-xs md:text-sm"
            >
              <span className="font-bold text-[#2a1207]">{action}</span>
              <span className="font-western text-xs px-2.5 py-1 rounded bg-[#2a1509] text-[#ffe08a]">
                {keys}
              </span>
            </div>
          ))}
        </div>

        <div className="text-xs text-[#4a2611] bg-[#d6b379]/70 border border-[#6e3d1c] rounded p-3">
          <strong>Pro Tip:</strong> Boot-kick rushing Bowie Desperados into red TNT barrels, and watch for
          the red sightline glint before a Frontier Sharpshooter fires!
        </div>
      </div>
    </div>
  )
}
