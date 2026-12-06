const SNOWFLAKES = [
  { id: 1, left: "4%", size: 10, duration: "13s", delay: "-2s", sway: "18px", opacity: 0.55 },
  { id: 2, left: "9%", size: 14, duration: "17s", delay: "-8s", sway: "-22px", opacity: 0.45 },
  { id: 3, left: "14%", size: 8, duration: "12s", delay: "-5s", sway: "14px", opacity: 0.5 },
  { id: 4, left: "19%", size: 16, duration: "19s", delay: "-11s", sway: "-16px", opacity: 0.35 },
  { id: 5, left: "24%", size: 9, duration: "14s", delay: "-3s", sway: "20px", opacity: 0.5 },
  { id: 6, left: "29%", size: 12, duration: "16s", delay: "-9s", sway: "-18px", opacity: 0.4 },
  { id: 7, left: "35%", size: 10, duration: "15s", delay: "-1s", sway: "16px", opacity: 0.45 },
  { id: 8, left: "41%", size: 15, duration: "20s", delay: "-13s", sway: "-20px", opacity: 0.35 },
  { id: 9, left: "46%", size: 8, duration: "11s", delay: "-6s", sway: "12px", opacity: 0.55 },
  { id: 10, left: "52%", size: 13, duration: "18s", delay: "-4s", sway: "-15px", opacity: 0.4 },
  { id: 11, left: "58%", size: 9, duration: "13.5s", delay: "-10s", sway: "22px", opacity: 0.5 },
  { id: 12, left: "63%", size: 14, duration: "16.5s", delay: "-7s", sway: "-19px", opacity: 0.4 },
  { id: 13, left: "69%", size: 11, duration: "14.5s", delay: "-12s", sway: "15px", opacity: 0.45 },
  { id: 14, left: "74%", size: 16, duration: "21s", delay: "-5s", sway: "-24px", opacity: 0.35 },
  { id: 15, left: "80%", size: 9, duration: "12.5s", delay: "-9s", sway: "17px", opacity: 0.5 },
  { id: 16, left: "85%", size: 13, duration: "17.5s", delay: "-3s", sway: "-16px", opacity: 0.45 },
  { id: 17, left: "91%", size: 10, duration: "15.5s", delay: "-14s", sway: "19px", opacity: 0.5 },
  { id: 18, left: "96%", size: 14, duration: "18.5s", delay: "-6s", sway: "-21px", opacity: 0.4 },
]

function PineCornerLeft() {
  return (
    <svg
      viewBox="0 0 260 220"
      fill="none"
      className="hidden md:block absolute -top-2 -left-2 w-48 lg:w-64 opacity-85"
    >
      {/* Pine needles */}
      <path
        d="M-10 25 Q45 40 95 20 M-10 45 Q55 70 120 45 M-5 70 Q50 100 105 90 M15 0 Q35 60 18 125"
        stroke="#1B4332"
        strokeWidth="4"
        strokeLinecap="round"
        opacity="0.7"
      />
      <path
        d="M15 28 L35 12 M30 33 L52 16 M48 34 L72 18 M68 30 L90 12 M22 50 L46 38 M44 58 L70 46 M68 58 L95 45 M90 52 L114 38 M15 76 L42 70 M38 86 L68 82 M65 92 L92 86"
        stroke="#2D6A4F"
        strokeWidth="2.5"
        strokeLinecap="round"
        opacity="0.65"
      />
      {/* Holly berries */}
      <circle cx="48" cy="48" r="5" fill="#F95738" />
      <circle cx="58" cy="54" r="4.5" fill="#E63946" />
      <circle cx="44" cy="58" r="4" fill="#F95738" />
      <circle cx="96" cy="44" r="4" fill="#F95738" />
      <circle cx="104" cy="50" r="3.5" fill="#E63946" />

      {/* Hanging gold & red ornaments */}
      <g className="xmas-ornament-sway">
        <line x1="78" y1="35" x2="78" y2="96" stroke="#083D77" strokeOpacity="0.35" strokeWidth="1.5" />
        <rect x="73" y="94" width="10" height="5" rx="1.5" fill="#F4D35E" />
        <circle cx="78" cy="113" r="15" fill="#F95738" />
        <circle cx="73" cy="108" r="4" fill="#ffffff" opacity="0.35" />
      </g>

      <g className="xmas-ornament-sway" style={{ animationDelay: "-2.2s" }}>
        <line x1="34" y1="78" x2="34" y2="132" stroke="#083D77" strokeOpacity="0.35" strokeWidth="1.5" />
        <rect x="30" y="130" width="8" height="4" rx="1" fill="#083D77" opacity="0.7" />
        <circle cx="34" cy="145" r="12" fill="#F4D35E" />
        <circle cx="30" cy="141" r="3" fill="#ffffff" opacity="0.45" />
      </g>
    </svg>
  )
}

function PineCornerRight() {
  return (
    <svg
      viewBox="0 0 260 220"
      fill="none"
      className="hidden md:block absolute -top-2 -right-2 w-48 lg:w-64 opacity-85 scale-x-[-1]"
    >
      {/* Pine needles */}
      <path
        d="M-10 25 Q45 40 95 20 M-10 45 Q55 70 120 45 M-5 70 Q50 100 105 90 M15 0 Q35 60 18 125"
        stroke="#1B4332"
        strokeWidth="4"
        strokeLinecap="round"
        opacity="0.7"
      />
      <path
        d="M15 28 L35 12 M30 33 L52 16 M48 34 L72 18 M68 30 L90 12 M22 50 L46 38 M44 58 L70 46 M68 58 L95 45 M90 52 L114 38 M15 76 L42 70 M38 86 L68 82 M65 92 L92 86"
        stroke="#2D6A4F"
        strokeWidth="2.5"
        strokeLinecap="round"
        opacity="0.65"
      />
      {/* Holly berries */}
      <circle cx="52" cy="46" r="5" fill="#F95738" />
      <circle cx="62" cy="52" r="4.5" fill="#E63946" />
      <circle cx="48" cy="56" r="4" fill="#F95738" />

      {/* Hanging ornaments */}
      <g className="xmas-ornament-sway" style={{ animationDelay: "-1.4s" }}>
        <line x1="82" y1="32" x2="82" y2="88" stroke="#083D77" strokeOpacity="0.35" strokeWidth="1.5" />
        <rect x="77" y="86" width="10" height="5" rx="1.5" fill="#F4D35E" />
        <circle cx="82" cy="105" r="14" fill="#2D6A4F" />
        <circle cx="77" cy="100" r="3.5" fill="#ffffff" opacity="0.3" />
      </g>

      <g className="xmas-ornament-sway" style={{ animationDelay: "-3.6s" }}>
        <line x1="40" y1="74" x2="40" y2="122" stroke="#083D77" strokeOpacity="0.35" strokeWidth="1.5" />
        <rect x="36" y="120" width="8" height="4" rx="1" fill="#F4D35E" />
        <circle cx="40" cy="135" r="11" fill="#F95738" />
        <circle cx="36" cy="131" r="3" fill="#ffffff" opacity="0.35" />
      </g>
    </svg>
  )
}

export default function ChristmasBackground() {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none overflow-hidden z-0 select-none"
    >
      {/* Warm festive ambient glows blending with #EBEBD3 */}
      <div
        className="absolute -top-32 -left-24 w-[460px] h-[460px] rounded-full blur-3xl opacity-30"
        style={{ background: "radial-gradient(circle, #2D6A4F 0%, transparent 70%)" }}
      />
      <div
        className="absolute -top-24 -right-24 w-[420px] h-[420px] rounded-full blur-3xl opacity-30"
        style={{ background: "radial-gradient(circle, #F95738 0%, transparent 70%)" }}
      />
      <div
        className="absolute top-1/3 left-1/2 -translate-x-1/2 w-[640px] h-[420px] rounded-full blur-3xl opacity-25"
        style={{ background: "radial-gradient(circle, #F4D35E 0%, transparent 72%)" }}
      />
      <div
        className="absolute -bottom-32 left-1/4 w-[480px] h-[360px] rounded-full blur-3xl opacity-20"
        style={{ background: "radial-gradient(circle, #2D6A4F 0%, transparent 72%)" }}
      />

      {/* Subtle repeating Christmas motif pattern (snowflakes, stars, pine sprigs) */}
      <svg className="absolute inset-0 w-full h-full opacity-[0.07]" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern id="xmas-motif" width="160" height="160" patternUnits="userSpaceOnUse">
            {/* Minimal snowflake */}
            <g stroke="#083D77" strokeWidth="1.4" strokeLinecap="round">
              <line x1="36" y1="22" x2="36" y2="46" />
              <line x1="24" y1="34" x2="48" y2="34" />
              <line x1="27.5" y1="25.5" x2="44.5" y2="42.5" />
              <line x1="44.5" y1="25.5" x2="27.5" y2="42.5" />
            </g>
            {/* 4-point star */}
            <path
              d="M118 28 L121 35 L128 38 L121 41 L118 48 L115 41 L108 38 L115 35 Z"
              fill="#F95738"
            />
            {/* Tiny pine tree */}
            <path
              d="M120 100 L108 118 H115 L105 132 H135 L125 118 H132 Z"
              fill="#1B4332"
            />
            <rect x="118" y="132" width="4" height="6" fill="#083D77" />
            {/* Holly berry cluster */}
            <circle cx="42" cy="116" r="3.2" fill="#F95738" />
            <circle cx="49" cy="120" r="3.2" fill="#F95738" />
            <circle cx="44" cy="124" r="3" fill="#F95738" />
            {/* Small gold dot */}
            <circle cx="80" cy="76" r="2.2" fill="#EE964B" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#xmas-motif)" />
      </svg>

      {/* Top corner pine & hanging ornament accents */}
      <PineCornerLeft />
      <PineCornerRight />

      {/* Subtle snowy hills silhouette along the very bottom */}
      <svg
        viewBox="0 0 1440 120"
        preserveAspectRatio="none"
        className="absolute bottom-0 left-0 w-full h-20 sm:h-28 opacity-45"
      >
        <path
          d="M0 78 Q240 30 520 68 T1040 58 T1440 72 L1440 120 L0 120 Z"
          fill="#ffffff"
          opacity="0.65"
        />
        <path
          d="M0 95 Q360 55 720 88 T1440 82 L1440 120 L0 120 Z"
          fill="#ffffff"
          opacity="0.85"
        />
      </svg>

      {/* Gentle falling snowflakes */}
      {SNOWFLAKES.map((flake) => (
        <span
          key={flake.id}
          className="xmas-snowflake absolute top-0 text-white drop-shadow-[0_1px_2px_rgba(8,61,119,0.18)]"
          style={{
            left: flake.left,
            width: `${flake.size}px`,
            height: `${flake.size}px`,
            opacity: flake.opacity,
            "--snow-duration": flake.duration,
            "--snow-delay": flake.delay,
            "--snow-sway": flake.sway,
          }}
        >
          <svg viewBox="0 0 24 24" fill="none" className="w-full h-full">
            <path
              d="M12 2v20M2 12h20M4.93 4.93l14.14 14.14M19.07 4.93L4.93 19.07"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            />
            <circle cx="12" cy="12" r="2.2" fill="currentColor" />
          </svg>
        </span>
      ))}
    </div>
  )
}
