'use client'

import { useState } from 'react'
import type { MethodAnswers, MethodChoice, MethodQuestion } from '@/lib/server/facts/statement-payments'

// Asked once for all the payments of a statement whose method is not clear, with the option to change one (12.17 O-7).
// Wording approved by Elena on 29 Nov 2026.
const CHOICES: ReadonlyArray<[MethodChoice, string]> = [
  ['bank', 'Bank transfer'],
  ['card', 'Card'],
  ['ewallet', 'An e-wallet or payment app (money was taken from it)'],
  ['other', 'Something else'],
  ['unsure', "I'm not sure"],
]

export function StatementMethods({ questions, saving, onChange }: { questions: MethodQuestion[]; saving: boolean; onChange: (answers: MethodAnswers) => void }) {
  const [open, setOpen] = useState<string | null>(null)
  if (!questions.length) return null
  const answers: MethodAnswers = Object.fromEntries(questions.map((q) => [q.key, { all: q.answer, rows: Object.fromEntries(q.rows.filter((r) => r.own).map((r) => [r.id, r.own!])) }]))
  return (
    <div className="space-y-4" data-statement-methods>
      {questions.map((question) => (
        <fieldset key={question.key} className="space-y-2 rounded-lg border p-4 text-sm">
          <legend className="font-medium">How were the payments in this statement paid?</legend>
          <p className="break-words text-muted-foreground">{question.document}</p>
          {CHOICES.map(([choice, label]) => (
            <label key={choice} className="flex items-start gap-2">
              <input
                type="radio"
                name={`method-${question.key}`}
                className="mt-1 accent-primary"
                checked={question.answer === choice}
                disabled={saving}
                onChange={() => onChange({ ...answers, [question.key]: { ...answers[question.key], all: choice } })}
              />
              <span>{label}</span>
            </label>
          ))}
          <button type="button" className="font-medium underline" onClick={() => setOpen(open === question.key ? null : question.key)}>
            Change for one payment
          </button>
          {open === question.key ? (
            <ul className="max-h-96 space-y-2 overflow-auto">
              {question.rows.map((row) => (
                <li key={row.id} className="flex flex-wrap items-center justify-between gap-2">
                  <span className="min-w-0 break-words">{row.date} · {row.amount} · {row.payee}</span>
                  <select
                    className="rounded-md border bg-background px-2 py-1"
                    aria-label={`${row.date} ${row.amount} ${row.payee}`}
                    value={row.own ?? ''}
                    disabled={saving}
                    onChange={(e) => {
                      const rows = { ...answers[question.key].rows }
                      if (e.target.value) rows[row.id] = e.target.value as MethodChoice
                      else delete rows[row.id]
                      onChange({ ...answers, [question.key]: { ...answers[question.key], rows } })
                    }}
                  >
                    <option value="" />
                    {CHOICES.map(([choice, label]) => <option key={choice} value={choice}>{label}</option>)}
                  </select>
                </li>
              ))}
            </ul>
          ) : null}
        </fieldset>
      ))}
    </div>
  )
}
