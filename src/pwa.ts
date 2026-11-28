/**
 * Register the offline service worker in production builds only (a worker in
 * dev would cache stale modules). After it is ready, hand it the assets this
 * page already downloaded so the first visit is also available offline.
 */
export function registerOffline(): void {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('/sw.js')
      .then(() => navigator.serviceWorker.ready)
      .then((reg) => {
        const loaded = performance
          .getEntriesByType('resource')
          .map((e) => e.name)
          .filter((u) => new URL(u).pathname.startsWith('/assets/'))
        reg.active?.postMessage({ cache: loaded })
      })
      .catch(() => {
        // Offline support is a bonus; the app works without it.
      })
  })
}
