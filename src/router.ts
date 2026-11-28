/**
 * Tiny hash router. Hash URLs work on any static host (Vercel, nginx,
 * a file server) with no rewrite rules, which keeps Docker setup trivial.
 */
import { useSyncExternalStore } from 'react'

export type Route =
  | { name: 'home' }
  | { name: 'results' }
  | { name: 'scheme'; id: string }
  | { name: 'applications' }
  | { name: 'call' }

export function parseHash(hash: string): Route {
  const path = hash.replace(/^#/, '') || '/'
  if (path === '/results') return { name: 'results' }
  if (path === '/applications') return { name: 'applications' }
  if (path === '/call') return { name: 'call' }
  const scheme = /^\/scheme\/([a-z0-9-]{1,40})$/.exec(path)
  if (scheme) return { name: 'scheme', id: scheme[1] }
  return { name: 'home' }
}

export function href(route: Route): string {
  switch (route.name) {
    case 'home':
      return '#/'
    case 'scheme':
      return `#/scheme/${route.id}`
    default:
      return `#/${route.name}`
  }
}

export function navigate(route: Route): void {
  window.location.hash = href(route)
}

function subscribe(cb: () => void) {
  window.addEventListener('hashchange', cb)
  return () => window.removeEventListener('hashchange', cb)
}

let cachedHash = ''
let cachedRoute: Route = { name: 'home' }
function snapshot(): Route {
  if (window.location.hash !== cachedHash) {
    cachedHash = window.location.hash
    cachedRoute = parseHash(cachedHash)
  }
  return cachedRoute
}

export function useRoute(): Route {
  return useSyncExternalStore(subscribe, snapshot, () => ({ name: 'home' }) as Route)
}
