'use client'

import { useEffect, useRef } from 'react'
import { Button } from '@/components/ui/button'
import { INSTITUTION_QUESTION, STOP_BACK, STOP_BODY, STOP_TITLE } from '@/lib/journey/institution-question'
import { OFFICIAL_SOURCES } from '@/lib/resources/official-help'

const SCAMSHIELD = OFFICIAL_SOURCES.find((source) => source.id === 'scamshield')!.link

// Takes the story box's place: first the question, then, after "No", the stop screen.
export function InstitutionCheck({ stopped, onYes, onNo }: { stopped: boolean; onYes: () => void; onNo: () => void }) {
  const headingRef = useRef<HTMLHeadingElement>(null)
  useEffect(() => headingRef.current?.focus(), [stopped])

  return (
    <section className="gb-card-raised p-5 sm:p-7" aria-labelledby="institution-check-title">
      <h2 id="institution-check-title" ref={headingRef} tabIndex={-1} className="text-2xl font-semibold text-harbor-deep">
        {stopped ? STOP_TITLE : INSTITUTION_QUESTION}
      </h2>
      {stopped ? (
        <>
          <p className="mt-3 leading-7">{STOP_BODY}</p>
          <p className="mt-3">
            <a className="font-medium text-primary underline" href={SCAMSHIELD.href} target="_blank" rel="noopener noreferrer">
              {SCAMSHIELD.label}
            </a>
          </p>
          <Button type="button" variant="outline" className="mt-5 h-auto min-h-11 w-full whitespace-normal" onClick={onYes}>
            {STOP_BACK}
          </Button>
        </>
      ) : (
        <div className="mt-5 grid grid-cols-2 gap-3">
          <Button type="button" size="lg" onClick={onYes}>Yes</Button>
          <Button type="button" size="lg" variant="outline" onClick={onNo}>No</Button>
        </div>
      )}
    </section>
  )
}
