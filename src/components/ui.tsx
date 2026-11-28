/** Small shared building blocks. Every interactive element is at least 56px tall. */
import type { ComponentProps, ReactNode } from 'react'
import type { SchemeCategory } from '../data/types'
import { CATEGORY_LABEL } from '../i18n'
import { useStore } from '../state/store'
import { CATEGORY_TONE, CategoryGlyph } from './icons'

const SIZES = {
  md: { box: 'size-12 rounded-2xl', glyph: 'size-8' },
  lg: { box: 'size-16 rounded-[20px]', glyph: 'size-11' },
  xl: { box: 'size-20 rounded-3xl', glyph: 'size-14' },
}

export function CategoryIcon({ category, size = 'md' }: { category: SchemeCategory; size?: keyof typeof SIZES }) {
  const { state } = useStore()
  const s = SIZES[size]
  return (
    <span
      className={`${s.box} grid shrink-0 place-items-center`}
      style={{ backgroundColor: CATEGORY_TONE[category].tile }}
      role="img"
      aria-label={CATEGORY_LABEL[category][state.lang]}
    >
      <CategoryGlyph category={category} className={s.glyph} />
    </span>
  )
}

/** The benefit at a glance ("₹6,000 / year"), tinted with the category colour. */
export function BenefitBadge({ category, text, size = 'md' }: { category: SchemeCategory; text: string; size?: 'md' | 'lg' }) {
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-full font-bold text-ink ${size === 'lg' ? 'px-4 py-1.5 text-xl' : 'px-3 py-0.5 text-base'}`}
      style={{ backgroundColor: CATEGORY_TONE[category].tile, boxShadow: `inset 0 0 0 1.5px ${CATEGORY_TONE[category].accent}55` }}
    >
      {text}
    </span>
  )
}

type Variant = 'primary' | 'secondary' | 'quiet'

const VARIANTS: Record<Variant, string> = {
  primary: 'bg-brand text-white hover:bg-[#1b2655] active:bg-[#161f47]',
  secondary: 'bg-white text-brand border-2 border-brand/25 hover:border-brand/60',
  quiet: 'text-brand underline-offset-4 hover:underline',
}

export function Button({ variant = 'primary', className = '', ...props }: ComponentProps<'button'> & { variant?: Variant }) {
  return (
    <button
      type="button"
      className={`inline-flex min-h-14 items-center justify-center gap-2 rounded-2xl px-5 text-lg font-semibold transition-colors disabled:opacity-50 ${VARIANTS[variant]} ${className}`}
      {...props}
    />
  )
}

export function LinkButton({ variant = 'primary', className = '', ...props }: ComponentProps<'a'> & { variant?: Variant }) {
  return (
    <a
      className={`inline-flex min-h-14 items-center justify-center gap-2 rounded-2xl px-5 text-lg font-semibold transition-colors ${VARIANTS[variant]} ${className}`}
      {...props}
    />
  )
}

/** The trust note from the brief. Shown on every screen. */
export function TrustNote() {
  const { t } = useStore()
  return (
    <footer className="mt-auto border-t border-line px-4 pb-6 pt-4 text-base leading-relaxed text-muted">
      <p className="font-semibold text-ink">{t.footer}</p>
      <p>{t.footer2}</p>
    </footer>
  )
}

export function Section({ title, children, aside }: { title: ReactNode; children: ReactNode; aside?: ReactNode }) {
  return (
    <section className="mt-6">
      <div className="mb-2 flex items-baseline justify-between gap-3 px-1">
        <h2 className="text-xl font-bold">{title}</h2>
        {aside}
      </div>
      {children}
    </section>
  )
}
