import assert from 'node:assert/strict'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import test from 'node:test'
import { chatParams, responsesParams } from '../../supabase/functions/_shared/openai-params'

// Elena, 30 Nov 2026: "set store: false on every OpenAI call". Without it OpenAI keeps the request and answer.

test('both kinds of request ask OpenAI not to keep them, whatever the model', () => {
  for (const model of ['gpt-6-luna', 'gpt-4.1-mini']) {
    assert.equal(responsesParams(model, { effort: 'none' }).store, false, `Responses, ${model}`)
    assert.equal(chatParams(model, { effort: 'none' }).store, false, `Chat Completions, ${model}`)
  }
})

const sources = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    if (name === 'node_modules' || name === '_archive' || name.startsWith('.')) return []
    const path = join(dir, name)
    return statSync(path).isDirectory() ? sources(path) : /\.(ts|tsx|mjs)$/.test(name) ? [path] : []
  })

// A new call site cannot leave it out: every file that generates text uses one of the two helpers, and none turns it on.
test('every file that asks OpenAI to generate text uses the shared parameters', () => {
  const calls = /v1\/responses|v1\/chat\/completions|\.responses\.create\(|\.chat\.completions\.create\(/
  const files = ['app', 'lib', 'supabase/functions', 'scripts'].flatMap(sources).filter((f) => calls.test(readFileSync(f, 'utf8')))
  assert.ok(files.length >= 6, `expected the known call sites, found ${files.length}`)
  for (const file of files) {
    const source = readFileSync(file, 'utf8')
    assert.match(source, /\.\.\.(responsesParams|chatParams)\(/, file)
    assert.doesNotMatch(source, /store:\s*true/, file)
  }
})
