/**
 * "What I understood": every fact the parser picked up, as a chip the
 * person can tap to correct or remove. Speech recognition makes mistakes;
 * this is where people fix them without retyping a whole sentence.
 */
import { useEffect, useRef, useState } from 'react'
import { Pencil, Plus } from 'lucide-react'
import type { Profile, ProfileField } from '../data/types'
import {
  OCCUPATION_OPTIONS,
  RELATION_OPTIONS,
  STATE_OPTIONS,
  chipFields,
  fieldChip,
  fieldName,
  occupationLabel,
  relationLabel,
  stateLabel,
} from '../i18n'
import { useStore } from '../state/store'
import { Button } from './ui'

type Editor =
  | { kind: 'choice'; options: Array<{ value: string; label: string }> }
  | { kind: 'select'; options: Array<{ value: string; label: string }> }
  | { kind: 'number'; min: number; max: number; step: number }
  | { kind: 'bool' }
  | { kind: 'readonly' }

/** Fields someone can add by hand if speech missed them. */
const ADDABLE: ProfileField[] = [
  'age', 'occupation', 'state', 'landAcres', 'monthlyIncome', 'gender', 'pregnant', 'hasRationCard', 'incomeTaxPayer', 'inEpfOrEsic', 'widow',
]

function useEditor(field: ProfileField): Editor {
  const { state } = useStore()
  const { lang } = state
  switch (field) {
    case 'relation':
      return { kind: 'choice', options: RELATION_OPTIONS.map((r) => ({ value: r, label: relationLabel(r, lang) })) }
    case 'occupation':
      return { kind: 'choice', options: OCCUPATION_OPTIONS.map((o) => ({ value: o, label: occupationLabel(o, lang) })) }
    case 'gender':
      return {
        kind: 'choice',
        options: [
          { value: 'female', label: lang === 'hi' ? 'महिला' : 'Woman' },
          { value: 'male', label: lang === 'hi' ? 'पुरुष' : 'Man' },
        ],
      }
    case 'state':
    case 'homeState':
      return { kind: 'select', options: STATE_OPTIONS.map((s) => ({ value: s, label: stateLabel(s, lang) })) }
    case 'age':
      return { kind: 'number', min: 14, max: 120, step: 1 }
    case 'landAcres':
      return { kind: 'number', min: 0, max: 1000, step: 0.5 }
    case 'monthlyIncome':
      return { kind: 'number', min: 0, max: 10000000, step: 500 }
    case 'childNumber':
      return { kind: 'number', min: 1, max: 10, step: 1 }
    case 'district':
      return { kind: 'readonly' }
    default:
      return { kind: 'bool' }
  }
}

/** Apply one edit, keeping derived facts consistent. undefined removes the fact. */
function withField(profile: Profile, field: ProfileField, value: Profile[ProfileField] | undefined): Profile {
  const next: Profile = { ...profile }
  if (value === undefined) {
    delete next[field]
    if (field === 'landAcres') delete next.ownsLand
    if (field === 'state' || field === 'homeState') delete next.migrant
    if (field === 'state') delete next.district
  } else {
    ;(next as Record<string, unknown>)[field] = value
    if (field === 'state') delete next.district
  }
  return next
}

function EditDialog({
  field,
  onClose,
  onPick,
}: {
  field: ProfileField | 'add' | null
  onClose: () => void
  onPick: (f: ProfileField) => void
}) {
  const { state, t, setProfile } = useStore()
  const ref = useRef<HTMLDialogElement>(null)
  const profile = state.convo.profile

  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (field && !d.open) {
      if (typeof d.showModal === 'function') d.showModal()
      else d.setAttribute('open', '')
    }
    if (!field && d.open) d.close?.()
  }, [field])

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      aria-labelledby="edit-title"
      className="m-auto w-[min(440px,calc(100vw-24px))] rounded-3xl border-0 bg-white p-0 text-ink shadow-xl"
    >
      {field === 'add' && <AddPicker profile={profile} onPick={onPick} onCancel={onClose} />}
      {field && field !== 'add' && (
        <FieldEditor
          key={field}
          field={field}
          profile={profile}
          onCancel={onClose}
          onSave={(value) => {
            setProfile(withField(profile, field, value))
            onClose()
          }}
        />
      )}
      {!field && <span className="sr-only">{t.editTitle}</span>}
    </dialog>
  )
}

function AddPicker({ profile, onPick, onCancel }: { profile: Profile; onPick: (f: ProfileField) => void; onCancel: () => void }) {
  const { state, t } = useStore()
  const missing = ADDABLE.filter((f) => profile[f] === undefined)
  return (
    <div className="p-5">
      <h2 id="edit-title" className="text-xl font-bold">{t.addDetail}</h2>
      <div className="mt-4 grid grid-cols-2 gap-2">
        {missing.map((f) => (
          <Button key={f} variant="secondary" onClick={() => onPick(f)} className="text-base">
            {fieldName(f, state.lang)}
          </Button>
        ))}
      </div>
      <Button variant="quiet" onClick={onCancel} className="mt-3 w-full">
        {t.cancel}
      </Button>
    </div>
  )
}

function FieldEditor({
  field,
  profile,
  onSave,
  onCancel,
}: {
  field: ProfileField
  profile: Profile
  onSave: (value: Profile[ProfileField] | undefined) => void
  onCancel: () => void
}) {
  const { state, t } = useStore()
  const editor = useEditor(field)
  const current = profile[field]
  const [draft, setDraft] = useState<string>(current === undefined ? '' : String(current))
  const [error, setError] = useState(false)
  const exists = current !== undefined

  const save = () => {
    if (editor.kind === 'number') {
      const n = Number(draft)
      if (draft.trim() === '' || !Number.isFinite(n) || n < editor.min || n > editor.max) return setError(true)
      return onSave(n)
    }
    if (editor.kind === 'select' && draft) return onSave(draft)
    onCancel()
  }

  return (
    <form
      method="dialog"
      className="p-5"
      onSubmit={(e) => {
        e.preventDefault()
        save()
      }}
    >
      <h2 id="edit-title" className="text-xl font-bold">
        {t.editTitle}: {fieldName(field, state.lang)}
      </h2>

      <div className="mt-4">
        {editor.kind === 'choice' && (
          <div className="grid grid-cols-2 gap-2">
            {editor.options.map((o) => (
              <Button
                key={o.value}
                variant={current === o.value ? 'primary' : 'secondary'}
                aria-pressed={current === o.value}
                className="text-base"
                onClick={() => onSave(o.value)}
              >
                {o.label}
              </Button>
            ))}
          </div>
        )}
        {editor.kind === 'bool' && (
          <div className="grid grid-cols-2 gap-2">
            {[true, false].map((v) => (
              <Button key={String(v)} variant={current === v ? 'primary' : 'secondary'} aria-pressed={current === v} onClick={() => onSave(v)}>
                {v ? t.yes : t.no}
              </Button>
            ))}
          </div>
        )}
        {editor.kind === 'select' && (
          <select
            aria-label={fieldName(field, state.lang)}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            className="min-h-14 w-full rounded-2xl border-2 border-line bg-white px-4 text-lg"
          >
            <option value="">{t.choose}</option>
            {editor.options.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        )}
        {editor.kind === 'number' && (
          <>
            <input
              type="number"
              inputMode="decimal"
              aria-label={fieldName(field, state.lang)}
              aria-invalid={error}
              min={editor.min}
              max={editor.max}
              step={editor.step}
              value={draft}
              onChange={(e) => {
                setDraft(e.target.value)
                setError(false)
              }}
              className="min-h-14 w-full rounded-2xl border-2 border-line bg-white px-4 text-xl aria-invalid:border-amber"
              autoFocus
            />
            {error && (
              <p role="alert" className="mt-2 text-base text-amber-ink">
                {editor.min} – {editor.max}
              </p>
            )}
          </>
        )}
        {editor.kind === 'readonly' && <p className="text-lg">{fieldChip(field, profile, state.lang)}</p>}
      </div>

      <div className="mt-5 flex flex-wrap gap-2">
        {(editor.kind === 'number' || editor.kind === 'select') && (
          <Button type="submit" className="flex-1">
            {t.apply}
          </Button>
        )}
        {exists && (
          <Button variant="secondary" onClick={() => onSave(undefined)} className="flex-1">
            {t.remove}
          </Button>
        )}
        <Button variant="quiet" onClick={onCancel} className="w-full">
          {t.cancel}
        </Button>
      </div>
    </form>
  )
}

export function ProfileChips() {
  const { state, t } = useStore()
  const [editing, setEditing] = useState<ProfileField | 'add' | null>(null)
  const profile = state.convo.profile
  const fields = chipFields(profile)

  if (!fields.length) return null

  return (
    <section aria-labelledby="understood-title" className="rounded-2xl border border-line bg-white p-4">
      <h2 id="understood-title" className="text-lg font-bold">
        {t.understoodTitle}
      </h2>
      <p className="text-base text-muted">{t.tapToEdit}</p>
      <ul className="mt-3 flex flex-wrap gap-2">
        {fields.map((f) => (
          <li key={f}>
            <button
              type="button"
              onClick={() => setEditing(f)}
              className="inline-flex min-h-14 items-center gap-2 rounded-full border-2 border-brand/20 bg-brand-soft px-4 text-base font-semibold text-brand hover:border-brand/50"
            >
              {fieldChip(f, profile, state.lang)}
              <Pencil aria-hidden="true" className="size-4 opacity-70" />
            </button>
          </li>
        ))}
        <li>
          <button
            type="button"
            onClick={() => setEditing('add')}
            className="inline-flex min-h-14 items-center gap-2 rounded-full border-2 border-dashed border-line px-4 text-base font-semibold text-muted hover:text-ink"
          >
            <Plus aria-hidden="true" className="size-4" />
            {t.addDetail}
          </button>
        </li>
      </ul>
      <EditDialog field={editing} onClose={() => setEditing(null)} onPick={setEditing} />
    </section>
  )
}
