import { useEffect, useRef } from 'react'
import { AppHeader } from './components/AppHeader'
import { useRoute } from './router'
import { useStore } from './state/store'
import { Applications } from './screens/Applications'
import { Call } from './screens/Call'
import { Home } from './screens/Home'
import { Results } from './screens/Results'
import { SchemeDetail } from './screens/SchemeDetail'
import { stopSpeaking } from './voice/speech'

export default function App() {
  const route = useRoute()
  const { t } = useStore()
  const mainRef = useRef<HTMLElement>(null)

  // On every screen change: stop reading, go to top, move focus for screen readers.
  useEffect(() => {
    stopSpeaking()
    window.scrollTo(0, 0)
    if (route.name !== 'home') mainRef.current?.focus({ preventScroll: true })
  }, [route])

  return (
    <div className="mx-auto flex min-h-dvh max-w-[480px] flex-col bg-paper shadow-[0_0_0_1px_var(--color-line)]">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-3"
      >
        {t.skipLink}
      </a>
      {route.name !== 'call' && <AppHeader route={route} />}
      <main id="main" ref={mainRef} tabIndex={-1} className="flex flex-1 flex-col outline-none">
        {route.name === 'home' && <Home />}
        {route.name === 'results' && <Results />}
        {route.name === 'scheme' && <SchemeDetail id={route.id} />}
        {route.name === 'applications' && <Applications />}
        {route.name === 'call' && <Call />}
      </main>
    </div>
  )
}
