/**
 * Bespoke two-tone icons. Each scheme category has its own drawing and a
 * soft tint so people who cannot read the title still recognise "farming",
 * "health" or "mother and child" at a glance. Flat fills only, no gradients.
 */
import type { SchemeCategory } from '../data/types'

const INK = '#1B1E2B'

/** Tile background and accent fill per category. Accents stay muted beside the indigo brand. */
export const CATEGORY_TONE: Record<SchemeCategory, { tile: string; accent: string }> = {
  farming: { tile: '#E5F3EA', accent: '#5DB07F' },
  crop: { tile: '#FBF0D9', accent: '#E8A317' },
  loan: { tile: '#E8EBF7', accent: '#7C89D6' },
  health: { tile: '#FBE7EA', accent: '#E07484' },
  pension: { tile: '#FDEEDF', accent: '#EE9F52' },
  work: { tile: '#FCF2D2', accent: '#E3B62F' },
  insurance: { tile: '#E2F0F7', accent: '#56A2CC' },
  mother: { tile: '#F6E7F1', accent: '#C774AA' },
  food: { tile: '#EDF2E0', accent: '#A0B85E' },
}

const line = { stroke: INK, strokeWidth: 1.75, strokeLinecap: 'round', strokeLinejoin: 'round', fill: 'none' } as const
const filled = (fill: string) => ({ ...line, fill })
const white = (width = 2) => ({ ...line, stroke: '#fff', strokeWidth: width })

function Drawing({ category, accent }: { category: SchemeCategory; accent: string }) {
  switch (category) {
    case 'farming':
      return (
        <>
          <path d="M16 27V15" {...line} />
          <path d="M16 19c-.6-4.6-4-7.2-9-7 .3 4.8 3.8 7.4 9 7Z" {...filled(accent)} />
          <path d="M16 15.5c.4-4.9 3.6-7.8 9-7.6-.2 5-3.6 7.9-9 7.6Z" {...filled(accent)} />
          <path d="M7 27h18" {...line} />
          <path d="M10 27c1.5-1.6 3.6-2.4 6-2.4s4.5.8 6 2.4" {...line} />
        </>
      )
    case 'crop':
      return (
        <>
          <path d="M11 27V8" {...line} />
          {[10, 14.5, 19].map((y) => (
            <g key={y}>
              <path d={`M11 ${y + 2.5}c-3.2-.2-4.6-2-4.6-4.6 3 .1 4.6 1.8 4.6 4.6Z`} {...filled(accent)} />
              <path d={`M11 ${y + 2.5}c3.2-.2 4.6-2 4.6-4.6-3 .1-4.6 1.8-4.6 4.6Z`} {...filled(accent)} />
            </g>
          ))}
          <path d="M22.5 14.5 27 16.3v3.5c0 3.2-2 5.4-4.5 6.4-2.5-1-4.5-3.2-4.5-6.4v-3.5l4.5-1.8Z" {...filled('#fff')} />
          <path d="m20.6 20.4 1.4 1.4 2.6-2.8" {...line} />
        </>
      )
    case 'loan':
      return (
        <>
          <path d="M5 12.5 16 6l11 6.5H5Z" {...filled(accent)} />
          <path d="M8.5 15.5v7M13.5 15.5v7M18.5 15.5v7M23.5 15.5v7" {...line} />
          <path d="M5.5 26.5h21M7 23.5h18" {...line} />
          <circle cx="16" cy="9.8" r="1.1" fill={INK} />
        </>
      )
    case 'health':
      return (
        <>
          <path d="M16 26.5S5.5 20.4 5.5 12.8A5.3 5.3 0 0 1 16 10.2a5.3 5.3 0 0 1 10.5 2.6C26.5 20.4 16 26.5 16 26.5Z" {...filled(accent)} />
          <path d="M9.5 15.5h3.2l1.8-3 3 6 1.8-3h3.2" {...white()} />
        </>
      )
    case 'pension':
      return (
        <>
          <path d="M15 8.5v7c0 1.1 2.2 2 5 2s5-.9 5-2v-7" {...filled(accent)} />
          <ellipse cx="20" cy="8.5" rx="5" ry="2" {...filled(accent)} />
          <path d="M15 12c0 1.1 2.2 2 5 2s5-.9 5-2" {...line} />
          <path d="M4.5 19.5h3.8c1.2 0 2.4.4 3.4 1l1.3.8h4.2a1.8 1.8 0 0 1 0 3.6H13" {...line} />
          <path d="M8.3 26.5h9.4l7.4-4.1a1.9 1.9 0 0 0-1.8-3.3l-5.1 2.4" {...line} />
        </>
      )
    case 'work':
      return (
        <>
          <path d="M6.5 21.5a9.5 9.5 0 0 1 19 0h-19Z" {...filled(accent)} />
          <path d="M13.5 12.4v5M18.5 12.4v5" {...line} />
          <path d="M4.5 21.5h23v2.2a1.3 1.3 0 0 1-1.3 1.3H5.8a1.3 1.3 0 0 1-1.3-1.3v-2.2Z" {...filled('#fff')} />
        </>
      )
    case 'insurance':
      return (
        <>
          <path d="M16 5.5 25.5 9v7c0 6-4 9.7-9.5 11.5C10.5 25.7 6.5 22 6.5 16V9L16 5.5Z" {...filled(accent)} />
          <path d="m11.8 16.4 3 3 5.5-6" {...white(2.2)} />
        </>
      )
    case 'mother':
      return (
        <>
          <circle cx="12.5" cy="8.5" r="3.3" {...line} />
          <path d="M5.5 27c0-6.3 2.9-10.5 7-10.5 2.4 0 4.2 1.2 5.4 3" {...line} />
          <circle cx="20.5" cy="20.5" r="5" {...filled(accent)} />
          <path d="M18.6 21.6c.9.9 2.9.9 3.8 0" {...white(1.6)} />
          <path d="M24.5 10.2c-.9-1.4-3-1-3 .7 0 1.4 3 3.2 3 3.2s3-1.8 3-3.2c0-1.7-2.1-2.1-3-.7Z" {...filled(accent)} />
        </>
      )
    case 'food':
      return (
        <>
          <path d="M10 11.5h12l2.4 13.6a2 2 0 0 1-2 2.4H9.6a2 2 0 0 1-2-2.4L10 11.5Z" {...filled(accent)} />
          <path d="M11.5 11.5c0-2.6 2-4.8 4.5-4.8s4.5 2.2 4.5 4.8" {...line} />
          <path d="M16 24.5v-8M16 18.5c-1.6 0-2.5-.9-2.6-2.3 1.6 0 2.6.8 2.6 2.3ZM16 18.5c1.6 0 2.5-.9 2.6-2.3-1.6 0-2.6.8-2.6 2.3Z" {...white(1.6)} />
        </>
      )
  }
}

export function CategoryGlyph({ category, className = 'size-7' }: { category: SchemeCategory; className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <Drawing category={category} accent={CATEGORY_TONE[category].accent} />
    </svg>
  )
}

/** The app mark: a turmeric mic with sound waves, used in the header and as the assistant's avatar. */
export function LogoMark({ className = 'size-9' }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      <circle cx="20" cy="20" r="19" fill="#E8A317" />
      <rect x="15.5" y="8.5" width="9" height="15" rx="4.5" fill="#1B1E2B" />
      <path d="M11.5 19.5a8.5 8.5 0 0 0 17 0M20 28v3.5M15.5 31.5h9" stroke="#1B1E2B" strokeWidth="2.4" fill="none" strokeLinecap="round" />
      <path d="M7.5 16.5v6M32.5 16.5v6" stroke="#1B1E2B" strokeWidth="2.2" strokeLinecap="round" opacity=".55" />
    </svg>
  )
}
