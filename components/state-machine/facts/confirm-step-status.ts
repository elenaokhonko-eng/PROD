// What still holds the confirm button (1 Dec 2026, gate run 46474529377): besides the cards and the payments to choose,
// the date boxes (12.24) and the amount box (12.11). Each outstanding one counts as a fact left to check, so the step
// never says everything is confirmed beside a greyed-out button.
export function confirmStepStatus({ openCount, paymentsUnanswered, differenceOutstanding, dates }: {
  openCount: number
  paymentsUnanswered: boolean
  differenceOutstanding: boolean
  dates: ReadonlyArray<{ confirmable: boolean; ticked: boolean }>
}): { left: number; tickAbove: boolean } {
  const unticked = dates.filter((d) => d.confirmable && !d.ticked).length
  // A date that has to be corrected has no box; ticking the others would not be enough.
  const toCorrect = dates.filter((d) => !d.confirmable).length
  return {
    left: openCount + (paymentsUnanswered ? 1 : 0) + (differenceOutstanding ? 1 : 0) + unticked + toCorrect,
    tickAbove: toCorrect === 0 && (differenceOutstanding || unticked > 0),
  }
}
