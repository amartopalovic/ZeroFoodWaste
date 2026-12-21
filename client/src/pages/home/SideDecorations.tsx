// The colours here are part of the drawing, so they are not taken from the theme.
// Fruit, leaves and sparks floating on both sides of the headline on desktop, drawn in the
// style of the bag. Each side draws in a 300 × 560 box; x = 0 is the outer edge on the left
// side and the inner edge on the right side.

type FruitProps = {
  // id prefix of the gradients and the blur, one per drawing
  ids: string
  x: number
  y: number
  scale: number
  rotate?: number
  // Further away: smaller, blurred and fainter
  isFar?: boolean
  className?: string
}

function Defs({ ids }: { ids: string }) {
  return (
    <defs>
      <radialGradient id={`${ids}-orange`} cx=".35" cy=".3" r=".8">
        <stop offset="0" stopColor="#ffc299" />
        <stop offset=".4" stopColor="#ff8533" />
        <stop offset="1" stopColor="#cc5200" />
      </radialGradient>
      <radialGradient id={`${ids}-peach`} cx=".35" cy=".3" r=".8">
        <stop offset="0" stopColor="#fff0e5" />
        <stop offset=".45" stopColor="#ffa366" />
        <stop offset="1" stopColor="#ff6600" />
      </radialGradient>
      <filter id={`${ids}-blur`}>
        <feGaussianBlur stdDeviation="3" />
      </filter>
    </defs>
  )
}

function farProps(ids: string, isFar?: boolean) {
  return isFar ? { filter: `url(#${ids}-blur)`, opacity: 0.55 } : {}
}

function Orange({
  ids,
  x,
  y,
  scale,
  rotate = 0,
  isFar,
  className,
}: FruitProps) {
  return (
    <g className={className}>
      <g
        transform={`translate(${x} ${y}) rotate(${rotate}) scale(${scale})`}
        {...farProps(ids, isFar)}
      >
        <circle r="44" fill={`url(#${ids}-orange)`} />
        <path d="M2-42c6-20 24-30 42-30-2 19-17 32-42 30Z" fill="#993d00" />
        <circle cy="-41" r="4" fill="#662900" />
      </g>
    </g>
  )
}

function Peach({ ids, x, y, scale, rotate = 0, isFar, className }: FruitProps) {
  return (
    <g className={className}>
      <g
        transform={`translate(${x} ${y}) rotate(${rotate}) scale(${scale})`}
        {...farProps(ids, isFar)}
      >
        <circle r="36" fill={`url(#${ids}-peach)`} />
        <path
          d="M-3-30q-12 28 2 58"
          fill="none"
          stroke="#ff6600"
          strokeWidth="2.5"
          strokeLinecap="round"
          opacity=".35"
        />
        <path
          d="M0-34q2-12 10-16"
          fill="none"
          stroke="#662900"
          strokeWidth="4"
          strokeLinecap="round"
        />
      </g>
    </g>
  )
}

type LeafProps = {
  x: number
  y: number
  scale: number
  rotate: number
  fill: string
  className?: string
}

function Leaf({ x, y, scale, rotate, fill, className }: LeafProps) {
  return (
    <g className={className}>
      <g
        transform={`translate(${x} ${y}) rotate(${rotate}) scale(${scale})`}
        fill={fill}
      >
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
    </g>
  )
}

const svgClass =
  'hero-figure pointer-events-none absolute top-[calc(var(--title)*-.05)] block h-auto w-[calc(var(--title)*1.35)] max-w-[calc(50%-var(--title)*1.55)] max-desktop:hidden'

const sparkProps = {
  fill: 'none',
  stroke: '#ff6600',
  strokeWidth: 6,
  strokeLinecap: 'round',
} as const

function SideDecorations() {
  return (
    <>
      <svg
        className={`${svgClass} right-[calc(50%+var(--title)*1.55)]`}
        viewBox="0 0 300 560"
        aria-hidden="true"
      >
        <Defs ids="deco-left" />
        <Peach ids="deco-left" x={70} y={80} scale={0.7} isFar />
        <Orange
          ids="deco-left"
          className="hero-float"
          x={180}
          y={200}
          scale={1.35}
          rotate={-14}
        />
        <Leaf
          className="hero-float-slow"
          x={95}
          y={440}
          scale={0.75}
          rotate={-130}
          fill="#cc5200"
        />
        <path
          className="hero-sparks"
          d="M262 330l24-8M258 344l22 14M248 352l6 24"
          {...sparkProps}
        />
        <circle cx="40" cy="280" r="5" fill="#ffa366" opacity=".6" />
        <circle cx="240" cy="50" r="4" fill="#ffc299" opacity=".5" />
        <circle cx="200" cy="520" r="6" fill="#ff8533" opacity=".45" />
      </svg>

      <svg
        className={`${svgClass} left-[calc(50%+var(--title)*1.55)]`}
        viewBox="0 0 300 560"
        aria-hidden="true"
      >
        <Defs ids="deco-right" />
        <Orange
          ids="deco-right"
          x={235}
          y={120}
          scale={0.65}
          rotate={18}
          isFar
        />
        <Leaf
          className="hero-float-slow"
          x={80}
          y={170}
          scale={0.7}
          rotate={35}
          fill="#993d00"
        />
        <Peach
          ids="deco-right"
          className="hero-float"
          x={140}
          y={340}
          scale={1.5}
          rotate={10}
        />
        <path
          className="hero-sparks"
          d="M38 470l-24 8M42 456l-22-14M52 448l-6-24"
          {...sparkProps}
        />
        <circle cx="260" cy="300" r="5" fill="#ffa366" opacity=".6" />
        <circle cx="60" cy="40" r="4" fill="#ffc299" opacity=".5" />
        <circle cx="230" cy="510" r="6" fill="#ff8533" opacity=".45" />
      </svg>
    </>
  )
}

export default SideDecorations
