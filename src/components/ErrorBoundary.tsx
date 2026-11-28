/**
 * Last line of defence: if anything throws while rendering, show a calm
 * bilingual message and a way to start fresh instead of a blank screen.
 * It deliberately uses no store or context, because those may be what broke.
 */
import { Component, type ErrorInfo, type ReactNode } from 'react'

interface State {
  failed: boolean
}

export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { failed: false }

  static getDerivedStateFromError(): State {
    return { failed: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    // No remote logging: nothing about the person leaves the device.
    console.error('Yojana Finder crashed', error, info.componentStack)
  }

  private restart = () => {
    try {
      localStorage.removeItem('yojana-finder:v1')
    } catch {
      // storage unavailable: a reload is still the best we can do
    }
    window.location.hash = '#/'
    window.location.reload()
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <div role="alert" className="mx-auto flex min-h-dvh max-w-[480px] flex-col justify-center gap-4 bg-paper px-6 text-center">
        <p className="text-2xl font-bold" lang="hi">
          कुछ गड़बड़ हो गई।
        </p>
        <p className="text-lg text-muted" lang="en">
          Something went wrong.
        </p>
        <button
          type="button"
          onClick={this.restart}
          className="min-h-14 rounded-2xl bg-brand px-5 text-lg font-semibold text-white"
        >
          फिर से शुरू करें · Start again
        </button>
      </div>
    )
  }
}
