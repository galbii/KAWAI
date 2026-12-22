import type { CSSProperties } from 'react'
import { cn } from '@/lib/utils'
import './unwrap-joy.css'

/**
 * Direction C "Holiday recital" decoration: snow, the ribbon bow, the gift tag
 * and the stage string lights. Everything here is aria-hidden decoration except
 * the gift tag, whose text stays in the DOM as ordinary readable text.
 */

/* ------------------------------------------------------------------ snow */

interface Flake {
  left: number
  size: number
  duration: number
  delay: number
  drift: number
  opacity: number
}

/**
 * A fixed field of flakes from a seeded generator. Never Math.random in render:
 * the server and client HTML must match or React throws a hydration error.
 */
const FLAKES: Flake[] = (() => {
  let seed = 20261222
  const next = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296
    return seed / 4294967296
  }
  return Array.from({ length: 26 }, () => ({
    left: Math.round(next() * 1000) / 10,
    size: 2 + Math.round(next() * 3),
    duration: 11 + Math.round(next() * 12),
    delay: -Math.round(next() * 22),
    drift: Math.round((next() - 0.5) * 80),
    opacity: 0.35 + Math.round(next() * 45) / 100,
  }))
})()

export function Snowfall({ className }: { className?: string }) {
  return (
    <div aria-hidden="true" className={cn('uj-snow motion-reduce:hidden', className)}>
      {FLAKES.map((f, i) => (
        <span
          key={i}
          className="uj-flake"
          style={
            {
              left: `${f.left}%`,
              width: f.size,
              height: f.size,
              animationDuration: `${f.duration}s`,
              animationDelay: `${f.delay}s`,
              '--uj-drift': `${f.drift}px`,
              '--uj-flake-opacity': f.opacity,
            } as CSSProperties
          }
        />
      ))}
    </div>
  )
}

/* ------------------------------------------------------------------- bow */

/** The red ribbon bow. Sized by its container's width. */
export function Bow({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 120 84"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      {/* tails */}
      <path d="M55 44 L36 82 L46 76 L52 84 L60 48 Z" fill="#B3141B" />
      <path d="M65 44 L84 82 L74 76 L68 84 L60 48 Z" fill="#C7161F" />
      {/* loops */}
      <path
        d="M58 40 C44 18 14 6 8 22 C3 36 26 48 58 44 Z"
        fill="#E11922"
      />
      <path d="M58 41 C42 28 22 22 16 26 C24 34 40 40 58 43 Z" fill="#B3141B" />
      <path
        d="M62 40 C76 18 106 6 112 22 C117 36 94 48 62 44 Z"
        fill="#E11922"
      />
      <path d="M62 41 C78 28 98 22 104 26 C96 34 80 40 62 43 Z" fill="#B3141B" />
      {/* knot */}
      <rect x="51" y="33" width="18" height="16" rx="5" fill="#C7161F" />
      <rect x="53" y="35" width="7" height="4" rx="2" fill="#F05A60" opacity="0.6" />
    </svg>
  )
}

/* -------------------------------------------------------------- gift tag */

/**
 * "Ends Jan 6" — a cream tag on a gold string. The text is real text, so it is
 * read in order and scales with the user's font size.
 */
export function GiftTag({ label, className }: { label: string; className?: string }) {
  return (
    <div className={cn('relative inline-flex items-center', className)}>
      <svg
        viewBox="0 0 40 24"
        aria-hidden="true"
        focusable="false"
        className="-mr-1 h-6 w-10 text-kms-gold"
      >
        <path d="M0 12 C10 2 22 22 40 12" fill="none" stroke="currentColor" strokeWidth="1.5" />
      </svg>
      <span
        className="relative inline-flex items-center gap-2 bg-kms-cream py-2 pl-6 pr-4 text-sm font-black uppercase tracking-[0.14em] text-kms-evergreen shadow-[0_8px_24px_-10px_rgba(0,0,0,0.6)]"
        style={{ clipPath: 'polygon(14px 0, 100% 0, 100% 100%, 14px 100%, 0 50%)' }}
      >
        <span aria-hidden="true" className="absolute left-[9px] top-1/2 h-2 w-2 -translate-y-1/2 rounded-full bg-kms-evergreen" />
        {label}
      </span>
    </div>
  )
}

/* --------------------------------------------------------- string lights */

const BULB_COLORS = ['#F6D77A', '#E11922', '#F6F1E7', '#F6D77A', '#7FD1A8']

/**
 * A strand of bulbs draped across the top of the stage photo. Two swags drawn
 * in a 900×80 viewBox scaled uniformly to the frame width (never stretched,
 * so bulbs stay round); bulbs sit on the curve.
 */
export function StringLights({ className }: { className?: string }) {
  const swag = (x0: number, x1: number, sag: number) => {
    const bulbs: { x: number; y: number }[] = []
    for (let i = 1; i < 8; i++) {
      const t = i / 8
      const x = x0 + (x1 - x0) * t
      // Quadratic Bézier from (x0, 8) via (mid, 8 + 2·sag) to (x1, 8).
      const y = 8 + 2 * sag * t * (1 - t)
      bulbs.push({ x, y })
    }
    return { d: `M${x0} 8 Q${(x0 + x1) / 2} ${8 + 2 * sag} ${x1} 8`, bulbs }
  }
  const swags = [swag(0, 450, 40), swag(450, 900, 40)]

  return (
    <svg
      viewBox="0 0 900 80"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      <defs>
        <filter id="uj-glow" x="-200%" y="-200%" width="500%" height="500%">
          <feGaussianBlur stdDeviation="4" />
        </filter>
      </defs>
      {swags.map((s, si) => (
        <g key={si}>
          <path d={s.d} fill="none" stroke="#0b1f17" strokeWidth="2" />
          {s.bulbs.map((b, bi) => {
            const color = BULB_COLORS[(si * 7 + bi) % BULB_COLORS.length] ?? '#F6D77A'
            return (
              <g
                key={bi}
                className="uj-bulb"
                style={{ animationDelay: `${((si * 7 + bi) % 5) * 0.6}s` }}
              >
                <circle cx={b.x} cy={b.y + 9} r="9" fill={color} opacity="0.55" filter="url(#uj-glow)" />
                <rect x={b.x - 2.5} y={b.y} width="5" height="5" fill="#0b1f17" />
                <ellipse cx={b.x} cy={b.y + 9} rx="4" ry="5.5" fill={color} />
              </g>
            )
          })}
        </g>
      ))}
    </svg>
  )
}
