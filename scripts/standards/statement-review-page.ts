// One page for the card scheme statement reviews (U-7). One row for each distinct pair of statement and clause wording,
// listing the editions that wording covers; where a statement's wording differs between editions, the versions stand
// side by side with the differing words marked. The page carries the scheme rules' text, so it is written outside the
// repo only.
//
//   npx tsx scripts/standards/statement-review-page.ts --sources <private store> --out <file.html>

import { readdirSync, writeFileSync, mkdirSync } from "node:fs"
import { dirname, isAbsolute, join, relative, resolve } from "node:path"
import { pathToFileURL } from "node:url"
import { sourcePages } from "./extract.ts"
import { readManifest } from "./manifest.ts"
import { isStatementNotInUse, MANIFEST_DIR, type NotInUse, readNotInUse, readStatements, type SeedStatement } from "./seeds.ts"
import { cutClauses } from "./segment.ts"

export interface ReviewEdition {
  document_key: string
  title: string
  version_label: string
  effective_from: string | null
  /** clause_key -> the clause's text as the loader would store it. */
  clauses: ReadonlyMap<string, string>
}

export interface StatementWordings {
  statement: SeedStatement
  title: string
  variants: Array<{ editions: string[]; clauses: Array<{ key: string; text: string | null }> }>
}

/** For each statement, its clauses' distinct wordings across the editions of its document, oldest first. */
export function statementWordings(statements: readonly SeedStatement[], editions: readonly ReviewEdition[]): StatementWordings[] {
  const ordered = [...editions].sort((a, b) => (a.effective_from ?? "").localeCompare(b.effective_from ?? ""))
  const out: StatementWordings[] = []
  for (const statement of statements) {
    if (statement.framework !== "scheme") continue
    const own = ordered.filter((e) => statement.clause_keys.some((k) => k.startsWith(`${e.document_key}/`)))
    if (!own.length) continue
    const variants = new Map<string, StatementWordings["variants"][number]>()
    for (const edition of own) {
      const clauses = statement.clause_keys.map((key) => ({ key, text: edition.clauses.get(key) ?? null }))
      const same = JSON.stringify(clauses)
      const variant = variants.get(same) ?? { editions: [], clauses }
      variant.editions.push(edition.version_label)
      variants.set(same, variant)
    }
    out.push({ statement, title: own[0].title, variants: [...variants.values()] })
  }
  return out
}

const esc = (text: string) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")

/** `text`, escaped, with the words that are not in `other` (in order) marked. */
export function markDifferences(text: string, other: string): string {
  const a = text.split(/(\s+)/)
  const b = other.split(/\s+/)
  const words = a.filter((w) => w.trim())
  // Longest common run of words: what is outside it differs.
  const table = Array.from({ length: words.length + 1 }, () => new Uint32Array(b.length + 1))
  for (let i = words.length - 1; i >= 0; i--) {
    for (let j = b.length - 1; j >= 0; j--) {
      table[i][j] = words[i] === b[j] ? table[i + 1][j + 1] + 1 : Math.max(table[i + 1][j], table[i][j + 1])
    }
  }
  const common = new Set<number>()
  for (let i = 0, j = 0; i < words.length && j < b.length;) {
    if (words[i] === b[j]) {
      common.add(i)
      i++
      j++
    } else if (table[i + 1][j] >= table[i][j + 1]) i++
    else j++
  }
  let index = 0
  let out = ""
  let open = false
  for (const piece of a) {
    if (!piece.trim()) {
      out += piece
      continue
    }
    const differs = !common.has(index++)
    if (differs && !open) {
      // The mark opens after the space already written.
      out += "<mark>"
      open = true
    } else if (!differs && open) {
      out = out.replace(/(\s*)$/, "</mark>$1")
      open = false
    }
    out += esc(piece)
  }
  return open ? out.replace(/(\s*)$/, "</mark>$1") : out
}

export function buildStatementReviewPage(input: {
  statements: readonly SeedStatement[]
  editions: readonly ReviewEdition[]
  generatedAt: string
  /** Shown in their places, so row numbers do not move, with no answer asked. */
  notInUse?: NotInUse
}): { html: string; counts: { rows: number; pairs: number; leftOut: number } } {
  const wordings = statementWordings(input.statements, input.editions)
  const aside = (w: StatementWordings) => isStatementNotInUse(input.notInUse, w.statement)
  const shown = wordings.reduce((n, w) => n + w.variants.length, 0)
  const rows = wordings.reduce((n, w) => n + (aside(w) ? 0 : w.variants.length), 0)
  const pairs = wordings.reduce((n, w) => n + w.variants.reduce((m, v) => m + v.editions.length, 0), 0)
  const blocks = wordings.map((w, i) => {
    const several = w.variants.length > 1
    const columns = w.variants.map((variant, v) => {
      const number = several ? `${i + 1}${String.fromCharCode(97 + v)}` : String(i + 1)
      // Marked against the version beside it: the one before, or for the first, the one after.
      const beside = several ? w.variants[v ? v - 1 : 1] : null
      const clauses = variant.clauses.map((c, k) => {
        const other = beside?.clauses[k].text ?? null
        const body = c.text === null
          ? `<span class="missing">Not held in ${variant.editions.length > 1 ? "these editions" : "this edition"}.</span>`
          : beside ? markDifferences(c.text, other ?? "") : esc(c.text)
        return `<div class="k">${esc(c.key)}</div><div class="t">${body}</div>`
      }).join("")
      return `<td class="v"><div class="n">${number}</div><div class="e">${esc(variant.editions.join(", "))}</div>${clauses}
<div class="a">${aside(w) ? "Not in use: no answer needed." : "unchanged ☐ &nbsp; reworded ☐ &nbsp; retired ☐"}</div></td>`
    }).join("")
    return `<h2>${esc(w.statement.statement_key)} r${w.statement.revision} <span>${esc(w.title)}</span></h2>
<p class="s">${esc(w.statement.text)}</p>
<table><tbody><tr>${columns}</tr></tbody></table>`
  })
  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<title>Card scheme statements: review</title>
<style>
body{font:14px/1.45 system-ui,sans-serif;margin:0;padding:12px 16px;color:#1a1a1a;background:#fff}
h1{font-size:19px;margin:0 0 6px}
h2{font-size:15px;margin:22px 0 4px}
h2 span{font-weight:400;color:#555}
.s{margin:0 0 6px;max-width:80ch}
table{border-collapse:collapse;width:100%;table-layout:fixed}
td{border:1px solid #ccc;padding:8px;vertical-align:top;overflow-wrap:anywhere}
.n{font-weight:700;font-size:17px}
.e{color:#555;margin-bottom:6px}
.k{font-weight:600;margin-top:8px}
.t{white-space:pre-wrap}
.a{margin-top:10px}
.missing{color:#a00}
mark{background:#ffe58a}
</style></head><body>
<h1>Card scheme statements: one row for each wording</h1>
<p>${rows} rows to answer, by their numbers, of ${shown} shown, covering ${pairs} pairs of statement and edition.
Where a statement has more than one wording, the versions are side by side and the words that differ from the version
beside them are marked. Answer each number: unchanged, reworded or retired. Generated ${esc(input.generatedAt)}.</p>
${blocks.join("\n")}
</body></html>
`
  return { html, counts: { rows, pairs, leftOut: pairs - shown } }
}

/** Whether `file` would be written under `folder`. */
export function isInside(folder: string, file: string): boolean {
  const path = relative(resolve(folder), resolve(file))
  return !path.startsWith("..") && !isAbsolute(path)
}

function main(): void {
  const args = process.argv.slice(2)
  const value = (flag: string) => {
    const i = args.indexOf(flag)
    return i >= 0 ? args[i + 1] ?? null : null
  }
  const sources = value("--sources")
  const out = value("--out")
  if (!sources || !out) throw new Error("usage: statement-review-page.ts --sources <dir> --out <file.html>")
  if (isInside(process.cwd(), out)) throw new Error("the page carries the schemes' text: write it outside the repo")

  const editions: ReviewEdition[] = readdirSync(MANIFEST_DIR).filter((f) => f.endsWith(".json")).sort()
    .map((f) => readManifest(join(MANIFEST_DIR, f)))
    .filter((m) => m.document.card_scheme)
    .map((m) => ({
      document_key: m.document.document_key,
      title: m.document.title,
      version_label: m.version.version_label,
      effective_from: m.version.effective_from,
      clauses: new Map(cutClauses(m, sourcePages(resolve(sources, m.version.snapshot_path), m.extraction)).map((c) => [c.clause_key, c.text])),
    }))
  const page = buildStatementReviewPage({ statements: readStatements(), editions, generatedAt: new Date().toISOString(), notInUse: readNotInUse() })
  mkdirSync(dirname(resolve(out)), { recursive: true })
  writeFileSync(out, page.html, "utf8")
  console.log(`${out}: ${page.counts.rows} rows in place of ${page.counts.pairs} pairs (${page.counts.leftOut} left out), ${editions.length} editions`)
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main()
