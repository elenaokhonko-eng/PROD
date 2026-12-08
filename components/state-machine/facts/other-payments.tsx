import type { OtherPayment } from '@/lib/server/facts/statement-payments'

// The statement's other payments, for the person to tick (12.3). Sentences approved by Elena: 29 Nov 2026, and 30 Nov
// for where no payment was listed beforehand. One action ticks or unticks every row of a statement and saves once (13, C-9).
export function OtherPayments({ payments, preListed, unsure, saving, onChange }: { payments: OtherPayment[]; preListed: boolean; unsure: boolean; saving: boolean; onChange: (ticked: string[]) => void }) {
  if (!payments.length) return null
  const ticked = payments.filter((p) => p.ticked).map((p) => p.id)
  const documents = [...new Set(payments.map((p) => p.document))]
  return (
    <div className="space-y-3 rounded-lg border p-4 text-sm" data-other-payments>
      <p className="font-medium">
        {preListed
          ? 'These payments are also in your statement. Tick any that are part of this dispute.'
          : 'These payments are in your statement. Tick the ones that are part of this dispute.'}
      </p>
      {documents.map((document) => {
        const rows = payments.filter((p) => p.document === document)
        const own = new Set(rows.map((p) => p.id))
        const elsewhere = ticked.filter((id) => !own.has(id))
        return (
          <fieldset key={document} className="space-y-1">
            <legend className="break-words text-muted-foreground">{document}</legend>
            <label className="flex items-start gap-2 font-medium">
              <input
                type="checkbox"
                className="mt-1 accent-primary"
                checked={rows.every((p) => p.ticked)}
                disabled={saving}
                onChange={(e) => onChange(e.target.checked ? [...elsewhere, ...rows.map((p) => p.id)] : elsewhere)}
              />
              <span>Tick all</span>
            </label>
            <ul className="max-h-96 space-y-1 overflow-auto">
              {rows.map((p) => (
                <li key={p.id}>
                  <label className="flex items-start gap-2">
                    <input
                      type="checkbox"
                      className="mt-1 accent-primary"
                      checked={p.ticked}
                      disabled={saving}
                      onChange={(e) => onChange(e.target.checked ? [...ticked, p.id] : ticked.filter((id) => id !== p.id))}
                    />
                    <span className="min-w-0 break-words">{p.date} · {p.amount} · {p.payee}</span>
                  </label>
                </li>
              ))}
            </ul>
          </fieldset>
        )
      })}
      {/* Where nothing is listed beforehand, "not sure" is the other way to answer (Elena, 30 Nov 2026). */}
      {!preListed && (
        <label className="flex items-start gap-2">
          <input
            type="checkbox"
            className="mt-1 accent-primary"
            checked={unsure}
            disabled={saving}
            onChange={(e) => onChange(e.target.checked ? ['unsure'] : [])}
          />
          <span>I’m not sure</span>
        </label>
      )}
    </div>
  )
}
