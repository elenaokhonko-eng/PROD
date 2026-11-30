// U-4 on screen: B-9 and B-10, approved by Elena, 1 Dec 2026; the screen keeps "the bank".
//
// Off for now. B-9 follows a question on whether the person asked for the records at all, and no wording for that
// question is approved: the journey form would use the fact's existing label, which Elena has not been asked about.

export const RECORDS_QUESTION_ON: boolean = false

export const RECORDS_ANSWER_QUESTION = 'What did the bank answer?'

export const RECORDS_ANSWER_CHOICES = [
  { value: 'provided', label: 'It gave the records' },
  { value: 'some', label: 'It gave some of them' },
  { value: 'declined', label: 'It refused' },
  { value: 'none', label: 'No answer yet' },
]
