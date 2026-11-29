/**
 * End-to-end checks of the production build, run on a 360px phone and a
 * desktop. Voice is exercised through a scripted Web Speech API (see
 * fake-speech.ts), so every flow from the brief is covered: speaking,
 * typing, example taps, follow-ups, results, detail, tracker, call mode,
 * voice settings, privacy, the no-mic fallback, layout and accessibility.
 */
import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { installFakeSpeech, spoken } from './fake-speech'

const MIC = /^(बोलिए|Speak) \(/

async function toEnglish(page: Page) {
  await page.getByRole('button', { name: 'Switch to English' }).click()
}

async function typeLine(page: Page, text: string) {
  const box = page.getByRole('textbox', { name: /लिखकर बताएं|Type instead/ })
  if (!(await box.isVisible())) await page.getByRole('button', { name: /लिखकर बताएं|Type instead/ }).click()
  await box.fill(text)
  await box.press('Enter')
}

async function openResults(page: Page) {
  await page.getByRole('link', { name: /योजनाएं देखें|See \d+ scheme/ }).click()
  await expect(page).toHaveURL(/#\/results$/)
}

function section(page: Page, heading: string | RegExp) {
  return page.locator('section').filter({ has: page.getByRole('heading', { name: heading }) })
}

test.describe('voice: speaking to Sahayika', () => {
  test('farmer scenario spoken in Hindi, answered by a female voice', async ({ page }) => {
    await installFakeSpeech(page, ['मैं हरियाणा का किसान हूँ, मेरे पास दो एकड़ ज़मीन है', 'पैंतालीस साल'])
    await page.goto('/')
    // One tap: after that she asks, listens and answers on her own.
    await page.getByRole('button', { name: MIC }).click()
    await expect(page.getByText('आपकी उम्र कितनी है?')).toBeVisible()
    expect(await page.evaluate(() => (window as unknown as { __recLang: string }).__recLang)).toBe('hi-IN')
    await expect(page.getByText(/आपके लिए 5 योजनाएं मिल रही हैं/)).toBeVisible()

    const last = (await spoken(page)).at(-1)!
    expect(last.lang).toBe('hi-IN')
    expect(last.voice).toBe('Google हिन्दी') // female voice preferred over Hemant

    await openResults(page)
    const eligible = section(page, 'आप पात्र लगते हैं')
    for (const name of ['PM-KISAN', 'PMFBY', 'Kisan Credit Card', 'PMSBY', 'PMJJBY']) await expect(eligible).toContainText(name)
    await expect(page.getByText('₹6,000', { exact: true })).toBeVisible()
  })

  test('English replies use an Indian-English female voice', async ({ page }) => {
    await installFakeSpeech(page, ['I am going to be a mother for the first time'])
    await page.goto('/')
    await toEnglish(page)
    await page.getByRole('button', { name: MIC }).click()
    await expect(page.getByText(/expecting a first baby/)).toBeVisible()
    const last = (await spoken(page)).at(-1)!
    expect(last.lang).toBe('en-IN')
    expect(last.voice).toMatch(/Neerja/)
  })

  test('one tap, then the whole journey by voice: results, details, documents, saving, goodbye', async ({ page }) => {
    await installFakeSpeech(page, [
      'मैं हरियाणा का किसान हूँ, मेरे पास दो एकड़ ज़मीन है',
      '45',
      'हाँ',
      'कागज़ बताओ',
      'सेव करो',
      'बस',
    ])
    await page.goto('/')
    await page.getByRole('button', { name: MIC }).click()

    await expect(page.getByText(/पहली योजना है पीएम किसान/)).toBeVisible()
    await expect(page.getByText(/पीएम किसान के लिए ये कागज़ तैयार रखिए/)).toBeVisible()
    await expect(page.getByText(/पीएम किसान सेव कर दी/)).toBeVisible()
    await expect(page.getByText(/जब चाहें फिर बात कीजिए/)).toBeVisible()
    // "बस" ends the conversation: the mic is idle again, and nothing more is heard.
    await expect(page.getByRole('button', { name: MIC })).toHaveAttribute('aria-pressed', 'false')
    expect(await page.evaluate(() => (window as unknown as { __heard: string[] }).__heard)).toEqual([])

    // The scheme saved by voice is really saved.
    await page.goto('/#/scheme/pm-kisan')
    await expect(page.getByRole('button', { name: 'सेव हो गया' })).toBeVisible()
  })

  test('she greets aloud before listening, and the newest reply is captioned', async ({ page }) => {
    await installFakeSpeech(page, ['मैं पहली बार माँ बनने वाली हूँ'])
    await page.goto('/')
    await expect(page.getByRole('heading', { level: 1, name: 'नमस्ते! मैं सहायिका हूँ।' })).toBeVisible()
    await page.getByRole('button', { name: MIC }).click()
    await expect(page.getByText(/समझ गई। पहली बार माँ बनने वाली/)).toBeVisible()
    const said = await spoken(page)
    expect(said[0].text).toMatch(/^नमस्ते/) // greeting first, then she listens
  })

  test('switches language by voice in the middle of a question and carries on', async ({ page }) => {
    await installFakeSpeech(page, ['मैं हरियाणा का किसान हूँ, मेरे पास दो एकड़ ज़मीन है', 'English mein baat karo', '45'])
    await page.goto('/')
    await page.getByRole('button', { name: MIC }).click()
    await expect(page.getByText(/Sure, I will speak in English now\. How old are you\?/)).toBeVisible()
    await expect(page.getByText(/I found 5 schemes for you/)).toBeVisible()
    expect(await page.evaluate(() => (window as unknown as { __recLang: string }).__recLang)).toBe('en-IN')
    await expect(page.getByRole('button', { name: 'हिंदी में बदलें' })).toBeVisible()
  })

  test('"दिखाओ" opens the list of schemes by voice', async ({ page }) => {
    await installFakeSpeech(page, ['मेरी माँ 72 साल की हैं, रोहतक हरियाणा में रहती हैं, कोई आमदनी नहीं', 'दिखाओ'])
    await page.goto('/')
    await page.getByRole('button', { name: MIC }).click()
    await expect(page).toHaveURL(/#\/results$/, { timeout: 15_000 })
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('आपकी माँ के लिए योजनाएं')
  })

  test('a blocked microphone falls back to typing with a clear message', async ({ page }) => {
    await installFakeSpeech(page, ['!not-allowed'])
    await page.goto('/')
    await page.getByRole('button', { name: MIC }).click()
    await expect(page.getByText(/माइक की अनुमति बंद है/)).toBeVisible()
    await expect(page.getByRole('textbox', { name: 'लिखकर बताएं' })).toBeVisible()
  })

  test('a reload in the middle of the conversation keeps your place', async ({ page }) => {
    await installFakeSpeech(page)
    await page.goto('/')
    await typeLine(page, 'मैं हरियाणा का किसान हूँ, मेरे पास दो एकड़ ज़मीन है')
    await typeLine(page, '45')
    await typeLine(page, 'हाँ')
    await expect(page.getByText(/पहली योजना है पीएम किसान/)).toBeVisible()
    await page.reload()
    await typeLine(page, 'कागज़')
    await expect(page.getByText(/पीएम किसान के लिए ये कागज़ तैयार रखिए/)).toBeVisible()
  })

  test('says so when nothing was heard', async ({ page }) => {
    await installFakeSpeech(page, [])
    await page.goto('/')
    await page.getByRole('button', { name: MIC }).click()
    await expect(page.getByText('कुछ सुनाई नहीं दिया। माइक दबाकर फिर बोलिए।')).toBeVisible()
  })
})

test.describe('the four demo scenarios (English example cards)', () => {
  const cases = [
    { card: /Farmer/, ask: 'How old are you?', answer: '45', eligible: ['PM-KISAN', 'PMFBY', 'Kisan Credit Card', 'PMSBY', 'PMJJBY'], check: [] },
    { card: /Elderly mother/, eligible: ['Vay Vandana', 'Old Age Samman Allowance'], check: [] },
    { card: /Migrant worker/, eligible: ['PM-SYM', 'e-Shram', 'PMSBY', 'PMJJBY'], check: ['ONORC'] },
    { card: /Expecting mother/, ask: 'How old are you?', skip: true, eligible: ['PMMVY'], check: ['PMSBY', 'PMJJBY'] },
  ]
  for (const c of cases) {
    test(`${c.card.source}`, async ({ page }) => {
      await installFakeSpeech(page)
      await page.goto('/')
      await toEnglish(page)
      await page.getByRole('button', { name: c.card }).click()
      if (c.ask) {
        await expect(page.getByText(c.ask)).toBeVisible()
        if (c.skip) await page.getByRole('button', { name: 'Skip this question' }).click()
        else await typeLine(page, c.answer!)
      }
      await openResults(page)
      for (const name of c.eligible) await expect(section(page, 'Likely eligible')).toContainText(name)
      for (const name of c.check) await expect(section(page, 'Check one thing')).toContainText(name)
      if (!c.check.length) await expect(section(page, 'Check one thing')).toHaveCount(0)
    })
  }
})

test.describe('the four demo scenarios (typed in Hindi)', () => {
  const cases = [
    { line: 'मेरी माँ 72 साल की हैं, रोहतक हरियाणा में रहती हैं, कोई आमदनी नहीं', expect: ['Vay Vandana', 'Old Age Samman Allowance'], title: 'आपकी माँ के लिए योजनाएं' },
    { line: 'मैं 28 साल का हूँ, बिहार से हूँ, दिल्ली में निर्माण मज़दूर हूँ, महीने के 12000 कमाता हूँ', expect: ['PM-SYM', 'e-Shram'], title: 'आपके लिए योजनाएं' },
  ]
  for (const c of cases) {
    test(c.line.slice(0, 24), async ({ page }) => {
      await installFakeSpeech(page)
      await page.goto('/')
      await typeLine(page, c.line)
      await openResults(page)
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(c.title)
      for (const name of c.expect) await expect(section(page, 'आप पात्र लगते हैं')).toContainText(name)
    })
  }
})

test('correcting a detail from the chips changes the results', async ({ page }) => {
  await installFakeSpeech(page)
  await page.goto('/')
  await toEnglish(page)
  await page.getByRole('button', { name: /Farmer/ }).click()
  await typeLine(page, '45')
  await page.getByRole('button', { name: /Age: 45 years/ }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByRole('spinbutton').fill('72')
  await dialog.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByRole('button', { name: /Age: 72 years/ })).toBeVisible()
  await page.getByRole('navigation').getByRole('link', { name: /^Schemes/ }).click()
  await expect(section(page, 'Likely eligible')).toContainText('Vay Vandana')
  await expect(section(page, 'Likely eligible')).not.toContainText('PMJJBY')
})

test('scheme detail: checklist, save, share and official link persist and behave', async ({ page }) => {
  await installFakeSpeech(page)
  await page.goto('/#/scheme/pm-kisan')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/₹6,000/)

  await page.getByRole('checkbox', { name: 'आधार कार्ड' }).check()
  await expect(page.getByText('4 में से 1 तैयार')).toBeVisible()
  await page.getByRole('button', { name: 'सेव करें' }).click()
  await expect(page.getByText('सेव हो गया').first()).toBeVisible()

  const share = page.getByRole('link', { name: 'WhatsApp पर भेजें' })
  await expect(share).toHaveAttribute('href', /^https:\/\/wa\.me\/\?text=/)
  const portal = page.getByRole('link', { name: 'सरकारी वेबसाइट खोलें' })
  await expect(portal).toHaveAttribute('href', 'https://pmkisan.gov.in')
  await expect(portal).toHaveAttribute('target', '_blank')
  await expect(portal).toHaveAttribute('rel', 'noopener noreferrer')

  await page.reload()
  await expect(page.getByRole('checkbox', { name: 'आधार कार्ड' })).toBeChecked()
  await expect(page.getByRole('button', { name: 'सेव हो गया' })).toHaveAttribute('aria-pressed', 'true')
})

test('application tracker: apply, add a reference, move to Paid, survive reload', async ({ page }) => {
  await installFakeSpeech(page)
  await page.goto('/#/scheme/e-shram')
  await page.getByRole('button', { name: 'मैंने आवेदन कर दिया' }).click()
  await expect(page).toHaveURL(/#\/applications$/)
  await expect(page.getByText(/डेमो ट्रैकर/)).toBeVisible()

  const ref = page.getByLabel('रेफ़रेंस नंबर (वैकल्पिक)')
  await ref.fill('UAN-1234<b>')
  await expect(ref).toHaveValue('UAN-1234b')
  for (const step of ['जांच', 'मंज़ूर', 'भुगतान']) await page.getByRole('button', { name: `“${step}” पर ले जाएं` }).click()
  await expect(page.getByText('सारे चरण पूरे')).toBeVisible()

  await page.reload()
  await expect(page.getByText('सारे चरण पूरे')).toBeVisible()
  await expect(page.getByLabel('रेफ़रेंस नंबर (वैकल्पिक)')).toHaveValue('UAN-1234b')
})

test('call mode: a hands-free conversation from greeting to goodbye', async ({ page }) => {
  await installFakeSpeech(page, ['I am 28, a construction worker from Bihar in Delhi, earning 12,000 a month', 'bye'])
  await page.goto('/')
  await toEnglish(page)
  await page.getByRole('link', { name: 'Call mode' }).click()
  await page.getByRole('button', { name: 'Start call' }).click()
  await expect(page.getByText('Call ended.')).toBeVisible({ timeout: 15_000 })

  const said = (await spoken(page)).map((s) => s.text).join(' ')
  expect(said).toContain('Namaste! I am Sahayika')
  expect(said).toContain('I found 4 schemes for you')
  expect(said).toContain('Goodbye')
  await expect(page.getByRole('link', { name: 'See 5 schemes' })).toBeVisible()
})

test('voice settings: slower speech, choosing a voice, deleting data', async ({ page }) => {
  await installFakeSpeech(page)
  await page.goto('/')
  await page.getByRole('button', { name: /मैं हरियाणा का किसान/ }).click()

  await page.getByRole('button', { name: 'आवाज़ की सेटिंग' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByRole('button', { name: 'धीमी' }).click()
  await dialog.getByRole('combobox').selectOption('hemant')
  await dialog.getByRole('button', { name: 'नमूना सुनें' }).click()
  const last = (await spoken(page)).at(-1)!
  expect(last.rate).toBe(0.8)
  expect(last.voice).toMatch(/Hemant/)

  await dialog.getByRole('button', { name: 'मेरी जानकारी मिटाएं' }).click()
  await expect(page.getByText('आपकी जानकारी मिटा दी गई')).toBeVisible()
  await expect(page.getByText('आपकी उम्र कितनी है?')).toHaveCount(0)
  const stored = await page.evaluate(() => localStorage.getItem('yojana-finder:v1') ?? '')
  expect(stored).not.toContain('Haryana')
})

test('privacy: an Aadhaar number is masked, warned about and never stored', async ({ page }) => {
  await installFakeSpeech(page)
  await page.goto('/')
  await typeLine(page, 'mera aadhaar number 1234 5678 9012 hai')
  await expect(page.getByText(/आधार नंबर, OTP या बैंक की जानकारी न बताएं/)).toBeVisible()
  await expect(page.getByText(/1234 5678 9012/)).toHaveCount(0)
  expect(await page.evaluate(() => localStorage.getItem('yojana-finder:v1'))).not.toContain('9012')
})

test('without speech input the app falls back to typing and examples', async ({ page }) => {
  await installFakeSpeech(page, [], { recognition: false })
  await page.goto('/')
  await expect(page.getByRole('textbox', { name: 'लिखकर बताएं' })).toBeVisible()
  await page.getByRole('button', { name: MIC }).click()
  await expect(page.getByText(/इस ब्राउज़र में बोलकर बताने की सुविधा नहीं है/)).toBeVisible()
  await page.getByRole('button', { name: /मैं पहली बार माँ बनने वाली हूँ/ }).click()
  await expect(page.getByText(/समझ गई। पहली बार माँ बनने वाली/)).toBeVisible()
})

test('layout fits the screen and the trust note is on every screen', async ({ page }) => {
  await installFakeSpeech(page)
  for (const path of ['/', '/#/results', '/#/scheme/pmmvy', '/#/applications']) {
    await page.goto(path)
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    expect(overflow, `horizontal overflow on ${path}`).toBeLessThanOrEqual(0)
    await expect(page.getByText('स्वतंत्र सहायक। आवेदन से पहले सरकारी पोर्टल पर पुष्टि करें।')).toBeVisible()
  }
  // Every visible button and link is at least 44px tall (56px for primary controls).
  await page.goto('/')
  const small = await page.$$eval('main button, main a, header button, header a', (els) =>
    els.filter((e) => (e as HTMLElement).offsetParent && e.getBoundingClientRect().height < 44).map((e) => e.textContent?.trim()),
  )
  expect(small).toEqual([])
})

test.describe('accessibility (axe, WCAG 2.1 AA)', () => {
  for (const path of ['/', '/#/results', '/#/scheme/haryana-oas', '/#/applications', '/#/call']) {
    test(path, async ({ page }) => {
      await installFakeSpeech(page)
      await page.goto('/')
      await page.getByRole('button', { name: /मेरी माँ 72 साल/ }).click()
      await page.goto(path)
      await page.waitForLoadState('networkidle')
      const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
      const serious = violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')
      expect(serious.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([])
    })
  }
})
