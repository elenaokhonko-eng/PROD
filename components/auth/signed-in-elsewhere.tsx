'use client'

// W-1 (walkthrough, 13 Dec): a signed-in person who lands on sign-in or sign-up, for example with the browser's back
// button, is taken on without seeing the form (lib/auth/signed-in-destination.ts). Until Clerk has loaded, and for
// everyone signed out, the page is exactly as before. Only someone already signed in when the page opened is taken
// on: someone who signs in or up on this page is left to Clerk, which goes through /signed-up as before.

import { useAuth } from '@clerk/nextjs'
import { useRouter, useSearchParams } from 'next/navigation'
import { useEffect, useRef, type ReactNode } from 'react'
import { readPendingNarrative } from '@/components/landing/hero-capture'
import { LAST_SIGNED_IN_SCREEN_KEY, signedInDestination } from '@/lib/auth/signed-in-destination'

function storedScreen(): string | null {
  try {
    return sessionStorage.getItem(LAST_SIGNED_IN_SCREEN_KEY)
  } catch {
    return null
  }
}

export function SignedInElsewhere({ children }: { children: ReactNode }) {
  const { isLoaded, isSignedIn } = useAuth()
  const router = useRouter()
  const searchParams = useSearchParams()
  // Decided once, when Clerk first loads on this page.
  const arrivedSignedIn = useRef<boolean | null>(null)
  if (isLoaded && arrivedSignedIn.current === null) arrivedSignedIn.current = isSignedIn === true
  const leaving = isLoaded && isSignedIn && arrivedSignedIn.current === true

  useEffect(() => {
    if (!leaving) return
    router.replace(signedInDestination({
      redirectUrl: searchParams.get('redirect_url'),
      storedPath: storedScreen(),
      hasPendingStory: readPendingNarrative() !== null,
      origin: window.location.origin,
    }))
  }, [leaving, router, searchParams])

  return leaving ? null : <>{children}</>
}
