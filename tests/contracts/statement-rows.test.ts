import assert from 'node:assert/strict'
import test from 'node:test'
import { paymentMethod, readStatementRows, type Piece } from '../../supabase/functions/_shared/statement-rows'

// Elena, 29 Nov 2026: read statement rows with ordinary code, by the position of each cell. Money out is taken from a
// recognised column, or without column titles only where a minus sign or DR mark shows it. Anything else is left to the
// AI reading. Every statement here is made up; the layouts only resemble the named banks' and are not copies of them.

/** One line of a page: cells as [x, text]. Width is six units a character, as a stand-in for the font's. */
const line = (y: number, ...cells: Array<[number, string]>): Piece[] => cells.map(([x, str]) => ({ str, x, y, width: str.length * 6 }))
/** A cell whose right edge is at `right`, as money columns are printed. */
const money = (right: number, str: string): [number, string] => [right - str.length * 6, str]
const page = (...lines: Array<(y: number) => Piece[]>) => lines.map((make, i) => make(800 - i * 14)).flat()
const row = (...cells: Array<[number, string]>) => (y: number) => line(y, ...cells)

const read = (...pages: Piece[][]) => {
  const result = readStatementRows(pages)
  assert.ok(!('unread' in result), 'unread' in result ? result.unread : '')
  return result.payments.map((p) => [p.date, p.amount, p.description])
}
const unread = (...pages: Piece[][]) => {
  const result = readStatementRows(pages)
  assert.ok('unread' in result, 'should have been left to the AI reading')
  return result.unread
}

test('DBS/POSB-like: withdrawal, deposit and balance columns, with a description over two lines', () => {
  const statement = page(
    row([40, 'SYNTHETIC DBS-like BANK Statement of account']),
    row([40, 'Date'], [120, 'Description'], [330, 'Withdrawal (-)'], [440, 'Deposit (+)'], [540, 'Balance']),
    row([120, 'BALANCE B/F'], money(582, '10,000.00')),
    row([40, '01 Oct 2026'], [120, 'FAST PAYMENT'], money(414, '1,200.00'), money(582, '8,800.00')),
    row([120, 'PayNow to Sample Person']),
    row([40, '02 Oct 2026'], [120, 'SALARY SAMPLE PTE'], money(506, '3,000.00'), money(582, '11,800.00')),
    row([40, '03 Oct 2026'], [120, 'DEBIT CARD Sample Shop'], money(414, '45.50'), money(582, '11,754.50')),
    row([120, 'Total'], money(414, '1,245.50'), money(506, '3,000.00')),
  )
  assert.deepEqual(read(statement), [
    ['2026-10-01', 1200, 'FAST PAYMENT PayNow to Sample Person'],
    ['2026-10-03', 45.5, 'DEBIT CARD Sample Shop'],
  ])
})

test('OCBC-like: value date column, dates without a year taken from the statement date', () => {
  const statement = page(
    row([40, 'SYNTHETIC OCBC-like Statement date 31 Jan 2027']),
    row([40, 'Transaction date'], [140, 'Value date'], [220, 'Description'], [350, 'Withdrawal'], [450, 'Deposit'], [540, 'Balance']),
    row([40, '28 DEC'], [140, '28 DEC'], [220, 'FUND TRANSFER Sample Person'], money(410, '500.00'), money(582, '1,500.00')),
    row([40, '04 JAN'], [140, '04 JAN'], [220, 'GIRO Sample Utility'], money(410, '80.00'), money(582, '1,420.00')),
  )
  assert.deepEqual(read(statement), [
    ['2026-12-28', 500, 'FUND TRANSFER Sample Person'],
    ['2027-01-04', 80, 'GIRO Sample Utility'],
  ])
})

test('UOB-like: "Withdrawals" and "Deposits" titles, over two pages', () => {
  const titles = row([40, 'Date'], [110, 'Description'], [330, 'Withdrawals SGD'], [450, 'Deposits SGD'], [545, 'Balance SGD'])
  const first = page(row([40, 'SYNTHETIC UOB-like statement 31 Oct 2026']), titles, row([40, '05 Oct'], [110, 'NETS Sample Mart'], money(420, '12.00'), money(611, '988.00')))
  const second = page(titles, row([40, '06 Oct'], [110, 'Inward credit Sample'], money(522, '100.00'), money(611, '1,088.00')), row([40, '07 Oct'], [110, 'PAYNOW Sample'], money(420, '88.00'), money(611, '1,000.00')))
  assert.deepEqual(read(first, second), [['2026-10-05', 12, 'NETS Sample Mart'], ['2026-10-07', 88, 'PAYNOW Sample']])
})

test('card statement: one amount column; a CR line is money back, not a payment', () => {
  const statement = page(
    row([40, 'SYNTHETIC Credit Card Statement']),
    row([40, 'Statement Date 31 Oct 2026']),
    row([40, 'Date'], [120, 'Description'], [500, 'Amount (SGD)']),
    row([40, '02 OCT'], [120, 'Sample Online Store'], money(572, '250.00')),
    row([40, '03 OCT'], [120, 'PAYMENT RECEIVED THANK YOU'], money(572, '250.00'), [576, 'CR']),
    row([40, '04 OCT'], [120, 'Sample Games'], money(572, '19.90')),
  )
  assert.deepEqual(read(statement), [['2026-10-02', 250, 'Sample Online Store'], ['2026-10-04', 19.9, 'Sample Games']])
})

test('without column titles a row is taken only with a minus sign or DR mark; anything else goes to the AI', () => {
  const marked = page(row([40, 'SYNTHETIC export']), row([40, '2026-10-01 Sample Shop'], [400, '-25.00']), row([40, '2026-10-02 Sample Shop'], [400, '30.00 DR']), row([40, '2026-10-03 Sample refund'], [400, '5.00 CR']))
  assert.deepEqual(read(marked).map((p) => p[1]), [25, 30])
  const unmarked = page(row([40, '2026-10-01 Sample Shop'], [400, '-25.00']), row([40, '2026-10-02 Sample deposit or payment'], [400, '30.00']))
  assert.equal(unread(unmarked), 'amount_not_marked')
  // A bank statement with a single unmarked amount column does not say which way the money went.
  const bank = page(row([40, 'SYNTHETIC Bank account']), row([40, 'Date'], [120, 'Description'], [500, 'Amount']), row([40, '01 Oct 2026'], [120, 'Sample'], money(536, '10.00')))
  assert.equal(unread(bank), 'amount_not_marked')
})

test('what the code cannot be sure of is left to the AI: totals or balances that disagree, no year, undated amounts', () => {
  const titles = row([40, 'Date'], [120, 'Description'], [330, 'Withdrawal'], [440, 'Deposit'], [540, 'Balance'])
  const paid = (date: string, amount: string, balance: string) => row([40, date], [120, 'Sample'], money(390, amount), money(582, balance))
  assert.equal(unread(page(titles, paid('01 Oct 2026', '10.00', '90.00'), row([120, 'Total withdrawals'], money(390, '15.00')))), 'total_differs')
  assert.equal(unread(page(titles, paid('01 Oct 2026', '10.00', '90.00'), paid('02 Oct 2026', '10.00', '70.00'))), 'balance_differs')
  assert.equal(unread(page(titles, paid('01 Oct', '10.00', '90.00'))), 'no_year')
  assert.equal(unread(page(titles, paid('01 Oct 2026', '10.00', '90.00'), row([120, 'Sample second payment'], money(390, '5.00')))), 'amount_without_date')
  assert.equal(unread(page(row([40, 'A letter with no table.']))), 'no_rows')
})

test('150 rows are all read, the same way ten times in a row', () => {
  const titles = row([40, 'Date'], [120, 'Description'], [330, 'Withdrawal'], [440, 'Deposit'], [540, 'Balance'])
  const rows = Array.from({ length: 150 }, (_, i) => row([40, '01 Oct 2026'], [120, `Sample Shop ${i + 1}`], money(390, '10.25'), money(582, (5000 - 10.25 * (i + 1)).toFixed(2))))
  const pages = [0, 50, 100].map((from) => page(titles, ...rows.slice(from, from + 50)))
  const first = read(...pages)
  assert.equal(first.length, 150)
  for (let i = 0; i < 9; i++) assert.deepEqual(read(...pages), first)
})

test('payment method follows the approved table, and says nothing when the line does not', () => {
  assert.equal(paymentMethod('card', 'Sample Online Store'), 'sg_card')
  for (const text of ['PayNow to Sample', 'FAST PAYMENT', 'GIRO Sample', 'Fund transfer']) assert.equal(paymentMethod('bank', text), 'account_transfer', text)
  for (const text of ['DEBIT CARD Sample', 'NETS Sample Mart', 'VISA Sample', 'Mastercard Sample']) assert.equal(paymentMethod('bank', text), 'sg_card', text)
  // An e-wallet's name on a bank statement is a payee: the money left the bank account by some other means.
  for (const text of ['GrabPay top up', 'PayLah Sample', 'Sample Fast Food']) assert.equal(paymentMethod('bank', text), null, text)
  assert.equal(paymentMethod('ewallet', 'Sample payee'), 'ewallet')
})

test('no line with money is passed over: one the code cannot place sends the whole file to the AI', () => {
  // A whole line drawn as one piece, the amount written with its currency.
  const whole = page(row([24, 'SYNTHETIC account statement - Date, Description, Amount']), row([24, '14 Oct 2026 FAST transfer to SAMPLE TRADING S$4,321.09']))
  assert.equal(unread(whole), 'amount_not_marked')
  const marked = row([40, '2026-10-01 Sample Shop'], [400, '-25.00'])
  assert.equal(unread(page(marked, row([40, '2026-10-02 Sample 30.00 reference 7']))), 'amount_not_marked')
  assert.equal(unread(page(marked, row([40, 'Sample second payment'], [400, '-5.00']))), 'amount_without_date')
  assert.equal(unread(page(marked, row([40, 'Sample second payment of S$5.00 yesterday']))), 'amount_without_date')
})

test('summaries above the table and amounts inside a description are not payment rows', () => {
  const statement = page(
    row([40, 'SYNTHETIC Credit Card Statement']),
    row([40, 'STATEMENT DATE'], [170, 'CREDIT LIMIT']),
    row([40, '31 Aug 2026'], [170, '$9,000.00']),
    row([40, 'DATE'], [105, 'DESCRIPTION'], [484, 'AMOUNT (S$)']),
    row([70, '03 AUG'], [105, 'SAMPLE MERCHANT BANGKOK'], money(540, '1,912.40')),
    row([105, 'FOREIGN CURRENCY THB 50,200.00']),
    row([70, '07 AUG'], [105, 'PAYMENT RECEIVED'], money(540, '300.00 CR')),
  )
  assert.deepEqual(read(statement), [['2026-08-03', 1912.4, 'SAMPLE MERCHANT BANGKOK FOREIGN CURRENCY THB 50,200.00']])
  // An undated figure that reaches a money column is still not passed over.
  const titles = row([40, 'Date'], [120, 'Description'], [330, 'Withdrawal'], [440, 'Deposit'], [540, 'Balance'])
  const stray = page(row([40, 'Account summary'], [380, '15,290.81']), titles, row([40, '01 Oct 2026'], [120, 'Sample'], money(390, '10.00')), row([120, 'Sample second payment'], money(390, '5.00')))
  assert.equal(unread(stray), 'amount_without_date')
})
