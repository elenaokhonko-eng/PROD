// W-1 (walkthrough, 13 Dec; requirements 15.16): where a signed-in person goes when they land on sign-in or sign-up,
// for example with the browser's back button. Never back to the form; a new case's waiting story still goes through
// onboarding (agent 1's conditions, 13 Dec). Pure, so it is tested without a browser.

const ONBOARDING = "/onboarding"

/** A path a signed-in person may be sent to: "/app/…" or exactly "/onboarding", on this site, unchanged by parsing. */
export function safeSignedInPath(path: string | null | undefined, origin: string): string | null {
  if (!path) return null
  if (path !== ONBOARDING && !path.startsWith("/app/")) return null
  if (path.startsWith("//") || path.includes("\\") || path.includes("://")) return null
  let parsed: URL
  try {
    parsed = new URL(path, origin)
  } catch {
    return null
  }
  if (parsed.origin !== new URL(origin).origin) return null
  // Parsing must not change the path (no "..", no encoded dots): what is checked is what is opened.
  if (`${parsed.pathname}${parsed.search}` !== path || /%2e/i.test(path)) return null
  if (path === ONBOARDING || parsed.pathname.startsWith("/app/")) return path
  return null
}

/**
 * In order: onboarding, only when it was asked for and a story is waiting for it; a safe /app/ redirect_url; the last
 * signed-in screen; My cases.
 */
export function signedInDestination(args: {
  redirectUrl: string | null
  storedPath: string | null
  hasPendingStory: boolean
  origin: string
}): string {
  const asked = safeSignedInPath(args.redirectUrl, args.origin)
  if (asked === ONBOARDING && args.hasPendingStory) return ONBOARDING
  if (asked && asked !== ONBOARDING) return asked
  const stored = safeSignedInPath(args.storedPath, args.origin)
  if (stored && stored !== ONBOARDING) return stored
  return "/app"
}

/** sessionStorage key for the last signed-in screen (this tab only). */
export const LAST_SIGNED_IN_SCREEN_KEY = "gb_last_signed_in_screen"
