# Yojana Finder · योजना खोजें

**Speak in Hindi or English. Find the government schemes you likely qualify for.**

**Live:** https://yojana-finder-omega.vercel.app · **Code:** https://github.com/saffa-mu/yojana-finder

Yojana Finder is a voice-first web app for people in India who struggle with
government portals: farmers, elders, women, migrant workers and low-income
families. You describe your situation the way you would to a neighbour:

> “मैं हरियाणा का किसान हूँ, मेरे पास दो एकड़ ज़मीन है”

The app understands it, asks at most three short follow-up questions, and
tells you which schemes fit, **why** each one fits, what money or cover it
gives, which documents to keep ready, and where to apply. Every answer is
shown on screen and read aloud.

It runs entirely in the browser. **No login, no API keys, no backend, no data
leaves the device.** It never invents a scheme, rule or amount: every answer
comes from a seeded catalogue of real schemes with machine-readable rules and
official `gov.in` links.

---

## Run it

### With Docker (one command)

```bash
docker compose up --build
```

Open **http://localhost:3000**. No `.env` file or keys are needed.

To stop it: `docker compose down`.

### Without Docker

Requires Node.js 20.19+ or 22.12+.

```bash
npm ci
npm run dev        # http://localhost:3000
```

Production build and preview:

```bash
npm run build
npm run preview    # http://localhost:3000
```

### Voice support

Speech input uses the browser's Web Speech API: **Chrome or Edge** (desktop
or Android) work best. Allow the microphone when asked. In browsers without
speech input (for example Firefox) the app automatically shows a text box
and tappable example sentences, so every flow still works.

---

## Try the four demo scenarios

Tap an example on the home screen, or say it:

| Say this | What happens |
| --- | --- |
| “मैं हरियाणा का किसान हूँ, मेरे पास दो एकड़ ज़मीन है” | Asks your age, then shows PM-KISAN, Fasal Bima, Kisan Credit Card and the insurance schemes that fit your age |
| “Meri maa 72 saal ki hain, Rohtak, Haryana mein rehti hain, koi income nahi” | Ayushman Vay Vandana (₹5 lakh health cover) and Haryana Old Age Samman Allowance (₹3,200/month) |
| “I am 28, a construction worker from Bihar in Delhi, earning 12,000 a month” | e-Shram, PM Shram Yogi Maandhan, both ₹2 lakh insurance schemes, and ration portability under **Check one thing** |
| “मैं पहली बार माँ बनने वाली हूँ” | PM Matru Vandana Yojana (₹5,000) |

Each works in Hindi (Devanagari), Hinglish and English. Switch हिंदी ⇄ English
at any time: the whole conversation re-renders in the new language.

---

## What's in the prototype

| Screen | What it does |
| --- | --- |
| **Talk** | A hands-free conversation. Tap the turmeric **बोलिए (Speak)** mic once: Sahayika greets you aloud, a soft chime says “your turn”, and from then on she listens, answers and listens again by herself. The sentence she is reading is highlighted (live captions), the scheme she is describing appears as a card, and a status line shows whose turn it is. Tap the mic to interrupt or pause. Typing and example cards still work. |
| **Voice commands** | After the results everything works by voice, in Hindi, Hinglish or English: “हाँ” (next step), “अगली”, “कागज़”, “आवेदन कैसे करें”, a scheme’s name or position (“तीसरी वाली”), “सेव करो”, “फिर से बोलो”, “दिखाओ”, “किसी और के लिए”, “English mein baat karo”, and “बस” to finish. |
| **What I understood** | Every fact picked up (state, work, age, land, income, pregnancy…) as an editable chip. Tap to correct or remove; add a missed detail. |
| **Schemes** | Totals of yearly cash and insurance covers. **Likely eligible** (green) and **Check one thing** (amber, naming the unknown condition). Each row: category icon, plain-language title, official name, and why it matched. |
| **Scheme detail** | Eligibility marked against what you said, a tickable documents checklist, how to apply online (official link) and in person (CSC, bank, Anganwadi, panchayat), Read aloud, Save, Share on WhatsApp. |
| **Applications** | Mark a scheme as applied, add a reference number, move it along Applied → Verification → Approved → Paid. Clearly labelled as a demo tracker. Saved schemes appear here too. |
| **Call mode** | Hands-free loop that simulates the phone-call channel: it speaks, listens, understands and speaks again until you say “bye”. |
| **Voice and privacy** | Sahayika reads answers in a warm female voice, chosen automatically (Google हिन्दी, Microsoft Swara or Kalpana for Hindi; Neerja or Heera for Indian English). Pick another voice, slow it down for elders, hear a sample, or delete everything stored on the device. |

**Also:**

* **Works offline** after the first visit (service worker caches only the app's own files) and can be installed to the home screen.
* **Illustrated icons**: every scheme category has its own two-tone drawing, so people who cannot read the title still recognise farming, health or mother and child.
* **Benefit at a glance**: each scheme shows its money or cover as a badge (₹6,000 / साल, ₹2 लाख कवर).
* **One responsive layout**: full screen on a 360px phone, a centred readable column on tablets and desktops (useful for CSC operators and NGO staff helping people).

---

## How it works

```
 speech / typing / example chip
            │
            ▼
   Web Speech API (hi-IN / en-IN)          ← browser, no key
            │  transcript
            ▼
   normalize()   Devanagari digits, nukta, number words (दो → 2, seventy two → 72)
            │
            ▼
   parseUtterance()   rule-based extractors for Hindi, Hinglish, English
            │  { state, occupation, age, landAcres, monthlyIncome, pregnant, … }
            ▼
   conversation.respond()   merge facts → choose ≤ 3 follow-ups → structured reply
            │
            ▼
   eligibility.evaluateAll()   declarative rules from schemes.json
            │  eligible / check one thing / not eligible, rule by rule
            ▼
   i18n.renderReply()   text in the chosen language → screen + speechSynthesis
```

**Why rule-based and not an LLM?** The brief allows an LLM only to extract a
profile and phrase replies from seeded data. Judges and users run the app
without keys, so the deterministic parser is the path that always works. It
is fast, offline, fully tested and cannot hallucinate a benefit. An LLM can be
added later behind the same `parseUtterance` interface as an optional upgrade
(see `.env.example`).

### Eligibility rules are data

Each scheme in [`src/data/schemes.json`](src/data/schemes.json) carries rules
like:

```json
{ "field": "age", "op": "between", "value": [18, 40], "role": "required" }
```

* **key**: must be known and true for the scheme to appear at all (a maternity scheme is not shown to someone we know nothing about).
* **required**: if unknown, the scheme is shown under **Check one thing**, naming the condition.
* **exclusion**: if known and true, the person is excluded (e.g. income-tax payers for PM-KISAN); if unknown it is shown as a note.

The same rule objects generate the eligibility bullets, the "why it matches"
reasons, the follow-up questions and the "doesn't match" explanations, so
what the app says always agrees with what it computed.

### Follow-up questions

After each utterance the engine looks at every scheme in **Check one thing**
and asks about the unknown field that would settle the most of them (age,
then land, then income). It never asks more than three questions, never asks
the same thing twice, re-asks once if it did not understand, and always lets
the person skip.

---

## Schemes in the catalogue

| Scheme | Benefit | Official site |
| --- | --- | --- |
| PM-KISAN | ₹6,000/year in three instalments | pmkisan.gov.in |
| PM Fasal Bima Yojana | Crop insurance; farmer premium at most 2% kharif, 1.5% rabi, 5% commercial | pmfby.gov.in |
| Kisan Credit Card | Crop loans up to ₹3 lakh, effectively 4% with timely repayment | myscheme.gov.in |
| Ayushman Vay Vandana | Age 70+, any income: ₹5 lakh/year free hospital treatment | beneficiary.nha.gov.in |
| Haryana Old Age Samman Allowance | Haryana residents 60+, family income up to ₹3 lakh: ₹3,200/month | saralharyana.gov.in |
| PM Shram Yogi Maandhan | Unorganised workers 18–40 earning up to ₹15,000/month, not in EPF/ESIC: ₹3,000/month pension after 60 | maandhan.in |
| e-Shram | Unorganised workers 16–59: free registration | eshram.gov.in |
| PM Suraksha Bima | Age 18–70: ₹2 lakh accident cover for ₹20/year | jansuraksha.gov.in |
| PM Jeevan Jyoti Bima | Age 18–50: ₹2 lakh life cover for ₹436/year | jansuraksha.gov.in |
| PM Matru Vandana | ₹5,000 for the first child; ₹6,000 if the second is a girl | pmmvy.wcd.gov.in |
| One Nation One Ration Card | Collect ration at any ration shop in India | nfsa.gov.in |

Amounts and rules are a snapshot for the prototype. The app tells people to
confirm on the official portal before applying.

---

## Trust, privacy and security

* **No personal data leaves the device.** There is no server. Conversation, saved schemes, document ticks and the tracker live in `localStorage`. *Start over* clears the conversation; *Delete my data* (voice settings) clears everything.
* **Never asks for Aadhaar, OTP or bank details.** If someone says something that looks like an Aadhaar number, account number or OTP, the app warns them and masks it (`••••`) before it is shown or stored.
* **Official links only.** Scheme links are validated at start-up and in tests: `https://` and a `.gov.in` host (plus `maandhan.in`). External links use `rel="noopener noreferrer"`.
* **Strict Content Security Policy** (`default-src 'self'`, no inline scripts, no third-party requests), `X-Frame-Options: DENY`, `nosniff`, a tight `Permissions-Policy` (microphone only for this site). Same headers in [`nginx/security-headers.conf`](nginx/security-headers.conf) and [`vercel.json`](vercel.json).
* **No raw HTML rendering.** All text goes through React; `dangerouslySetInnerHTML` is banned by lint.
* **Stored data is validated on load**, so a tampered `localStorage` value cannot crash the app or inject content. Reference numbers accept only letters, digits, `-` and `/`.
* **Container hardening:** non-root nginx, read-only filesystem, `no-new-privileges`, health check at `/healthz`.
* Footer on every screen: *Independent helper. Confirm on the official portal before applying.* It also says applying is free and needs no agent. No real submissions are made.

## Accessibility

* Built for low literacy: every reply is read aloud, there are minimal words on screen, and no typing is required.
* 18px body text, 56px minimum tap targets, and Mukta (bundled, Devanagari + Latin) for both scripts.
* WCAG AA contrast. The brief's green and amber are used for rules and dots; darker shades of each carry small text.
* Visible keyboard focus, skip link, `aria-live` chat, labelled controls, native `<dialog>` for edits.
* `prefers-reduced-motion` stops the mic pulse and all transitions.
* Works from 360px phones up. On desktop it renders as a phone-width column.

---

## Quality checks

```bash
npm run check     # typecheck + lint + unit tests + production build
npm test          # unit and component tests only
npm run e2e       # end-to-end tests in a real browser (phone + desktop)
```

`npm run e2e` uses the installed Microsoft Edge by default; run
`npx playwright install chromium` once and set `PW_CHANNEL=chromium` (or
`chrome`) to use another browser.

### End-to-end tests (Playwright, 28 tests × phone and desktop = 56 runs)

They run against the real production build. Voice is exercised through a
scripted Web Speech API ([`e2e/fake-speech.ts`](e2e/fake-speech.ts)), so the
mic, the female reading voice and call mode are tested without a microphone:

* Speaking the farmer story in Hindi, answering the age question, and getting 5 schemes read aloud by **Google हिन्दी** (chosen over a male voice), all from one mic tap.
* One tap, then the whole journey by voice: results → scheme details → documents → “सेव करो” (really saved) → “बस” ends the conversation.
* She greets aloud before listening; switching to English by voice mid-question re-asks it in English and moves recognition to en-IN; “दिखाओ” opens the list; a blocked microphone falls back to typing; a reload mid-conversation keeps your place.
* English replies read by **Neerja**; "nothing heard" handling.
* All four demo stories by example card (English) and typed (Hindi), checked against the expected **Likely eligible** and **Check one thing** lists.
* Editing a chip (age 45 → 72) changes the results.
* Scheme detail: documents checklist and Save survive a reload, WhatsApp share link, official link opens safely.
* Tracker: apply, sanitised reference number, Applied → Paid, survives a reload.
* Call mode: greeting → hears the worker story → reads 4 schemes → “bye” ends the call.
* Settings: slow speech (rate 0.8), choosing a voice, Delete my data.
* Privacy: an Aadhaar number is masked, warned about and never stored.
* No speech support: typing box and examples take over.
* Layout: no horizontal scrolling at 360px, trust note on every screen, every control ≥ 44px tall.
* **Accessibility: axe-core WCAG 2.1 AA scan of every screen, zero serious or critical issues.**

### Unit and component tests (Vitest + Testing Library, 55 tests)

* All four demo scenarios in Devanagari Hindi, Hinglish and English, end to end through the conversation engine.
* Parser edge cases: negation (“ration card nahi hai”), durations not read as ages (“5 saal se”), number words, Indian number formats.
* Eligibility: exclusions, unknown vs failed rules, totals.
* Follow-up policy: maximum three questions, no repeats, re-ask once.
* Privacy: Aadhaar and OTP masking in the UI and in storage.
* Catalogue integrity: every link official, every text in both languages.
* UI flows in jsdom (no speech API, which proves the typing fallback): example → follow-up → results → detail, language switch, tracker, delete my data, tampered storage.
* Voice choice: a natural female voice in the right language always ranks first.

GitHub Actions runs all of this on every push: typecheck, lint, unit tests
and build; the Playwright suite in Chromium; and a Docker build that checks
the app, the health endpoint and the security headers on port 3000
([`.github/workflows/ci.yml`](.github/workflows/ci.yml)).

---

## From prototype to product

The code is split so each part can grow on its own:

| Next step | Where it plugs in |
| --- | --- |
| More schemes, more states | Add entries to `src/data/schemes.json`. Rules are data; the tests reject non-government links and missing translations. Later, load the same JSON from an API or CMS instead of bundling it. |
| More languages (Tamil, Bengali, Marathi…) | Add a language to `Lang`, its strings to `src/i18n.ts`, its words to `src/engine/lexicon.ts`, and its locale (`ta-IN`) in `src/voice/speech.ts`. |
| Smarter understanding | Put an LLM or Indic speech model behind `parseUtterance()` in `src/engine/parser.ts`. It must return the same `Profile` facts, so eligibility, follow-ups and the UI stay unchanged, and the rule parser stays as the offline fallback. |
| Real phone calls and WhatsApp | Call mode already runs the whole loop through `respond()` in `src/engine/conversation.ts`; a telephony or WhatsApp webhook can call the same function on a server. |
| Accounts and real application tracking | Swap the `localStorage` persistence in `src/state/store.tsx` for an API; screens only talk to the store. |
| New screens | Add a route in `src/router.ts` and a component in `src/screens/`. |

---

## Project structure

```
src/
  data/
    schemes.json        seeded catalogue: rules, documents, official links
    types.ts            Profile, Scheme, Rule types
  engine/
    text.ts             normalisation, number words, rupee formatting
    lexicon.ts          spoken vocabulary: states, cities, jobs, negations
    parser.ts           utterance → profile facts; secret masking
    eligibility.ts      rule evaluation, grouping, benefit totals
    conversation.ts     merge facts, choose follow-ups, structured replies
    engine.test.ts
  voice/speech.ts       Web Speech API recognition + synthesis, female-voice ranking (no key)
  pwa.ts                offline service worker registration (public/sw.js)
  state/store.tsx       app state, localStorage with validation
  i18n.ts               every UI string and reply in Hindi and English
  components/           header, illustrated icons, chips + edit dialog, scheme rows,
                        settings sheet, desktop about panel, shared UI
  screens/              Home, Results, SchemeDetail, Applications, Call
  App.tsx, App.test.tsx
nginx/                  production server config and security headers
Dockerfile              multi-stage build → non-root nginx on port 3000
docker-compose.yml      one-command run
vercel.json             Vercel build settings and headers
```

## What it depends on

| Dependency | Used for | If it gets costly or stops working |
| --- | --- | --- |
| Browser Web Speech API (Google / Microsoft speech services inside Chrome / Edge) | Speech to text | Free to us. If unavailable, the app falls back to typing and tap-to-choose examples automatically. Can be swapped for an open model (e.g. AI4Bharat IndicConformer, Whisper) behind the same hook. |
| Browser `speechSynthesis` | Reading replies aloud | Free and on-device. If no voice exists, text stays on screen. |
| Scheme catalogue (`schemes.json`) | All eligibility and benefit facts | Ours; no external API. Kept current by editing one JSON file, which is validated by tests. |
| Optional LLM (not used in this prototype) | Free-form understanding | The rule-based parser already covers the core flows, so the app never depends on a paid model. |

## Deploying

The app is a static site. On **Vercel**, import the repo and deploy; settings
come from `vercel.json`. Any static host works: serve `dist/` after
`npm run build`.

## License

MIT. See [LICENSE](LICENSE).

---

*Independent helper, not affiliated with the Government of India. Confirm on
the official portal before applying. Applying for these schemes is free.*
