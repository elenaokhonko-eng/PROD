'use client'

/**
 * CR-2 (27 Nov 2026): the timeline questionnaire, the first step after buying the FIDReC pack, and what a waiting pack
 * shows. The two waiting messages are Elena's approved wording (lib/journey/fidrec-timeline.ts).
 */

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import type { FidrecPackCheck } from '@/lib/facts'
import { FIDREC_FILED_QUESTION, FIDREC_FILED_QUESTION_ON, FIDREC_NOT_COMPLAINED, fidrecWaitingText, singaporeToday, type FidrecTimeline } from '@/lib/journey/fidrec-timeline'

type Choice = boolean | null
type Answered = FidrecTimeline['answered']

// Wording approved by Elena, 27 Nov 2026: only the first opens the route before four weeks.
const ANSWERED_OPTIONS = [
  ['answer', 'Yes, it gave its answer'],
  ['looking', 'It said it is still looking into it'],
  ['no', 'No, not yet'],
] as const

function YesNo({ legend, name, value, no = 'No', onChange }: {
  legend: string
  name: string
  value: Choice
  no?: string
  onChange: (value: boolean) => void
}) {
  return (
    <fieldset className="space-y-2" data-timeline-question={name}>
      <legend className="mb-2 text-sm font-medium">{legend}</legend>
      {[true, false].map((option) => (
        <label key={String(option)} className="flex min-h-11 items-center gap-3 rounded-control border px-3 text-sm">
          <input type="radio" name={name} value={option ? 'yes' : 'no'} checked={value === option} onChange={() => onChange(option)} />
          {option ? 'Yes' : no}
        </label>
      ))}
    </fieldset>
  )
}

function DateField({ label, name, value, onChange }: { label: string; name: string; value: string; onChange: (value: string) => void }) {
  return (
    <label className="block space-y-1 text-sm">
      <span className="font-medium">{label}</span>
      <input
        type="date"
        name={name}
        className="block min-h-11 rounded-control border px-3"
        max={singaporeToday()}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  )
}

const isDate = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value) && value <= singaporeToday()

export function FidrecTimelineForm({ initial, onSave }: { initial: FidrecTimeline | null; onSave: (timeline: FidrecTimeline) => Promise<void> }) {
  const [complained, setComplained] = useState<Choice>(initial?.complained ?? null)
  const [complaintDate, setComplaintDate] = useState(initial?.complaintDate ?? '')
  const [answered, setAnswered] = useState<Answered>(initial?.answered ?? null)
  const [final, setFinal] = useState<Choice>(initial?.final ?? null)
  const [replyDate, setReplyDate] = useState(initial?.replyDate ?? '')
  const [filed, setFiled] = useState<Choice>(initial?.filed ?? null)
  const [filedDate, setFiledDate] = useState(initial?.filedDate ?? '')
  const [filedReference, setFiledReference] = useState(initial?.filedReference ?? '')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function save() {
    const complete =
      complained === false ||
      (complained === true && isDate(complaintDate) &&
        (answered === 'no' || answered === 'looking' || (answered === 'answer' && final !== null && isDate(replyDate))))
    const filedComplete = !FIDREC_FILED_QUESTION_ON || filed === false || (filed === true && isDate(filedDate))
    if (!complete || !filedComplete || complained === null) {
      setError('Please answer each question and enter the date.')
      return
    }
    setSaving(true)
    setError(null)
    try {
      const replied = complained && answered === 'answer'
      await onSave({
        complained,
        complaintDate: complained ? complaintDate : null,
        answered: complained ? answered : null,
        replyDate: replied ? replyDate : null,
        final: replied ? final : null,
        ...(FIDREC_FILED_QUESTION_ON
          ? { filed: filed === true, filedDate: filed ? filedDate : null, filedReference: filed ? filedReference.trim() : null }
          : {}),
      })
    } catch {
      setError('We couldn’t save that. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Card data-fidrec-timeline>
      <CardHeader>
        <CardTitle className="text-lg">Your timeline with your bank</CardTitle>
      </CardHeader>
      <CardContent>
        <form
          noValidate
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault()
            void save()
          }}
        >
          {FIDREC_FILED_QUESTION_ON ? (
            <>
              <YesNo legend={FIDREC_FILED_QUESTION.asked} name="filed" value={filed} no={FIDREC_FILED_QUESTION.no} onChange={setFiled} />
              {filed ? (
                <>
                  <DateField label={FIDREC_FILED_QUESTION.date} name="filed-date" value={filedDate} onChange={setFiledDate} />
                  <label className="block space-y-1 text-sm">
                    <span className="font-medium">{FIDREC_FILED_QUESTION.reference}</span>
                    <input
                      type="text"
                      name="filed-reference"
                      className="block min-h-11 w-full rounded-control border px-3"
                      value={filedReference}
                      onChange={(event) => setFiledReference(event.target.value)}
                    />
                  </label>
                </>
              ) : null}
            </>
          ) : null}
          <YesNo legend="Have you complained to your bank in writing?" name="complained" value={complained} no="Not yet" onChange={setComplained} />
          {complained ? (
            <>
              <DateField label="Date of your written complaint" name="complaint-date" value={complaintDate} onChange={setComplaintDate} />
              <fieldset className="space-y-2" data-timeline-question="answered">
                <legend className="mb-2 text-sm font-medium">Has your bank answered your complaint?</legend>
                {ANSWERED_OPTIONS.map(([value, label]) => (
                  <label key={value} className="flex min-h-11 items-center gap-3 rounded-control border px-3 text-sm">
                    <input type="radio" name="answered" value={value} checked={answered === value} onChange={() => setAnswered(value)} />
                    {label}
                  </label>
                ))}
              </fieldset>
            </>
          ) : null}
          {complained && answered === 'answer' ? (
            <>
              <YesNo legend="Does the reply say it is your bank’s final reply?" name="final" value={final} onChange={setFinal} />
              <DateField label={final ? 'Date of the final reply' : 'Date of the bank’s answer'} name="reply-date" value={replyDate} onChange={setReplyDate} />
            </>
          ) : null}
          {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
          <Button type="submit" className="min-h-11" disabled={complained === null || saving}>
            {saving ? 'Saving…' : 'Save'}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}

/** What a pack that can't be generated yet says. Nothing for one that can. */
export function FidrecWaiting({ check, onChange }: { check: FidrecPackCheck; onChange?: () => void }) {
  // Narrowed by the field itself: the app compiles without strict null checks.
  if (!('reason' in check)) return null
  const text =
    check.reason === 'complaint_not_raised'
      ? FIDREC_NOT_COMPLAINED
      : 'complaintDate' in check && check.complaintDate && check.availableFrom
        ? fidrecWaitingText(check.complaintDate, check.availableFrom)
        : null
  return (
    <div role="status" className="space-y-2 rounded-lg border bg-muted/40 p-4 text-sm" data-fidrec-waiting={check.reason}>
      {text ? <p>{text}</p> : null}
      {onChange ? (
        <button type="button" className="min-h-11 underline" onClick={onChange}>
          Change my answers
        </button>
      ) : null}
    </div>
  )
}
