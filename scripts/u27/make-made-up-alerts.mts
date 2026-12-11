// U-27.6 (requirements 15.13): the made-up alerts file for the ten-read proof, drawn from the made-up transcription in
// tests/contracts/u27-fixtures/dbs-alerts.ts. Each page is a phone or email screenshot rendered by a browser and put in
// the PDF as an image only, as a real file of screenshots is. Every value is invented. The file and the answer it should
// give are written outside the repo.
//
//   pnpm exec tsx scripts/u27/make-made-up-alerts.mts C:\guidebuoy-backups\u27\made-up

import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { chromium } from '@playwright/test'
import { PDFDocument } from 'pdf-lib'
import { MADE_UP_DBS_FILE } from '../../tests/contracts/u27-fixtures/dbs-alerts'
import type { PageReading, TranscribedEntry } from '../../supabase/functions/_shared/facts/alerts/types'

const out = process.argv[2]
if (!out) throw new Error('Give the output folder, outside the repo.')
mkdirSync(out, { recursive: true })

// What the screenshot shows where the copy holds a redaction: an invented code the model must copy as [code].
const MADE_UP_CODE = '482913'
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)
const shown = (e: TranscribedEntry) => esc(e.redacted ? e.text.replace('[code]', MADE_UP_CODE) : e.text).replace(/\n/g, '<br>')

const STYLE = `body{margin:0;width:390px;height:844px;overflow:hidden;font:16px/1.35 -apple-system,"Segoe UI",sans-serif;background:#fff;position:relative}
.bar,.head{position:relative;z-index:2;background:#fff}.bar{height:44px;display:flex;justify-content:space-between;align-items:center;padding:0 22px;font-weight:600;font-size:15px}
.head{text-align:center;padding:6px 0 10px;border-bottom:1px solid #ddd;font-weight:600}
.thread{position:absolute;z-index:1;left:0;right:0;padding:0 14px}
.day{text-align:center;color:#888;font-size:12px;margin:10px 0 4px}
.b{background:#e9e9eb;border-radius:18px;padding:9px 13px;margin:6px 60px 6px 0}
.mail{padding:16px 18px}.mail h1{font-size:19px;margin:0 0 10px}.meta{color:#666;font-size:13px;margin-bottom:16px}`

// A cut-off message is drawn whole and then clipped by the screen's edge: the copy holds only what shows. The words
// hidden past the edge are invented here. In the expected answer a cut-off entry's text is approximate: it is only counted.
const HIDDEN_ABOVE = 'Fr DBS: Successful PayNow: S$900.00 from A/C ending 4821 '
const HIDDEN_BELOW = ' KALLANG TRADING (UEN ending 901A), 02 Oct 10:05 SGT. If unauthorised, call DBS hotline.'

function smsPage(entries: TranscribedEntry[]): string {
  const items = entries.map((e, i) => {
    const text = e.complete ? shown(e) : i === 0 ? esc(HIDDEN_ABOVE) + shown(e) : shown(e) + esc(HIDDEN_BELOW)
    return `${e.phone_time_line ? `<div class="day">${esc(e.phone_time_line)}</div>` : ''}<div class="b">${text}</div>`
  }).join('')
  return `<div class="bar"><span>9:41</span><span>●●● ▮</span></div><div class="head">DBS</div>
<div class="thread" style="top:104px" data-first-cut="${!entries[0]?.complete}" data-last-cut="${!entries.at(-1)?.complete}">${items}</div>`
}

/** Puts a cut-off first message half under the header, and a cut-off last message half past the bottom edge. */
const clip = () => {
  const t = document.querySelector<HTMLElement>('.thread')
  if (!t) return
  const bs = [...t.querySelectorAll<HTMLElement>('.b')]
  if (t.dataset.firstCut === 'true') t.style.top = `${104 - bs[0].offsetHeight / 2}px`
  if (t.dataset.lastCut === 'true' && bs.length > 1) {
    const r = bs.at(-1)!.getBoundingClientRect()
    const need = 844 - (r.top + r.height / 2)
    if (need > 0) bs.slice(1).forEach((b) => { b.style.marginTop = `${6 + need / (bs.length - 1)}px` })
  }
}

function emailPage(e: TranscribedEntry): string {
  return `<div class="bar"><span>9:41</span><span>●●● ▮</span></div><div class="mail"><h1>${esc(e.subject)}</h1>
<div class="meta">From: ${esc(e.sender)}<br>${esc(e.sent_line)}</div><div>${shown(e)}</div></div>`
}

const browser = await chromium.launch()
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 })
  const pdf = await PDFDocument.create()
  for (const p of MADE_UP_DBS_FILE as PageReading[]) {
    const entries = [...p.entries].sort((a, b) => a.order - b.order)
    const body = entries[0]?.source_kind === 'email_screenshot' ? emailPage(entries[0]) : smsPage(entries)
    await page.setContent(`<!doctype html><html><head><meta charset="utf-8"><style>${STYLE}</style></head><body>${body}</body></html>`)
    await page.evaluate(clip)
    const png = await pdf.embedPng(await page.screenshot({ type: 'png' }))
    const sheet = pdf.addPage([png.width / 2, png.height / 2])
    sheet.drawImage(png, { x: 0, y: 0, width: png.width / 2, height: png.height / 2 })
  }
  writeFileSync(join(out, 'made-up-dbs-alerts-u27.pdf'), await pdf.save())
  writeFileSync(join(out, 'made-up-dbs-alerts-u27.expected.json'), JSON.stringify(MADE_UP_DBS_FILE, null, 2))
  console.log(`Wrote ${MADE_UP_DBS_FILE.length} pages to ${out}`)
} finally {
  await browser.close()
}
