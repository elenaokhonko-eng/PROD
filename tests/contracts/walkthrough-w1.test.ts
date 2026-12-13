// W-1, step 10 walkthrough of 13 Dec (requirements 15.16): no way back from "Upload supporting evidence".
// - The browser's back button never shows sign-in or sign-up to a signed-in person: it returns to the last signed-in
//   screen. A signed-in person starting a new case still goes through onboarding, so the story is kept (agent 1's
//   condition, 13 Dec).
// - "Back to your answers" (approved by Elena, 13 Dec) on the upload screen.
// Made-up values only.

import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

import { safeSignedInPath, signedInDestination } from '../../lib/auth/signed-in-destination'

const ORIGIN = 'https://guidebuoy.example'
const read = (file: string) => readFileSync(file, 'utf8')

test('safe paths: only /app/… or exactly /onboarding, on this site', () => {
  for (const ok of ['/app/case/case-1/dashboard', '/app/case/case-1/facts?stage=free', '/onboarding']) {
    assert.equal(safeSignedInPath(ok, ORIGIN), ok, ok)
  }
  for (const bad of [
    null, '', '/app', '/apple', '/onboarding/x', '/onboarding?x=1', '/sign-in', '/', 'app/case/1',
    '//evil.example/app/x', '/\\evil.example', '/app/\\..\\x', 'https://evil.example/app/x', '/app/x://y',
    'javascript:alert(1)', '/app/../sign-in', '/app/%2e%2e/sign-in',
  ]) {
    assert.equal(safeSignedInPath(bad, ORIGIN), null, String(bad))
  }
})

test('a signed-in person starting a new case still goes to onboarding: the story is kept', () => {
  assert.equal(signedInDestination({ redirectUrl: '/onboarding', storedPath: '/app/case/old/dashboard', hasPendingStory: true, origin: ORIGIN }), '/onboarding')
})

test('back from the upload screen: sign-up with nothing waiting returns to the last signed-in screen', () => {
  assert.equal(signedInDestination({ redirectUrl: '/onboarding', storedPath: '/app/case/case-1/dashboard', hasPendingStory: false, origin: ORIGIN }), '/app/case/case-1/dashboard')
  assert.equal(signedInDestination({ redirectUrl: null, storedPath: '/app/case/case-1/dashboard', hasPendingStory: false, origin: ORIGIN }), '/app/case/case-1/dashboard')
})

test('a safe /app/ redirect_url is honoured first; anything unsafe falls through to the stored screen, then My cases', () => {
  assert.equal(signedInDestination({ redirectUrl: '/app/case/case-2/dashboard', storedPath: '/app/case/case-1/dashboard', hasPendingStory: false, origin: ORIGIN }), '/app/case/case-2/dashboard')
  assert.equal(signedInDestination({ redirectUrl: '//evil.example/app/x', storedPath: '/app/case/case-1/dashboard', hasPendingStory: true, origin: ORIGIN }), '/app/case/case-1/dashboard')
  assert.equal(signedInDestination({ redirectUrl: 'https://evil.example/', storedPath: 'https://evil.example/app/x', hasPendingStory: false, origin: ORIGIN }), '/app')
  assert.equal(signedInDestination({ redirectUrl: null, storedPath: null, hasPendingStory: false, origin: ORIGIN }), '/app')
})

test('both auth pages wrap the Clerk form; the case layout records the signed-in screen', () => {
  for (const [file, form] of [['app/(auth)/sign-in/[[...sign-in]]/page.tsx', 'SignIn'], ['app/(auth)/sign-up/[[...sign-up]]/page.tsx', 'SignUp']] as const) {
    assert.match(read(file), new RegExp(`<SignedInElsewhere>\\s*<${form}[\\s\\S]*?</SignedInElsewhere>`), file)
  }
  assert.match(read('app/(case)/layout.tsx'), /<RememberSignedInScreen \/>/)
  const guard = read('components/auth/signed-in-elsewhere.tsx')
  assert.match(guard, /isLoaded && isSignedIn/)
  assert.match(guard, /router\.replace\(/)
  assert.match(guard, /readPendingNarrative\(\)/)
})

test('W-1: "Back to your answers" on the upload screen opens the saved answers; saving returns without re-reading the story', () => {
  const shell = read('components/state-machine/layer1/layer1-shell.tsx')
  assert.match(shell, /Back to your answers/)
  const dashboard = read('app/(case)/app/case/[id]/dashboard/_components/dashboard-client.tsx')
  assert.match(dashboard, /reviewingAnswers/)
  assert.match(dashboard, /onBackToAnswers/)
  // Saving the answers again runs no extraction.
  assert.match(dashboard, /async function handleIntakeSubmit[\s\S]*?runExtract: false/)
})

test('onboarding clears the waiting story before it opens the case, so back cannot meet it again', () => {
  const onboarding = read('app/(auth)/onboarding/page.tsx')
  const cleared = onboarding.indexOf('clearPendingNarrative()')
  const opened = onboarding.indexOf('router.replace(`/app/case/${data.case_id}/dashboard`)')
  assert.ok(cleared > 0 && opened > cleared, 'clearPendingNarrative() runs before the case opens')
  assert.match(read('components/landing/hero-capture.tsx'), /const STORAGE_KEY = "gb_pending_narrative"[\s\S]*sessionStorage\.removeItem\(STORAGE_KEY\)/)
})
