// U-13: run before FIDREC_UPDATE_SECTIONS_ENABLED is turned on anywhere. While it fails, the switch stays off there.
//
//   npx tsx scripts/standards/check-coverage.ts                      # the corpus the repository seeds
//   npx tsx scripts/standards/check-coverage.ts --psql "<command>"   # a database on THIS machine
//   npx tsx scripts/standards/check-coverage.ts --sql-out <file>     # the read-only query, for a hosted database
//   ... --from YYYY-MM-DD                                            # another earliest event date
//
// Exit 0 only when nothing is missing. It writes nothing to any database.

import { spawnSync } from "node:child_process"
import { writeFileSync } from "node:fs"

import { createFakeClauseProvider } from "../../supabase/functions/_shared/facts/update/contract.ts"
import { assertLocalPsql } from "./confirm-run.ts"
import { coverageSql, EARLIEST_EVENT_DATE, findGaps, seededCorpus, unconfirmedTermRequests } from "./coverage.ts"

const args = process.argv.slice(2)
const option = (name: string) => (args.includes(name) ? args[args.indexOf(name) + 1] : null)
const today = new Date(Date.now() + 8 * 3_600_000).toISOString().slice(0, 10)
const from = option("--from") ?? EARLIEST_EVENT_DATE

async function main(): Promise<number> {
  const sqlOut = option("--sql-out")
  if (sqlOut) {
    writeFileSync(sqlOut, coverageSql(today, from))
    console.log(`Wrote the read-only query to ${sqlOut}. Any row it returns is a gap.`)
    return 0
  }
  const psql = option("--psql")
  if (psql) {
    assertLocalPsql(psql)
    const run = spawnSync(`${psql} -v ON_ERROR_STOP=1 -tA -F "|"`, { shell: true, input: coverageSql(today, from), encoding: "utf8" })
    if (run.status !== 0) {
      console.error(run.stderr)
      return 1
    }
    const rows = run.stdout.split("\n").filter((line) => line.includes("|"))
    for (const row of rows) console.log(row)
    console.log(rows.length ? `${rows.length} gaps. The switch stays off.` : "No gap.")
    return rows.length ? 1 : 0
  }
  const gaps = await findGaps(createFakeClauseProvider(seededCorpus()), today, from)
  const terms = unconfirmedTermRequests()
  for (const gap of gaps) console.log(`${gap.kind}  ${gap.key}  ${gap.ranges.map((r) => (r.from === r.to ? r.from : `${r.from} to ${r.to}`)).join(", ")}`)
  console.log(`${gaps.filter((g) => g.kind === "clause").length} clauses and ${gaps.filter((g) => g.kind === "statement").length} statements have dates with nothing to read; ${terms.length} bank term requests are unconfirmed.`)
  return gaps.length || terms.length ? 1 : 0
}

main().then((code) => {
  process.exitCode = code
})
