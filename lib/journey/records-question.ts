// U-4 on screen, with the update's switch on: B-9a (approved by Elena, 1 Dec 2026, 01:14), then B-9 and B-10. The screen
// keeps "your bank" and "the bank".

export const RECORDS_ASKED_QUESTION = 'Have you asked your bank for its records?'
export const RECORDS_ASKED_CHOICES = [
  { value: 'yes', label: 'Yes' },
  { value: 'no', label: 'Not yet' },
]
export const RECORDS_ASKED_DATE = 'When did you ask?'

export const RECORDS_ANSWER_QUESTION = 'What did the bank answer?'

export const RECORDS_ANSWER_CHOICES = [
  { value: 'provided', label: 'It gave the records' },
  { value: 'some', label: 'It gave some of them' },
  { value: 'declined', label: 'It refused' },
  { value: 'none', label: 'No answer yet' },
]
