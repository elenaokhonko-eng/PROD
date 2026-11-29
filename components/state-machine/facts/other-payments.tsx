import type { OtherPayment } from '@/lib/server/facts/statement-payments'

// The statement's other payments, for the person to tick (12.3). Wording approved by Elena on 29 Nov 2026. Each tick is
// saved at once.
export function OtherPayments({ payments, saving, onChange }: { payments: OtherPayment[]; saving: boolean; onChange: (ticked: string[]) => void }) {
  if (!payments.length) return null
  const ticked = payments.filter((p) => p.ticked).map((p) => p.id)
  return (
    <div className="space-y-2 rounded-lg border p-4 text-sm" data-other-payments>
      <p className="font-medium">These payments are also in your statement. Tick any that are part of this dispute.</p>
      <ul className="max-h-96 space-y-1 overflow-auto">
        {payments.map((p) => (
          <li key={p.id}>
            <label className="flex items-start gap-2">
              <input
                type="checkbox"
                className="mt-1 accent-primary"
                checked={p.ticked}
                disabled={saving}
                onChange={(e) => onChange(e.target.checked ? [...ticked, p.id] : ticked.filter((id) => id !== p.id))}
              />
              <span className="min-w-0 break-words">{p.date} · {p.amount} · {p.payee} <span className="text-muted-foreground">({p.document})</span></span>
            </label>
          </li>
        ))}
      </ul>
    </div>
  )
}
