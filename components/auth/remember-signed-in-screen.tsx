'use client'

// W-1 (walkthrough, 13 Dec): the last signed-in screen, kept for this tab only, so that the browser's back button
// from sign-in or sign-up returns to it (components/auth/signed-in-elsewhere.tsx). Only /app/ paths are kept.

import { usePathname, useSearchParams } from 'next/navigation'
import { useEffect } from 'react'
import { LAST_SIGNED_IN_SCREEN_KEY, safeSignedInPath } from '@/lib/auth/signed-in-destination'

export function RememberSignedInScreen() {
  const pathname = usePathname()
  const searchParams = useSearchParams()
  useEffect(() => {
    const query = searchParams.toString()
    const path = safeSignedInPath(`${pathname}${query ? `?${query}` : ''}`, window.location.origin)
    if (!path || path === '/onboarding') return
    try {
      sessionStorage.setItem(LAST_SIGNED_IN_SCREEN_KEY, path)
    } catch {
      // Without storage, back from sign-in goes to My cases.
    }
  }, [pathname, searchParams])
  return null
}
