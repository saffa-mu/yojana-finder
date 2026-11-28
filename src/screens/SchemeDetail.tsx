/**
 * Scheme detail: eligibility bullets (marked against what the person said),
 * a tickable documents checklist, how to apply online and in person, and
 * Read aloud / Save / Share on WhatsApp / I have applied.
 */
import { ArrowLeft, Bookmark, BookmarkCheck, CircleCheck, CircleHelp, CircleX, Dot, ExternalLink, Info, MapPin, MessageCircle, Volume2 } from 'lucide-react'
import { CATEGORY_TONE, CategoryGlyph } from '../components/icons'
import { Button, LinkButton, Section, TrustNote } from '../components/ui'
import type { RuleResult } from '../data/types'
import { evaluateScheme, getScheme } from '../engine/eligibility'
import { ruleLabel, shareText } from '../i18n'
import { href, navigate } from '../router'
import { useStore } from '../state/store'
import { speak } from '../voice/speech'

function RuleLine({ result, known }: { result: RuleResult; known: boolean }) {
  const { state, t } = useStore()
  const label = ruleLabel(result.rule, state.lang)
  let icon = <Dot aria-hidden="true" className="size-6 text-muted" />
  let note: string | null = null
  if (known) {
    if (result.outcome === 'pass') icon = <CircleCheck aria-hidden="true" className="size-6 text-leaf" />
    else if (result.outcome === 'fail') icon = <CircleX aria-hidden="true" className="size-6 text-muted" />
    else if (result.rule.role === 'exclusion') icon = <Info aria-hidden="true" className="size-6 text-muted" />
    else {
      icon = <CircleHelp aria-hidden="true" className="size-6 text-amber" />
      note = t.check
    }
  }
  return (
    <li className="flex items-start gap-3 py-2">
      <span className="mt-0.5 shrink-0">{icon}</span>
      <span className={result.outcome === 'fail' && known ? 'text-muted line-through decoration-1' : ''}>
        {note && <span className="font-semibold text-amber-ink">{note}: </span>}
        {label}
      </span>
    </li>
  )
}

export function SchemeDetail({ id }: { id: string }) {
  const { state, t, toggleSave, toggleDoc, apply, notify } = useStore()
  const { lang } = state
  const scheme = getScheme(id)

  if (!scheme) {
    return (
      <div className="px-4 pt-8">
        <p className="text-lg">{t.notFound}</p>
        <LinkButton href={href({ name: 'results' })} variant="secondary" className="mt-4">
          {t.back}
        </LinkButton>
      </div>
    )
  }

  const profile = state.convo.profile
  const known = Object.keys(profile).length > 0
  const match = evaluateScheme(scheme, profile)
  const ticked = state.docs[scheme.id] ?? []
  const isSaved = state.saved.includes(scheme.id)
  const applied = state.applications.some((a) => a.schemeId === scheme.id)

  const status =
    known && match.status === 'eligible'
      ? { text: t.likelyEligible, cls: 'bg-leaf-soft text-leaf-ink' }
      : known && match.status === 'check'
        ? { text: t.checkOne, cls: 'bg-amber-soft text-amber-ink' }
        : null

  const readAloud = () =>
    speak(
      [
        scheme.title[lang],
        scheme.benefit[lang],
        `${t.whoCanGet}: ${scheme.rules.map((r) => ruleLabel(r, lang)).join(', ')}.`,
        `${t.documents}: ${scheme.documents.map((d) => d[lang]).join(', ')}.`,
        `${t.howToApply}: ${scheme.apply.offline[lang]}`,
      ].join(' '),
      lang,
    )

  return (
    <>
      <article className="px-4 pb-8 pt-3">
        <a href={href({ name: 'results' })} className="-ml-2 inline-flex min-h-14 items-center gap-1.5 rounded-xl px-2 text-base font-semibold text-brand">
          <ArrowLeft aria-hidden="true" className="size-5" />
          {t.back}
        </a>

        <header className="mt-1 rounded-3xl p-5" style={{ backgroundColor: CATEGORY_TONE[scheme.category].tile }}>
          <div className="flex items-start justify-between gap-3">
            <span className="grid size-20 shrink-0 place-items-center rounded-3xl bg-white/70">
              <CategoryGlyph category={scheme.category} className="size-14" />
            </span>
            {status && <p className={`rounded-full px-3 py-1 text-base font-semibold ${status.cls}`}>{status.text}</p>}
          </div>
          <h1 className="mt-4 text-[26px] font-bold leading-tight">{scheme.title[lang]}</h1>
          <p className="mt-1 text-base text-ink/75">{scheme.officialName}</p>
          <p className="mt-3">
            <span className="inline-flex rounded-full bg-white px-4 py-1.5 text-xl font-bold text-ink">{scheme.highlight[lang]}</span>
          </p>
        </header>

        <div className="mt-5 grid grid-cols-2 gap-2">
          <Button variant="secondary" onClick={readAloud} className="text-base">
            <Volume2 aria-hidden="true" className="size-5" />
            {t.readAloud}
          </Button>
          <Button
            variant="secondary"
            onClick={() => {
              toggleSave(scheme.id)
              notify(isSaved ? t.unsaved : t.saved)
            }}
            aria-pressed={isSaved}
            className="text-base"
          >
            {isSaved ? <BookmarkCheck aria-hidden="true" className="size-5" /> : <Bookmark aria-hidden="true" className="size-5" />}
            {isSaved ? t.saved : t.save}
          </Button>
          <LinkButton
            variant="secondary"
            href={`https://wa.me/?text=${encodeURIComponent(shareText(scheme.id, lang))}`}
            target="_blank"
            rel="noopener noreferrer"
            className="col-span-2 text-base"
          >
            <MessageCircle aria-hidden="true" className="size-5" />
            {t.share}
          </LinkButton>
        </div>

        <Section title={t.whatYouGet}>
          <p className="rounded-2xl border border-line bg-white p-4 text-lg">{scheme.benefit[lang]}</p>
        </Section>

        <Section title={t.whoCanGet}>
          <ul className="rounded-2xl border border-line bg-white px-4 py-2 text-lg">
            {match.results.map((r, i) => (
              <RuleLine key={i} result={r} known={known} />
            ))}
          </ul>
        </Section>

        <Section title={t.documents} aside={<span className="text-base text-muted">{t.docsProgress(ticked.length, scheme.documents.length)}</span>}>
          <ul className="divide-y divide-line rounded-2xl border border-line bg-white">
            {scheme.documents.map((d, i) => (
              <li key={d.en}>
                <label className="flex min-h-14 cursor-pointer items-center gap-3 px-4 py-2 text-lg">
                  <input
                    type="checkbox"
                    checked={ticked.includes(i)}
                    onChange={() => toggleDoc(scheme.id, i)}
                    className="size-6 shrink-0 accent-[var(--color-brand)]"
                  />
                  <span className={ticked.includes(i) ? 'text-muted line-through decoration-1' : ''}>{d[lang]}</span>
                </label>
              </li>
            ))}
          </ul>
        </Section>

        <Section title={t.howToApply}>
          <div className="space-y-3 rounded-2xl border border-line bg-white p-4 text-lg">
            <div>
              <h3 className="font-semibold">{t.online}</h3>
              <p>{scheme.apply.online[lang]}</p>
              <LinkButton href={scheme.apply.url} target="_blank" rel="noopener noreferrer" variant="secondary" className="mt-2 w-full text-base">
                <ExternalLink aria-hidden="true" className="size-5" />
                {t.openPortal}
              </LinkButton>
            </div>
            <div className="border-t border-line pt-3">
              <h3 className="flex items-center gap-1.5 font-semibold">
                <MapPin aria-hidden="true" className="size-5 text-brand" />
                {t.offline}
              </h3>
              <p>{scheme.apply.offline[lang]}</p>
            </div>
          </div>
        </Section>

        <div className="mt-6">
          {applied ? (
            <LinkButton href={href({ name: 'applications' })} variant="secondary" className="w-full">
              <CircleCheck aria-hidden="true" className="size-5 text-leaf" />
              {t.appliedTrack}
            </LinkButton>
          ) : (
            <Button
              className="w-full"
              onClick={() => {
                apply(scheme.id)
                notify(t.appliedToast)
                navigate({ name: 'applications' })
              }}
            >
              {t.markApplied}
            </Button>
          )}
        </div>
      </article>
      <TrustNote />
    </>
  )
}
