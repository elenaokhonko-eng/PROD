import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test, { mock } from 'node:test'
import type { SupabaseClient } from '@supabase/supabase-js'
import { loadProductReadiness, packAlreadyOwned } from '../../lib/billing/product-readiness'

// Gate run 47874868074 (12.72): the readiness read failed with no trace of why. The staging database log showed the
// request never reached Supabase. A failed read is now logged with its kind (connection or database), the case and
// the product, and the error's code and scrubbed message; nothing else.

const CASE_ID = '00000000-0000-4000-8000-000000000001'

type RpcResult = { data: unknown; error: { message: string; code: string; details?: string; hint?: string } | null; status: number }

function fakeService(results: RpcResult[]) {
  const calls: unknown[] = []
  const service = {
    rpc: async (name: string, args: unknown) => {
      calls.push({ name, args })
      const next = results.shift()
      if (!next) throw new Error('unexpected extra read')
      return next
    },
  }
  return { service: service as unknown as SupabaseClient, calls }
}

// What supabase-js returns when the fetch itself fails: status 0, the fetch error's message, usually no code.
const connectionFailure: RpcResult = {
  data: null,
  error: { message: 'TypeError: fetch failed', details: 'TypeError: fetch failed\n    at node:internal/deps/undici', hint: '', code: '' },
  status: 0,
}
// What PostgREST returns when Postgres refuses: a SQLSTATE code, an HTTP status.
const databaseFailure: RpcResult = {
  data: null,
  error: { message: 'canceling statement due to statement timeout', details: 'row "secret" failed', hint: '', code: '57014' },
  status: 500,
}

function captureErrors() {
  const lines: string[] = []
  const spy = mock.method(console, 'error', (...args: unknown[]) => {
    lines.push(args.map(String).join(' '))
  })
  return { lines, restore: () => spy.mock.restore() }
}

test('a failed connection is logged as a connection failure with the case and product, then throws as before', async () => {
  const { service } = fakeService([connectionFailure, connectionFailure])
  const log = captureErrors()
  try {
    await assert.rejects(loadProductReadiness(service, CASE_ID, 'fidrec_tier2_pack'), /Failed to load product readiness/)
  } finally {
    log.restore()
  }
  assert.ok(log.lines.length >= 1)
  for (const line of log.lines) {
    assert.match(line, /\[product-readiness\] read failed \(connection/)
    assert.ok(line.includes(`case=${CASE_ID}`), line)
    assert.ok(line.includes('product=fidrec_tier2_pack'), line)
    assert.ok(line.includes('fetch failed'), line)
    assert.ok(!line.includes('undici'), 'the error details are not logged')
  }
})

test('a database error is logged as a database failure with its code and message, and nothing from details', async () => {
  const { service } = fakeService([databaseFailure, databaseFailure])
  const log = captureErrors()
  try {
    await assert.rejects(loadProductReadiness(service, CASE_ID, 'self_serve_report'), /Failed to load product readiness/)
  } finally {
    log.restore()
  }
  assert.ok(log.lines.length >= 1)
  for (const line of log.lines) {
    assert.match(line, /\[product-readiness\] read failed \(database/)
    assert.ok(line.includes('[57014]'), line)
    assert.ok(line.includes('statement timeout'), line)
    assert.ok(line.includes('product=self_serve_report'), line)
    assert.ok(!line.includes('secret'), 'the error details are not logged')
  }
})

test('a system error code on a failed fetch is still a connection failure', async () => {
  const reset: RpcResult = { data: null, error: { message: 'Error: socket hang up', code: 'ECONNRESET' }, status: 0 }
  const pipe: RpcResult = { data: null, error: { message: 'Error: write EPIPE', code: 'EPIPE' }, status: 0 }
  const { service } = fakeService([reset, pipe])
  const log = captureErrors()
  try {
    await assert.rejects(loadProductReadiness(service, CASE_ID, 'fidrec_tier2_pack'))
  } finally {
    log.restore()
  }
  assert.ok(log.lines.length >= 1)
  for (const line of log.lines) assert.match(line, /read failed \(connection/)
})

test('a successful read logs nothing', async () => {
  const { service } = fakeService([{ data: { ready: true, reason: null }, error: null, status: 200 }])
  const log = captureErrors()
  try {
    assert.deepEqual(await loadProductReadiness(service, CASE_ID, 'fidrec_tier2_pack'), { ready: true, reason: null })
  } finally {
    log.restore()
  }
  assert.deepEqual(log.lines, [])
})

// POST /api/cases/pack-first (12.72): a failed readiness read is the route's own JSON error, never an empty 500.
test('the pack step reads whether the pack is owned, or reports that the read failed without throwing', async () => {
  const owned = fakeService([{ data: { ready: false, reason: 'already_purchased' }, error: null, status: 200 }])
  assert.equal(await packAlreadyOwned(owned.service, CASE_ID, 'fidrec_tier2_pack'), true)
  const open = fakeService([{ data: { ready: true, reason: null }, error: null, status: 200 }])
  assert.equal(await packAlreadyOwned(open.service, CASE_ID, 'fidrec_tier2_pack'), false)

  const failed = fakeService([connectionFailure, connectionFailure])
  const log = captureErrors()
  try {
    assert.equal(await packAlreadyOwned(failed.service, CASE_ID, 'fidrec_tier2_pack'), null)
  } finally {
    log.restore()
  }
})

test('POST /api/cases/pack-first answers a failed readiness read with pack_case_failed and 500', () => {
  const route = readFileSync('app/api/cases/pack-first/route.ts', 'utf8').replace(/\r\n/g, '\n')
  assert.match(route, /const owned = await packAlreadyOwned\(service, caseId, productKey\)/)
  assert.match(
    route,
    /if \(owned === null\) return NextResponse\.json\(\{ error: 'pack_case_failed' \}, \{ status: 500 \}\)/,
  )
  assert.doesNotMatch(route, /await loadProductReadiness\(/, 'the route no longer lets the read throw')
})

// [Elena: keep or delete] One second attempt when the read fails (12.72), a failed connection included; then it throws.
test('a failed connection is read once more, and the second answer is used', async () => {
  const { service, calls } = fakeService([connectionFailure, { data: { ready: true, reason: null }, error: null, status: 200 }])
  const log = captureErrors()
  try {
    assert.deepEqual(await loadProductReadiness(service, CASE_ID, 'fidrec_tier2_pack'), { ready: true, reason: null })
  } finally {
    log.restore()
  }
  assert.equal(calls.length, 2)
  assert.equal(log.lines.length, 1)
  assert.match(log.lines[0], /read failed \(connection, attempt 1 of 2\)/)
})

test('a database error is also read once more', async () => {
  const { service, calls } = fakeService([databaseFailure, { data: { ready: false, reason: 'already_purchased' }, error: null, status: 200 }])
  const log = captureErrors()
  try {
    assert.deepEqual(await loadProductReadiness(service, CASE_ID, 'self_serve_report'), { ready: false, reason: 'already_purchased' })
  } finally {
    log.restore()
  }
  assert.equal(calls.length, 2)
  assert.match(log.lines[0], /read failed \(database, attempt 1 of 2\)/)
})

test('two failed reads: no third attempt, both logged, and it throws as before', async () => {
  const { service, calls } = fakeService([connectionFailure, databaseFailure])
  const log = captureErrors()
  try {
    await assert.rejects(loadProductReadiness(service, CASE_ID, 'fidrec_tier2_pack'), /Failed to load product readiness/)
  } finally {
    log.restore()
  }
  assert.equal(calls.length, 2)
  assert.deepEqual(
    log.lines.map((line) => line.match(/\((\w+), attempt (\d) of 2\)/)?.slice(1)),
    [['connection', '1'], ['database', '2']],
  )
})

test('a successful first read is read once', async () => {
  const { service, calls } = fakeService([{ data: { ready: true, reason: null }, error: null, status: 200 }])
  await loadProductReadiness(service, CASE_ID, 'self_serve_report')
  assert.equal(calls.length, 1)
})
