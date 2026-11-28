/** Small shared building blocks. Every interactive element is at least 56px tall. */
import type { ComponentProps, ReactNode } from 'react'
import { Baby, HandCoins, HardHat, HeartPulse, Landmark, ShieldCheck, ShoppingBasket, Sprout, Wheat, type LucideIcon } from 'lucide-react'
import type { SchemeCategory } from '../data/types'
import { CATEGORY_LABEL } from '../i18n'
import { useStore } from '../state/store'

const ICONS: Record<SchemeCategory, LucideIcon> = {
  farming: Sprout,
  crop: Wheat,
  loan: Landmark,
  health: HeartPulse,
  pension: HandCoins,
  work: HardHat,
  insurance: ShieldCheck,
  mother: Baby,
  food: ShoppingBasket,
}

export function CategoryIcon({ category, size = 'md' }: { category: SchemeCategory; size?: 'md' | 'lg' }) {
  const { state } = useStore()
  const Icon = ICONS[category]
  const box = size === 'lg' ? 'size-14 rounded-2xl' : 'size-11 rounded-xl'
  return (
    <span
      className={`${box} grid shrink-0 place-items-center bg-brand-soft text-brand`}
      role="img"
      aria-label={CATEGORY_LABEL[category][state.lang]}
    >
      <Icon aria-hidden="true" className={size === 'lg' ? 'size-7' : 'size-6'} strokeWidth={1.75} />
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
