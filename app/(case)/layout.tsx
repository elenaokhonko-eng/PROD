import { Suspense, type ReactNode } from 'react'
import { CaseShell } from '@/components/harbor/case-shell'
import { RememberSignedInScreen } from '@/components/auth/remember-signed-in-screen'

export default function AuthenticatedCaseLayout({ children }: { children: ReactNode }) {
  return (
    <CaseShell>
      {/* W-1 (walkthrough, 13 Dec): the last signed-in screen, for the browser's back button from sign-in. */}
      <Suspense fallback={null}>
        <RememberSignedInScreen />
      </Suspense>
      {children}
    </CaseShell>
  )
}
