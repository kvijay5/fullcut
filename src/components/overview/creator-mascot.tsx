export function CreatorMascot() {
  return (
    <svg
      viewBox="0 0 180 160"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="h-36 w-40 shrink-0 select-none sm:h-40 sm:w-44"
    >
      {/* Soft pastel desk backdrop */}
      <ellipse cx="90" cy="138" rx="64" ry="12" fill="#EFF6FF" />

      {/* Gentle accent sparkles */}
      <circle cx="30" cy="42" r="6" fill="#FDE047" />
      <circle cx="152" cy="34" r="4.5" fill="#FF6B4A" opacity="0.85" />
      <path
        d="M148 70L151 77L158 80L151 83L148 90L145 83L138 80L145 77L148 70Z"
        fill="#2DD4BF"
      />

      {/* Bear ears */}
      <circle
        cx="58"
        cy="42"
        r="13"
        fill="#FAF9F6"
        stroke="#111111"
        strokeWidth="2.5"
      />
      <circle cx="58" cy="42" r="6" fill="#FDE047" />
      <circle
        cx="114"
        cy="42"
        r="13"
        fill="#FAF9F6"
        stroke="#111111"
        strokeWidth="2.5"
      />
      <circle cx="114" cy="42" r="6" fill="#FDE047" />

      {/* Bear body */}
      <path
        d="M44 132C44 103 60 88 86 88C112 88 128 103 128 132"
        fill="#FFFFFF"
        stroke="#111111"
        strokeWidth="2.5"
        strokeLinecap="round"
      />

      {/* Cozy collar / sweater accent */}
      <path
        d="M62 93C70 101 102 101 110 93"
        stroke="#FF6B4A"
        strokeWidth="3"
        strokeLinecap="round"
      />

      {/* Bear head */}
      <ellipse
        cx="86"
        cy="66"
        rx="34"
        ry="29"
        fill="#FFFFFF"
        stroke="#111111"
        strokeWidth="2.5"
      />

      {/* Rosy cheeks */}
      <ellipse cx="64" cy="72" rx="5" ry="3" fill="#FF6B4A" opacity="0.35" />
      <ellipse cx="108" cy="72" rx="5" ry="3" fill="#FF6B4A" opacity="0.35" />

      {/* Calm eyes */}
      <circle cx="72" cy="63" r="2.6" fill="#111111" />
      <circle cx="100" cy="63" r="2.6" fill="#111111" />

      {/* Snout & calm smile */}
      <ellipse cx="86" cy="73" rx="10" ry="7.5" fill="#FAF9F6" />
      <ellipse cx="86" cy="70" rx="3.8" ry="2.6" fill="#111111" />
      <path
        d="M81 76C83 78.5 89 78.5 91 76"
        stroke="#111111"
        strokeWidth="2"
        strokeLinecap="round"
      />

      {/* Warm steam lines */}
      <path
        d="M116 88C114 83 118 79 116 74"
        stroke="#94A3B8"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M124 88C122 83 126 79 124 74"
        stroke="#94A3B8"
        strokeWidth="2"
        strokeLinecap="round"
      />

      {/* Blue coffee mug */}
      <path
        d="M129 102H134C137.3 102 140 104.7 140 108V113C140 116.3 137.3 119 134 119H129"
        stroke="#2563EB"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <rect
        x="105"
        y="97"
        width="25"
        height="27"
        rx="6"
        fill="#3B82F6"
        stroke="#111111"
        strokeWidth="2.5"
      />
      <rect x="111" y="103" width="13" height="4" rx="2" fill="#EFF6FF" />

      {/* Bear paw holding mug */}
      <ellipse
        cx="104"
        cy="112"
        rx="8"
        ry="6.5"
        fill="#FFFFFF"
        stroke="#111111"
        strokeWidth="2.5"
      />
    </svg>
  );
}
