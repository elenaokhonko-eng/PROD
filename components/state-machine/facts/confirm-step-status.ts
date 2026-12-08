// What still holds the confirm button (1 Dec 2026, gate run 46474529377): besides the cards and the payments to choose,
// the date boxes (12.24) and the amount box (12.11). Each outstanding one counts as a fact left to check, so the step
// never says everything is confirmed beside a greyed-out button.
// The line beside the greyed-out button (wording approved by Elena, 1 Dec 2026).
export function confirmStepStatus({ openCount, paymentsUnanswered, differenceOutstanding, dates }: {
  openCount: number
  paymentsUnanswered: boolean
  differenceOutstanding: boolean
  dates: ReadonlyArray<{ confirmable: boolean; ticked: boolean }>
}): { left: number; line: string | null } {
  const unticked = (differenceOutstanding ? 1 : 0) + dates.filter((d) => d.confirmable && !d.ticked).length
  // A date that has to be corrected has no box, and ticking the others would not be enough: it is said first.
  const toCorrect = dates.filter((d) => !d.confirmable).length
  const line = toCorrect > 0 ? 'Correct the date above to continue.'
    : unticked > 1 ? 'Tick the boxes above to continue.'
    : unticked === 1 ? 'Tick the box above to continue.'
    : null
  return { left: openCount + (paymentsUnanswered ? 1 : 0) + unticked + toCorrect, line }
}
