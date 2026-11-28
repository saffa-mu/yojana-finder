import { useEffect, useRef } from 'react'
import { AboutPanel } from './components/AboutPanel'
import { AppHeader } from './components/AppHeader'
import { Toast } from './components/SettingsSheet'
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
  const scrollRef = useRef<HTMLDivElement>(null)

  // On every screen change: stop reading, go to top, move focus for screen readers.
  useEffect(() => {
    stopSpeaking()
    window.scrollTo(0, 0)
    scrollRef.current?.scrollTo?.(0, 0)
    if (route.name !== 'home') mainRef.current?.focus({ preventScroll: true })
  }, [route])

  return (
    // Phones: the app fills the screen. Laptops: a phone-sized frame beside a short product story.
    <div className="lg:flex lg:min-h-dvh lg:items-center lg:justify-center lg:gap-16 lg:px-10 lg:py-6">
      <AboutPanel />
      <div className="relative mx-auto max-w-[480px] lg:mx-0 lg:h-[min(900px,calc(100dvh-48px))] lg:w-[430px] lg:shrink-0 lg:overflow-hidden lg:rounded-[32px] lg:border lg:border-line lg:shadow-[0_30px_70px_-30px_rgba(35,48,107,0.45)]">
        <div ref={scrollRef} className="flex min-h-dvh flex-col bg-paper lg:h-full lg:min-h-0 lg:overflow-y-auto">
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
        <Toast />
      </div>
    </div>
  )
}
