import { useState } from 'react'
import { ClipboardCheck, Languages, LayoutList, MessageCircleMore, SlidersHorizontal, type LucideIcon } from 'lucide-react'
import { href, type Route } from '../router'
import { useStore } from '../state/store'
import { stopSpeaking } from '../voice/speech'
import { LogoMark } from './icons'
import { SettingsSheet } from './SettingsSheet'

/** One button that switches to the other language, labelled in that language. */
function LanguageToggle() {
  const { state, setLang } = useStore()
  const next = state.lang === 'hi' ? 'en' : 'hi'
  return (
    <button
      type="button"
      lang={next}
      onClick={() => {
        stopSpeaking()
        setLang(next)
      }}
      aria-label={next === 'en' ? 'Switch to English' : 'हिंदी में बदलें'}
      className="flex min-h-14 items-center gap-1.5 rounded-full bg-white px-4 text-base font-bold text-brand hover:bg-turmeric-soft"
    >
      <Languages aria-hidden="true" className="size-5" />
      {next === 'en' ? 'English' : 'हिंदी'}
    </button>
  )
}

export function AppHeader({ route }: { route: Route }) {
  const { t, grouped, state } = useStore()
  const [settingsOpen, setSettingsOpen] = useState(false)
  const found = grouped.eligible.length + grouped.check.length
  // Every tab has a picture as well as a word, for people who read slowly.
  const tabs: Array<{ route: Route; label: string; icon: LucideIcon; count?: number; active: boolean }> = [
    { route: { name: 'home' }, label: t.tabTalk, icon: MessageCircleMore, active: route.name === 'home' },
    {
      route: { name: 'results' },
      label: t.tabSchemes,
      icon: LayoutList,
      count: found,
      active: route.name === 'results' || route.name === 'scheme',
    },
    {
      route: { name: 'applications' },
      label: t.tabApplied,
      icon: ClipboardCheck,
      count: state.applications.length,
      active: route.name === 'applications',
    },
  ]

  return (
    <header className="sticky top-0 z-20">
      <div className="on-brand bg-brand">
      <div className="mx-auto flex max-w-3xl items-center gap-2 py-2 pl-3 pr-2 text-white">
        <a href="#/" className="flex min-h-14 min-w-0 flex-1 items-center gap-2.5 rounded-2xl pr-1">
          <LogoMark className="size-10 shrink-0" />
          <span className="min-w-0 leading-tight">
            <span className="block truncate text-[21px] font-bold">{t.appName}</span>
            <span className="hidden truncate text-sm text-white/85 min-[400px]:block">{t.tagline}</span>
          </span>
        </a>
        <button
          type="button"
          onClick={() => setSettingsOpen(true)}
          aria-label={t.settings}
          className="grid size-14 shrink-0 place-items-center rounded-full text-white hover:bg-white/10"
        >
          <SlidersHorizontal aria-hidden="true" className="size-6" />
        </button>
        <LanguageToggle />
      </div>
      </div>
      <nav aria-label={t.appName} className="border-b border-line bg-white">
        <div className="mx-auto grid max-w-3xl grid-cols-3">
        {tabs.map((tab) => (
          <a
            key={tab.label}
            href={href(tab.route)}
            aria-current={tab.active ? 'page' : undefined}
            className={`flex min-h-14 items-center justify-center gap-1.5 border-b-[3px] px-1 text-center text-base font-semibold leading-tight ${
              tab.active ? 'border-turmeric text-brand' : 'border-transparent text-muted hover:text-ink'
            }`}
          >
            <tab.icon aria-hidden="true" className="size-5 shrink-0" strokeWidth={tab.active ? 2.4 : 2} />
            {tab.label}
            {tab.count ? (
              <span className={`rounded-full px-2 text-sm font-bold ${tab.active ? 'bg-brand text-white' : 'bg-brand-soft text-brand'}`}>
                {tab.count}
              </span>
            ) : null}
          </a>
        ))}
        </div>
      </nav>
      <SettingsSheet open={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </header>
  )
}
