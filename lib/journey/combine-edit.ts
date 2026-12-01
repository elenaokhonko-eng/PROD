// "Something else" on a fact that takes several values keeps the ticked ones and adds the one typed in. The amount
// lost is the exception: a correction replaces the earlier figure (Elena, 30 Nov 2026).

import type { FactKey } from '@/lib/facts'

export function combineForEdit(factKey: FactKey, ticked: unknown[], typed: unknown): unknown {
  if (factKey === 'institution_names') {
    return [...ticked.flatMap((v) => (v as Array<{ name: string }>).map((i) => i.name)), typed]
  }
  if (factKey === 'total_loss') return [typed]
  return typed
}
