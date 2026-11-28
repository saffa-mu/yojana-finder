// Adds DOM matchers such as toBeInTheDocument() to Vitest's expect.
import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'

// Unmount between tests (auto-cleanup only runs when Vitest globals are on).
afterEach(() => cleanup())

// jsdom does not implement scrolling; browsers do. Stub it so effects run.
Element.prototype.scrollIntoView = function scrollIntoView() {}
window.scrollTo = (() => {}) as typeof window.scrollTo
