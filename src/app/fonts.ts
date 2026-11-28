import localFont from 'next/font/local'

/**
 * Self-hosted web fonts (kawai-self-host-fonts, Nov 27, 2026).
 *
 * These were `next/font/google` loaders. `next build` downloaded them from
 * Google Fonts on every build, and Google intermittently answered with font
 * URLs that have no file extension, which crashed next/font's CSS parser and
 * failed production deploys. The woff2 files now live in `src/app/fonts/`, so
 * the build never contacts Google.
 *
 * Every file is the exact latin-subset file Google Fonts served for the
 * previous loader options (same weights, styles and axes). Most families are
 * variable fonts, so one file covers a weight range. Each folder carries the
 * family's OFL.txt. To add a weight, fetch it from fonts.googleapis.com/css2
 * with a modern browser User-Agent and keep the `latin` face.
 *
 * Kept exactly as before: CSS variable names, display values and preload
 * settings. `adjustFontFallback` is set to "Times New Roman" for serif
 * families, matching the fallback next/font/google picked for them (sans-serif
 * and script families fall back to Arial, the next/font/local default).
 */

// Primary font for body text and UI elements (root layout, weights 300–700)
export const inter = localFont({
  src: [{ path: './fonts/inter/inter-latin-wght-normal.woff2', weight: '300 700', style: 'normal' }],
  variable: '--font-inter',
  display: 'swap',
})

// Inter for the university microsite. That layout loaded Inter with no weight,
// which next/font/google treats as the full 100–900 variable range. Same file
// as `inter` above, so it is downloaded once.
export const interFullRange = localFont({
  src: [{ path: './fonts/inter/inter-latin-wght-normal.woff2', weight: '100 900', style: 'normal' }],
  variable: '--font-inter',
  display: 'swap',
})

// Elegant serif font for headings and brand elements
export const crimsonText = localFont({
  src: [
    { path: './fonts/crimson-text/crimson-text-latin-400-normal.woff2', weight: '400', style: 'normal' },
    { path: './fonts/crimson-text/crimson-text-latin-400-italic.woff2', weight: '400', style: 'italic' },
    { path: './fonts/crimson-text/crimson-text-latin-600-normal.woff2', weight: '600', style: 'normal' },
    { path: './fonts/crimson-text/crimson-text-latin-600-italic.woff2', weight: '600', style: 'italic' },
  ],
  variable: '--font-crimson',
  display: 'optional',
  preload: false,
  adjustFontFallback: 'Times New Roman',
})

// Luxury display font for special brand messaging
export const playfairDisplay = localFont({
  src: [
    { path: './fonts/playfair-display/playfair-display-latin-wght-normal.woff2', weight: '400 700', style: 'normal' },
    { path: './fonts/playfair-display/playfair-display-latin-wght-italic.woff2', weight: '400 700', style: 'italic' },
  ],
  variable: '--font-buena-park',
  display: 'optional',
  preload: false,
  adjustFontFallback: 'Times New Roman',
})

// Refined serif for artist carousel headings - Japanese-inspired elegance
export const cormorantGaramond = localFont({
  src: [
    { path: './fonts/cormorant-garamond/cormorant-garamond-latin-wght-normal.woff2', weight: '300 700', style: 'normal' },
    { path: './fonts/cormorant-garamond/cormorant-garamond-latin-wght-italic.woff2', weight: '300 700', style: 'italic' },
  ],
  variable: '--font-cormorant',
  display: 'swap',
  preload: false,
  adjustFontFallback: 'Times New Roman',
})

// Clean sans-serif for artist carousel subheadings
export const notoSans = localFont({
  src: [{ path: './fonts/noto-sans/noto-sans-latin-wght-normal.woff2', weight: '300 600', style: 'normal' }],
  variable: '--font-noto',
  display: 'optional',
  preload: false,
})

// Elegant flowing script — Grand Spring Sale hero
export const greatVibes = localFont({
  src: [{ path: './fonts/great-vibes/great-vibes-latin-400-normal.woff2', weight: '400', style: 'normal' }],
  variable: '--font-great-vibes',
  display: 'swap',
  preload: false,
})

/**
 * Fall Promo 2026 campaign faces — the brand guidelines name exactly these two
 * and split them by job, so they are loaded as a pair and used as a pair.
 *
 *   Fraunces         headlines and campaign names ONLY, regular weight,
 *                    sentence case, never all caps.
 *   Instrument Sans  sublines, body, prices, buttons and fine print.
 *
 * `preload: false` because only /fall-financing and /fall-financing2 use them —
 * every other route would pay for a font it never paints.
 */
export const fraunces = localFont({
  // 400 only: the guidelines forbid a bold campaign headline outright.
  src: [{ path: './fonts/fraunces/fraunces-latin-400-normal.woff2', weight: '400', style: 'normal' }],
  variable: '--font-fraunces',
  display: 'swap',
  preload: false,
  adjustFontFallback: 'Times New Roman',
})

/**
 * Holiday display serif — the black heavy setup lines of the store sale
 * template (/store/[storeslug]/fall-financing, kawai-holiday-financing-landing,
 * Nov 17, 2026). Fraunces again, but its own loader at 700/900 under its own
 * variable, so the Fall Promo `--font-fraunces` above stays 400-only and the
 * national /fall-financing page renders exactly as before. `preload: false`:
 * only a page that paints it downloads it. See docs/BRANDING.md.
 */
export const holidayDisplay = localFont({
  src: [{ path: './fonts/fraunces/fraunces-latin-wght-700-900-normal.woff2', weight: '700 900', style: 'normal' }],
  variable: '--font-holiday-display',
  display: 'swap',
  preload: false,
  adjustFontFallback: 'Times New Roman',
})

export const instrumentSans = localFont({
  src: [{ path: './fonts/instrument-sans/instrument-sans-latin-wght-normal.woff2', weight: '400 600', style: 'normal' }],
  variable: '--font-instrument',
  display: 'swap',
  preload: false,
})

// Condensed bold display font — primary for Shigeru Kawai microsite
export const oswald = localFont({
  src: [{ path: './fonts/oswald/oswald-latin-wght-normal.woff2', weight: '400 700', style: 'normal' }],
  variable: '--font-oswald',
  display: 'swap',
  preload: false,
})

// University (TCU) microsite display face
export const barlowCondensed = localFont({
  src: [
    { path: './fonts/barlow-condensed/barlow-condensed-latin-700-normal.woff2', weight: '700', style: 'normal' },
    { path: './fonts/barlow-condensed/barlow-condensed-latin-800-normal.woff2', weight: '800', style: 'normal' },
    { path: './fonts/barlow-condensed/barlow-condensed-latin-900-normal.woff2', weight: '900', style: 'normal' },
  ],
  variable: '--font-tcu-display',
  display: 'swap',
})

// University (TCU) microsite script face
export const comforterBrush = localFont({
  src: [{ path: './fonts/comforter-brush/comforter-brush-latin-400-normal.woff2', weight: '400', style: 'normal' }],
  variable: '--font-tcu-script',
  display: 'swap',
})
