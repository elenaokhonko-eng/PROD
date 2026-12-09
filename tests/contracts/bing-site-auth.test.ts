import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { NextRequest, type NextFetchEvent } from 'next/server'
import { isProbe } from '../../lib/security/probe-paths'

// L-38 (Elena, 9 Dec): Bing Webmaster Tools reads /BingSiteAuth.xml to verify the site. The file is served from
// public/ exactly as Bing issued it, and the middleware's scanner rules must let Bing's crawler through.

const BING_SITE_AUTH =
  '<?xml version="1.0"?>\n<users>\n\t<user>5FE4342682795F7DB25B19F7C42EB67C</user>\n</users>'

// The scanner rules run before the Clerk step, which needs a real Clerk key (CI's build placeholder is refused), so
// the middleware is loaded without Clerk: what is checked here is everything before it.
delete process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY
const loadMiddleware = async () => (await import('../../middleware')).default

const BINGBOT = 'Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)'
const event = {} as NextFetchEvent
const get = (path: string) =>
  new NextRequest(`https://guidebuoyai.sg${path}`, { headers: { host: 'guidebuoyai.sg', 'user-agent': BINGBOT } })

test('public/BingSiteAuth.xml is the file Bing issued, byte for byte', () => {
  assert.equal(readFileSync('public/BingSiteAuth.xml', 'utf8'), BING_SITE_AUTH)
  assert.match(readFileSync('.gitattributes', 'utf8'), /^public\/BingSiteAuth\.xml -text\r?$/m, 'no line-ending conversion')
})

test('/BingSiteAuth.xml passes the scanner rules in the middleware for Bing\'s crawler', async () => {
  assert.equal(isProbe('/BingSiteAuth.xml'), false)
  const middleware = await loadMiddleware()
  const response = await middleware(get('/BingSiteAuth.xml'), event)
  assert.ok(response, 'the middleware answers')
  assert.equal(response.status, 200)
  assert.equal(response.headers.get('x-middleware-next'), '1', 'handed on to the static file, not answered by the middleware')
  // The same request to a scanner address is stopped, so the rules above did run.
  const probe = await middleware(get('/wlwmanifest.xml'), event)
  assert.ok(probe, 'the middleware answers the probe')
  assert.equal(probe.status, 404)
})
