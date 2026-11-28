/**
 * End-to-end flows through the real UI (jsdom has no speech API, so this
 * also proves the typing fallback works when the mic is unavailable).
 */
import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import App from './App'
import { StoreProvider, initialState, loadState } from './state/store'
import { scoreVoice } from './voice/speech'

function renderApp() {
  return render(
    <StoreProvider initial={initialState}>
      <App />
    </StoreProvider>,
  )
}

async function goTo(hash: string) {
  await act(async () => {
    window.location.hash = hash
    window.dispatchEvent(new HashChangeEvent('hashchange'))
  })
}

beforeEach(async () => {
  localStorage.clear()
  await goTo('#/')
})

describe('talk flow', () => {
  it('greets in Hindi and shows the typing fallback when voice is unavailable', () => {
    renderApp()
    expect(screen.getByText(/नमस्ते!/)).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'लिखकर बताएं' })).toBeInTheDocument()
  })

  it('runs the farmer scenario: example → follow-up → results → detail', async () => {
    const user = userEvent.setup()
    renderApp()

    await user.click(screen.getByRole('button', { name: /मैं हरियाणा का किसान हूँ/ }))
    expect(await screen.findByText(/आपकी उम्र कितनी है\?/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /हरियाणा/ })).toBeInTheDocument() // understood chip

    await user.type(screen.getByRole('textbox', { name: 'लिखकर बताएं' }), '45{Enter}')
    const cta = await screen.findByRole('link', { name: '5 योजनाएं देखें' })

    await goTo(cta.getAttribute('href')!)
    expect(screen.getByRole('heading', { name: 'आपके लिए योजनाएं' })).toBeInTheDocument()
    expect(screen.getByText('₹6,000')).toBeInTheDocument()
    const kisan = screen.getByRole('link', { name: /किसान परिवारों को साल में ₹6,000/ })
    expect(within(kisan).getByText(/2 एकड़ ज़मीन/)).toBeInTheDocument()

    await goTo(kisan.getAttribute('href')!)
    expect(screen.getByRole('heading', { level: 1, name: /किसान परिवारों/ })).toBeInTheDocument()
    const portal = screen.getByRole('link', { name: 'सरकारी वेबसाइट खोलें' })
    expect(portal).toHaveAttribute('href', 'https://pmkisan.gov.in')
    expect(portal).toHaveAttribute('rel', 'noopener noreferrer')
  })

  it('re-renders the whole conversation when the language changes', async () => {
    const user = userEvent.setup()
    renderApp()
    await user.click(screen.getByRole('button', { name: /मैं पहली बार माँ बनने वाली हूँ/ }))
    await user.click(screen.getByRole('button', { name: 'Switch to English' }))
    expect(screen.getByText(/I understood: Woman, Pregnant, Child: First/)).toBeInTheDocument()
    expect(document.documentElement.lang).toBe('en')
  })

  it('masks an Aadhaar number and warns instead of storing it', async () => {
    const user = userEvent.setup()
    renderApp()
    await user.type(screen.getByRole('textbox', { name: 'लिखकर बताएं' }), 'mera aadhaar 1234 5678 9012 hai{Enter}')
    expect(await screen.findByText(/आधार नंबर, OTP या बैंक की जानकारी न बताएं/)).toBeInTheDocument()
    expect(screen.queryByText(/1234 5678 9012/)).not.toBeInTheDocument()
    expect(localStorage.getItem('yojana-finder:v1')).not.toContain('9012')
  })
})

describe('applications tracker', () => {
  it('marks a scheme as applied and moves it through the steps', async () => {
    const user = userEvent.setup()
    renderApp()
    await goTo('#/scheme/pmmvy')
    await user.click(screen.getByRole('button', { name: 'मैंने आवेदन कर दिया' }))
    await goTo('#/applications')
    expect(screen.getByText(/डेमो ट्रैकर/)).toBeInTheDocument()
    await user.type(screen.getByLabelText('रेफ़रेंस नंबर (वैकल्पिक)'), 'ab-12<script>')
    expect(screen.getByLabelText('रेफ़रेंस नंबर (वैकल्पिक)')).toHaveValue('ab-12script')
    await user.click(screen.getByRole('button', { name: '“जांच” पर ले जाएं' }))
    expect(screen.getByRole('button', { name: '“मंज़ूर” पर ले जाएं' })).toBeInTheDocument()
  })
})

describe('voice choice', () => {
  it('prefers a natural female voice in the right language', () => {
    const voices = [
      { name: 'Microsoft Hemant - Hindi (India)', lang: 'hi-IN' },
      { name: 'Microsoft Swara Online (Natural) - Hindi (India)', lang: 'hi-IN' },
      { name: 'Google US English', lang: 'en-US' },
      { name: 'Microsoft Kalpana - Hindi (India)', lang: 'hi-IN' },
    ]
    const best = [...voices].sort((a, b) => scoreVoice(b, 'hi') - scoreVoice(a, 'hi'))
    expect(best.map((v) => v.name.split(' ')[1])).toEqual(['Swara', 'Kalpana', 'Hemant', 'US'])
    expect(scoreVoice(voices[2], 'hi')).toBeLessThan(0) // wrong language never chosen
    expect(scoreVoice({ name: 'Microsoft Neerja Online (Natural) - English (India)', lang: 'en-IN' }, 'en')).toBeGreaterThan(
      scoreVoice({ name: 'Microsoft Ravi - English (India)', lang: 'en-IN' }, 'en'),
    )
  })
})

describe('settings', () => {
  it('deletes everything stored about the person', async () => {
    const user = userEvent.setup()
    renderApp()
    await user.click(screen.getByRole('button', { name: /मैं हरियाणा का किसान हूँ/ }))
    await user.click(screen.getByRole('button', { name: 'आवाज़ की सेटिंग' }))
    await user.click(screen.getByRole('button', { name: 'मेरी जानकारी मिटाएं' }))
    expect(screen.queryByText(/आपकी उम्र कितनी है/)).not.toBeInTheDocument()
    expect(screen.getByText('आपकी जानकारी मिटा दी गई')).toBeInTheDocument()
    expect(localStorage.getItem('yojana-finder:v1')).not.toContain('Haryana')
  })
})

describe('stored data', () => {
  it('ignores tampered or unknown values', () => {
    const state = loadState(
      JSON.stringify({
        lang: 'fr',
        saved: ['pm-kisan', 'not-a-scheme'],
        applications: [{ schemeId: 'evil', step: 9 }, { schemeId: 'kcc', step: 99, ref: '<img src=x>' }],
        docs: { 'pm-kisan': [0, 'x', 500] },
      }),
    )
    expect(state.lang).toBe('hi')
    expect(state.saved).toEqual(['pm-kisan'])
    expect(state.applications).toHaveLength(1)
    expect(state.applications[0]).toMatchObject({ schemeId: 'kcc', step: 3, ref: 'imgsrcx' })
    expect(state.docs['pm-kisan']).toEqual([0])
    expect(loadState('{not json')).toBe(initialState)
  })
})
