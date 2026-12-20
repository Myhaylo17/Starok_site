/** Статичний ізометричний болт — fallback без WebGL / при reduced motion. */
export function StaticBolt() {
  const threads = Array.from({ length: 16 }, (_, i) => i)
  return (
    <div className="absolute inset-0 flex items-center justify-center" aria-hidden="true">
      <svg viewBox="0 0 400 520" className="h-[78%] w-auto -rotate-[22deg] drop-shadow-[0_30px_30px_rgba(26,29,32,0.25)]">
        <defs>
          <linearGradient id="sb-steel" x1="0" x2="1">
            <stop offset="0" stopColor="#7c8790" />
            <stop offset="0.35" stopColor="#f1f4f6" />
            <stop offset="0.55" stopColor="#b4bec6" />
            <stop offset="1" stopColor="#56606a" />
          </linearGradient>
          <linearGradient id="sb-brass" x1="0" x2="1">
            <stop offset="0" stopColor="#8a6d1f" />
            <stop offset="0.4" stopColor="#e6c868" />
            <stop offset="1" stopColor="#8a6d1f" />
          </linearGradient>
        </defs>
        <path d="M110 40 L290 40 L320 70 L320 120 L80 120 L80 70 Z" fill="url(#sb-steel)" />
        <rect x="70" y="126" width="260" height="16" rx="3" fill="url(#sb-brass)" />
        <rect x="160" y="142" width="80" height="340" fill="url(#sb-steel)" />
        {threads.map((i) => (
          <path key={i} d={`M158 ${222 + i * 16} L242 ${214 + i * 16}`} stroke="#2a2a2a" strokeWidth="3" strokeOpacity="0.55" />
        ))}
        <path d="M160 482 L240 482 L230 500 L170 500 Z" fill="#8f8d88" />
        <path d="M118 360 L282 360 L300 380 L300 420 L100 420 L100 380 Z" fill="url(#sb-steel)" opacity="0.95" />
      </svg>
    </div>
  )
}
