/**
 * Shown beside the app on laptop and desktop screens (judges, NGO staff,
 * CSC operators). It explains the product in one glance; phones never see it.
 */
import { ExternalLink, ShieldCheck } from 'lucide-react'
import { useStore } from '../state/store'
import { CATEGORY_TONE, CategoryGlyph, LogoMark } from './icons'

const REPO_URL = 'https://github.com/saffa-mu/yojana-finder'

export function AboutPanel() {
  const { t } = useStore()
  return (
    <aside className="hidden max-w-[460px] lg:block" aria-label={t.appName}>
      <div className="flex items-center gap-3">
        <LogoMark className="size-12" />
        <p className="text-2xl font-bold text-brand">{t.appName}</p>
      </div>

      <h2 className="mt-6 text-[40px] font-bold leading-[1.1] text-ink">{t.aboutHeadline}</h2>
      <p className="mt-4 text-lg leading-relaxed text-muted">{t.aboutBody}</p>

      <ol className="mt-7 space-y-4">
        {t.aboutSteps.map(([title, body], i) => (
          <li key={title} className="flex gap-4">
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-turmeric text-lg font-bold text-ink">{i + 1}</span>
            <span>
              <span className="block text-lg font-bold">{title}</span>
              <span className="block text-base text-muted">{body}</span>
            </span>
          </li>
        ))}
      </ol>

      <ul className="mt-7 flex flex-wrap gap-2">
        {t.aboutBadges.map((b) => (
          <li key={b} className="inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-3 py-1.5 text-base font-semibold">
            <ShieldCheck aria-hidden="true" className="size-4 text-leaf" />
            {b}
          </li>
        ))}
      </ul>

      <div className="mt-7 flex items-center gap-2" aria-hidden="true">
        {(['farming', 'health', 'pension', 'work', 'insurance', 'mother', 'food'] as const).map((c) => (
          <span key={c} className="grid size-11 place-items-center rounded-2xl" style={{ backgroundColor: CATEGORY_TONE[c].tile }}>
            <CategoryGlyph category={c} className="size-7" />
          </span>
        ))}
      </div>

      <p className="mt-6 rounded-2xl bg-turmeric-soft px-4 py-3 text-base font-semibold text-ink">{t.aboutTip}</p>

      <a
        href={REPO_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-5 inline-flex min-h-12 items-center gap-2 text-base font-semibold text-brand underline-offset-4 hover:underline"
      >
        <ExternalLink aria-hidden="true" className="size-4" />
        {t.sourceCode}
      </a>
    </aside>
  )
}
