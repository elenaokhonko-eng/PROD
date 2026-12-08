import type { Page } from '@playwright/test'

// A made-up picture with text the app can read. A blank image is a failed reading since 27 Nov 2026 (99bcf8f).
const SHEET = `<body style="margin:0;padding:40px;font:28px/1.6 Arial,sans-serif;background:#fff;color:#000">
<h1 style="font-size:34px">SYNTHETIC BANK STATEMENT</h1>
<p>Synthetic Bank. Savings account ending 0000 (synthetic).</p>
<p>3 October 2026 &nbsp; Transfer out &nbsp; S$2,400.00</p>
<p>This document is made up for a software test.</p></body>`

export async function syntheticStatementImage(page: Page): Promise<Buffer> {
  const sheet = await page.context().newPage()
  try {
    await sheet.setViewportSize({ width: 900, height: 440 })
    await sheet.setContent(SHEET)
    return await sheet.screenshot({ type: 'png' })
  } finally {
    await sheet.close()
  }
}
