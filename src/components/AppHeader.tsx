import type { Lang } from '../data/types'
import { href, type Route } from '../router'
import { useStore } from '../state/store'

const LANGS: Array<{ value: Lang; label: string }> = [
  { value: 'hi', label: 'हिंदी' },
  { value: 'en', label: 'English' },
]

function LanguageSwitch() {
  const { state, setLang, t } = useStore()
  return (
    <div role="group" aria-label={t.langLabel} className="flex rounded-full bg-white/10 p-1">
      {LANGS.map((l) => (
        <button
          key={l.value}
          type="button"
          lang={l.value}
          aria-pressed={state.lang === l.value}
          onClick={() => setLang(l.value)}
          className={`min-h-14 rounded-full px-4 text-base font-semibold transition-colors ${
            state.lang === l.value ? 'bg-white text-brand' : 'text-white hover:bg-white/10'
          }`}
        >
          {l.label}
        </button>
      ))}
    </div>
  )
}

export function AppHeader({ route }: { route: Route }) {
  const { t, grouped, state } = useStore()
  const found = grouped.eligible.length + grouped.check.length
  const tabs: Array<{ route: Route; label: string; count?: number; active: boolean }> = [
    { route: { name: 'home' }, label: t.tabTalk, active: route.name === 'home' },
    { route: { name: 'results' }, label: t.tabSchemes, count: found, active: route.name === 'results' || route.name === 'scheme' },
    { route: { name: 'applications' }, label: t.tabApplied, count: state.applications.length, active: route.name === 'applications' },
  ]

  return (
    <header className="sticky top-0 z-20">
      <div className="on-brand flex items-center justify-between gap-3 bg-brand px-4 py-2 text-white">
        <a href="#/" className="flex min-h-14 items-center gap-2.5" aria-label={t.appName}>
          <svg viewBox="0 0 32 32" className="size-9 shrink-0" aria-hidden="true">
            <circle cx="16" cy="16" r="15" fill="#E8A317" />
            <rect x="12.5" y="7" width="7" height="12" rx="3.5" fill="#1B1E2B" />
            <path d="M9.5 15.5a6.5 6.5 0 0 0 13 0M16 22v3.5" stroke="#1B1E2B" strokeWidth="2.2" fill="none" strokeLinecap="round" />
          </svg>
          <span className="leading-tight">
            <span className="block text-[21px] font-bold">{t.appName}</span>
            <span className="block text-sm text-white/85">{t.tagline}</span>
          </span>
        </a>
        <LanguageSwitch />
      </div>
      <nav aria-label={t.appName} className="grid grid-cols-3 border-b border-line bg-white">
        {tabs.map((tab) => (
          <a
            key={tab.label}
            href={href(tab.route)}
            aria-current={tab.active ? 'page' : undefined}
            className={`flex min-h-14 items-center justify-center gap-1.5 border-b-[3px] px-1 text-center text-base font-semibold leading-tight ${
              tab.active ? 'border-brand text-brand' : 'border-transparent text-muted hover:text-ink'
            }`}
          >
            {tab.label}
            {tab.count ? (
              <span className="rounded-full bg-brand-soft px-2 text-sm text-brand" aria-label={`(${tab.count})`}>
                {tab.count}
              </span>
            ) : null}
          </a>
        ))}
      </nav>
    </header>
  )
}
