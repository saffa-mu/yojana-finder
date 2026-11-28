import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
// Mukta is bundled with the app (Devanagari + Latin), so it works offline and in Docker.
import '@fontsource/mukta/400.css'
import '@fontsource/mukta/600.css'
import '@fontsource/mukta/700.css'
import './index.css'
import App from './App'
import { ErrorBoundary } from './components/ErrorBoundary'
import { registerOffline } from './pwa'
import { StoreProvider } from './state/store'

registerOffline()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <StoreProvider>
        <App />
      </StoreProvider>
    </ErrorBoundary>
  </StrictMode>,
)
