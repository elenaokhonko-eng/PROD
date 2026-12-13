// One review sheet per card scheme edition (U-7, C-1): each statement of that scheme beside the clauses it rests on,
// in that edition's own words, for the person who records "unchanged", "reworded" or "retired". It carries the scheme
// rules' text, so it is written outside the repo only.

import type { Manifest } from "./manifest.ts"
import type { SeedStatement } from "./seeds.ts"
import type { CutClause } from "./segment.ts"

const esc = (text: string) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")

/** The statements of an edition's scheme: those resting on its document. */
export const statementsOfEdition = (manifest: Manifest, statements: readonly SeedStatement[]) =>
  statements.filter((s) => s.framework === "scheme" && s.clause_keys.some((k) => k.startsWith(`${manifest.document.document_key}/`)))

export function buildStatementSheet(input: {
  manifest: Manifest
  statements: readonly SeedStatement[]
  cut: readonly CutClause[]
  generatedAt: string
}): string {
  const { manifest: m, cut } = input
  const text = new Map(cut.map((c) => [c.clause_key, c]))
  const refs = new Map(m.clauses.map((c) => [c.clause_key, c.clause_ref]))
  const rows = statementsOfEdition(m, input.statements).map((s) => {
    const clauses = s.clause_keys.map((key) => {
      const clause = text.get(key)
      return `<div class="c"><div class="k">${esc(key)}${refs.get(key) ? ` (section ${esc(String(refs.get(key)))})` : ""}</div>` +
        (clause ? `<div class="t">${esc(clause.text)}</div>` : `<div class="missing">This edition does not hold this clause.</div>`) + `</div>`
    }).join("\n")
    return `<tr>
<td class="s"><div class="k">${esc(s.statement_key)} r${s.revision}</div><p>${esc(s.text)}</p>
<label><input type="checkbox"> unchanged</label><label><input type="checkbox"> reworded</label><label><input type="checkbox"> retired</label></td>
<td>${clauses}</td></tr>`
  })
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<title>Review statements: ${esc(m.document.document_key)} ${esc(m.version.version_label)}</title>
<style>
body{font:14px/1.45 system-ui,sans-serif;margin:0;padding:12px 16px;color:#1a1a1a;background:#fff}
h1{font-size:18px;margin:0 0 6px}
table{border-collapse:collapse;width:100%}
td{border:1px solid #ddd;padding:8px;vertical-align:top}
.s{width:35%}
.k{font-weight:600}
.t{white-space:pre-wrap}
.c+.c{margin-top:10px}
.missing{color:#a00}
label{display:block}
</style></head><body>
<h1>${esc(m.document.title)}, ${esc(m.version.version_label)}</h1>
<p>Each statement beside the clauses it rests on, as this edition words them. A statement counts for this edition only
where your review is recorded. Generated ${esc(input.generatedAt)}. ${rows.length} statement(s).</p>
<table><tbody>
${rows.join("\n")}
</tbody></table>
</body></html>
`
}
