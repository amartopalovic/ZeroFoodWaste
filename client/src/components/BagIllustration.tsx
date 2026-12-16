// The colours here are part of the drawing, so they are not taken from the theme.
function BagIllustration() {
  return (
    <svg
      className="hero-figure block h-auto w-full"
      viewBox="0 0 648 651"
      role="img"
      aria-label="A paper bag printed with the Zero Food Waste fruit, filled with bread, fruit and a bottle"
    >
      <defs>
        <linearGradient id="front" x2="0" y2="1">
          <stop offset="0" stopColor="#ffe0cc" />
          <stop offset=".12" stopColor="#ffc299" />
          <stop offset="1" stopColor="#ffa366" />
        </linearGradient>
        <linearGradient id="side" x2="0" y2="1">
          <stop offset="0" stopColor="#cc5200" />
          <stop offset="1" stopColor="#993d00" />
        </linearGradient>
        <linearGradient id="inside">
          <stop offset="0" stopColor="#331400" />
          <stop offset="1" stopColor="#662900" />
        </linearGradient>
        <linearGradient id="bread">
          <stop offset="0" stopColor="#ffe0cc" />
          <stop offset=".3" stopColor="#ffc299" />
          <stop offset=".7" stopColor="#ffa366" />
          <stop offset="1" stopColor="#cc5200" />
        </linearGradient>
        <linearGradient id="glass">
          <stop offset="0" stopColor="#993d00" />
          <stop offset=".45" stopColor="#662900" />
          <stop offset="1" stopColor="#331400" />
        </linearGradient>
        <radialGradient id="orange" cx=".35" cy=".3" r=".8">
          <stop offset="0" stopColor="#ffc299" />
          <stop offset=".4" stopColor="#ff8533" />
          <stop offset="1" stopColor="#cc5200" />
        </radialGradient>
        <radialGradient id="peach" cx=".35" cy=".3" r=".8">
          <stop offset="0" stopColor="#fff0e5" />
          <stop offset=".45" stopColor="#ffa366" />
          <stop offset="1" stopColor="#ff6600" />
        </radialGradient>
        <linearGradient id="bounce" x2="0" y2="1">
          <stop offset="0" stopColor="#ffe0cc" stopOpacity="0" />
          <stop offset="1" stopColor="#ffe0cc" stopOpacity=".5" />
        </linearGradient>
        <g id="leaf">
          <path d="M0 0C-24-34-24-84 0-118 24-84 24-34 0 0Z" />
          <path
            d="M0-10V-98"
            fill="none"
            stroke="#ffa366"
            strokeWidth="2"
            strokeLinecap="round"
            opacity=".7"
          />
        </g>
      </defs>

      <ellipse
        cx="335"
        cy="630"
        rx="190"
        ry="12"
        fill="#240e00"
        opacity=".55"
      />

      {/* inside of the bag */}
      <path d="M170 264 228 246 484 240 426 258Z" fill="url(#inside)" />

      {/* leaves */}
      <use
        href="#leaf"
        transform="translate(425 258) rotate(20)"
        fill="#993d00"
      />
      <use
        href="#leaf"
        transform="translate(428 258) rotate(40) scale(.9)"
        fill="#cc5200"
      />
      <use
        href="#leaf"
        transform="translate(430 258) rotate(62) scale(.75)"
        fill="#993d00"
      />

      {/* bottle */}
      <g transform="rotate(-9 236 262)">
        <path
          d="M198 300V214Q198 190 222 180V126H250V180Q274 190 274 214V300Z"
          fill="url(#glass)"
        />
        <path
          d="M206 290V216Q206 198 226 188V132"
          fill="none"
          stroke="#ffa366"
          strokeWidth="5"
          strokeLinecap="round"
          opacity=".7"
        />
        <rect x="217" y="102" width="38" height="26" rx="5" fill="#ffe0cc" />
        <path d="M217 115H255" stroke="#ffc299" strokeWidth="3" />
      </g>

      {/* baguette */}
      <g transform="rotate(28 330 262)">
        <rect
          x="299"
          y="12"
          width="62"
          height="300"
          rx="31"
          fill="url(#bread)"
        />
        <path
          d="M314 78l30-16M314 126l30-16M314 174l30-16M314 222l30-16"
          stroke="#cc5200"
          strokeWidth="12"
          strokeLinecap="round"
          opacity=".55"
        />
        <path
          d="M314 74l30-16M314 122l30-16M314 170l30-16M314 218l30-16"
          stroke="#fff0e5"
          strokeWidth="7"
          strokeLinecap="round"
        />
      </g>

      {/* fruit */}
      <circle cx="384" cy="246" r="36" fill="url(#peach)" />
      <path
        d="M384 212q2-12 10-16"
        fill="none"
        stroke="#662900"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <circle cx="300" cy="238" r="44" fill="url(#orange)" />
      <path d="M302 196c6-20 24-30 42-30-2 19-17 32-42 30Z" fill="#993d00" />
      <circle cx="300" cy="197" r="4" fill="#662900" />

      {/* bag */}
      <path
        d="M426 258.0L434 250.4L443 252.9L451 245.3L459 247.7L467 240.1L476 242.6L484 235.0Z"
        fill="#cc5200"
      />
      <path d="M426 258 484 240 488 606 430 630Z" fill="url(#side)" />
      <path
        d="M455 249 458 618M430 630 458 584 488 606"
        fill="none"
        stroke="#662900"
        strokeWidth="2"
        opacity=".6"
      />
      <path
        d="M484 240 488 606"
        stroke="#ff8533"
        strokeWidth="2.5"
        opacity=".7"
      />
      <path
        d="M170 264.0L178 258.8L186 263.6L194 258.4L202 263.2L210 258.1L218 262.9L226 257.7L234 262.5L242 257.3L250 262.1L258 256.9L266 261.8L274 256.6L282 261.4L290 256.2L298 261.0L306 255.8L314 260.6L322 255.4L330 260.2L338 255.1L346 259.9L354 254.7L362 259.5L370 254.3L378 259.1L386 253.9L394 258.8L402 253.6L410 258.4L418 253.2L426 258.0Z"
        fill="#ffe0cc"
      />
      <path d="M170 264 426 258 430 630 174 632Z" fill="url(#front)" />
      <path d="M173 552 429 548 430 630 174 632Z" fill="url(#bounce)" />
      <path
        d="M174 574 430 570"
        stroke="#ff8533"
        strokeWidth="1.5"
        opacity=".35"
      />
      <path
        d="M426 258 430 630"
        stroke="#fff0e5"
        strokeWidth="2"
        opacity=".6"
      />
      <g transform="translate(300 474) scale(.47)" fill="#240e00">
        <path d="M106-9L106 4L105 24L102 40L98 55L94 67L87 83L77 98L69 108L60 117L50 125L39 131L25 137L17 139L8 141L2 142L-11 141L-23 138L-37 132L-43 129L-50 125L-62 115L-69 108L-73 103L-83 89L-90 75L-98 57L-103 38L-106 20L-106 7L-106-2L-106-16L-105-24L-102-42L-97-59L-90-75L-83-89L-73-103L-66-111L-58-118L-52-123L-43-129L-29-136L-21-138L-11-141L2-142L11-141L19-139L25-137L33-134L41-130L48-126L55-121L63-114L75-101L84-87L92-71L98-55L103-35L105-24L106-13L106-4L106 9L157 12L158 3L157-12L154-33L151-44L149-53L144-64L140-75L135-82L129-92L119-106L113-112L105-120L94-129L85-135L78-139L69-144L59-148L50-152L40-154L30-156L20-158L7-158L-15-158L-25-157L-37-155L-47-152L-59-148L-69-144L-76-140L-88-134L-94-129L-109-116L-117-108L-126-97L-137-80L-144-64L-148-56L-152-42L-155-30L-156-21L-157-9L-158 3L-157 12L-155 27L-154 36L-151 47L-148 56L-143 67L-138 77L-132 87L-128 95L-120 104L-111 114L-103 122L-88 134L-81 138L-69 144L-59 148L-50 152L-32 156L-15 158L12 158L27 157L42 154L54 150L69 144L78 139L94 129L105 120L113 112L119 106L129 92L135 82L142 69L149 53L153 39L155 27L156 18L158 3L157-12Z" />
        <path d="M5-144L5-177L6-205L0-206L-3-176L-5-144Z" />
        <path d="M2-195C-4-238-50-256-91-249C-77-210-38-180 2-195Z" />
        <path d="M4-202C52-191 92-232 103-279C55-279 6-250 4-202Z" />
      </g>

      {/* sparks */}
      <path
        className="hero-sparks"
        d="M122 228L98 217M128 221L113 200M136 218L134 192M538 261L560 248M540 270L566 270M538 279L560 292"
        fill="none"
        stroke="#ff6600"
        strokeWidth="6"
        strokeLinecap="round"
      />
    </svg>
  )
}

export default BagIllustration
