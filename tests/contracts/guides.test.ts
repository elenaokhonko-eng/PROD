import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { guideAction, guideQuestions, headingId, isOfficialSource, loadGuides, loadPublishedGuides, publishProblems } from '../../lib/guides/guides'
import { publishedGuideFiles } from '../../lib/guides/guide-files.mjs'
import { PUBLISHED_GUIDES } from '../../lib/guides/published.mjs'
import { menuLinks } from '../../lib/navigation'
import { articleJsonLd, breadcrumbJsonLd, guideFaqJsonLd } from '../../lib/seo/structured-data'
import { publishedModule } from '../../scripts/build-guide-index.mjs'

// Brief W1 §O (Release 5): the Guides scaffolding. The site ships with zero guides; these tests use synthetic fixtures.

const FIXTURES = 'tests/fixtures/guides'

test('§O: the committed index matches content/guides, and every guide file parses', () => {
  assert.deepEqual(PUBLISHED_GUIDES, publishedGuideFiles().map(({ slug, title }) => ({ slug, title })))
  // A file the reader cannot handle stops the build, drafts included, so every file must load (brief W2 v2, step 2).
  assert.doesNotThrow(() => loadGuides())
  assert.doesNotThrow(() => loadPublishedGuides())
  assert.equal(readFileSync('lib/guides/published.mjs', 'utf8').replace(/\r\n/g, '\n'), publishedModule(publishedGuideFiles()))
  assert.match(readFileSync('package.json', 'utf8'), /"build": "node scripts\/build-guide-index\.mjs && next build/)
})

test('§O: a guide is parsed from its header and body: links, sub-headings and numbered lists', () => {
  const [draft, published] = loadGuides(FIXTURES)
  assert.equal(draft.status, 'draft')
  assert.equal(published.slug, 'example-published')
  assert.equal(published.stage, 'reported')
  assert.equal(published.reviewedBy, 'Test Reviewer')
  assert.deepEqual(published.sources.map((s) => s.url), ['https://www.scamshield.gov.sg/', 'https://www.fidrec.com.sg/'])
  assert.deepEqual(published.blocks.map((b) => b.kind === 'heading' ? `h${b.level}` : b.kind === 'list' ? (b.ordered ? 'ol' : 'ul') : 'p'), ['h2', 'p', 'h3', 'ol', 'ul'])
  const paragraph = published.blocks[1]
  assert.ok(paragraph.kind === 'paragraph')
  assert.deepEqual(paragraph.inlines, [
    { text: 'A paragraph with ' },
    { text: 'bold', bold: true },
    { text: ' text and a ' },
    { text: 'link to Resources', href: '/resources' },
    { text: '.' },
  ])
})

test('§O: only published guides are shown; drafts are never routable or listed', () => {
  assert.deepEqual(loadPublishedGuides(FIXTURES).map((g) => g.slug), ['example-published'])
  assert.deepEqual(publishedGuideFiles(FIXTURES).map((g) => g.slug), ['example-published'])
})

test('§O: a published guide without a reviewer, a date or an official source stops the build', () => {
  const [broken] = loadGuides('tests/fixtures/guides-broken')
  assert.deepEqual(publishProblems(broken), [
    'reviewed_by is empty',
    'reviewed_on is not a date (YYYY-MM-DD)',
    'no source on an official site',
    'source is not an official site: https://example.com/post',
  ])
  assert.throws(() => loadPublishedGuides('tests/fixtures/guides-broken'), /Published guides are incomplete/)
  assert.ok(isOfficialSource('https://www.police.gov.sg/'))
  assert.ok(isOfficialSource('https://www.dbs.com.sg/personal/contact-us'))
  // Elena, 4 Dec: the ABS card code and releases, and the Courts' published judgments.
  assert.ok(isOfficialSource('https://abs.org.sg/docs/library/code-of-practice-for-banks---credit-cards.pdf'))
  assert.ok(isOfficialSource('https://www.abs.org.sg/docs/library/release.pdf'))
  assert.ok(isOfficialSource('https://www.elitigation.sg/gd/s/2026_SGSCT_11'))
  assert.ok(!isOfficialSource('https://abs.org.sg.example.com/'))
  assert.ok(!isOfficialSource('http://www.scamshield.gov.sg/'), 'https only')
  assert.ok(!isOfficialSource('https://gov.sg.example.com/'))
})

test('W2: the thirteen guides are published, reviewed, officially sourced, and link only to published guides and real headings', () => {
  const guides = loadPublishedGuides()
  assert.equal(guides.length, 13)
  const anchors = new Map(guides.map((g) => [g.slug, new Set(g.blocks.flatMap((b) => (b.kind === 'heading' ? [headingId(b.text)] : [])))]))
  for (const guide of guides) {
    assert.deepEqual(publishProblems(guide), [], guide.slug)
    const ids = guide.blocks.flatMap((b) => (b.kind === 'heading' ? [headingId(b.text)] : []))
    assert.equal(new Set(ids).size, ids.length, `${guide.slug}: two headings share an anchor`)
    const inlines = guide.blocks.flatMap((b) => (b.kind === 'paragraph' ? b.inlines : b.kind === 'list' ? b.items.flat() : []))
    for (const href of inlines.map((i) => i.href).filter((h): h is string => !!h)) {
      if (href.startsWith('#')) assert.ok(anchors.get(guide.slug)!.has(href.slice(1)), `${guide.slug} links to missing heading ${href}`)
      else if (href.startsWith('/guides/')) {
        const [slug, fragment] = href.slice('/guides/'.length).split('#')
        assert.ok(anchors.has(slug), `${guide.slug} links to ${href}`)
        if (fragment) assert.ok(anchors.get(slug)!.has(fragment), `${guide.slug} links to missing heading ${href}`)
      } else if (href.startsWith('/')) assert.ok(['/resources', '/resources/support', '/sample/evaluation'].includes(href), `${guide.slug}: ${href} is not a public page`)
      else assert.match(href, /^https:\/\//, `${guide.slug}: ${href} is not a guide link`)
    }
  }
})

test('W2 (8 Dec): the first-hours guide and the FIDReC checklist link where Elena asked', () => {
  const guides = new Map(loadPublishedGuides().map((g) => [g.slug, g]))
  const hrefs = (slug: string) =>
    guides.get(slug)!.blocks.flatMap((b) => (b.kind === 'paragraph' ? b.inlines : b.kind === 'list' ? b.items.flat() : [])).flatMap((i) => (i.href ? [i.href] : []))
  const first = guides.get('scammed-in-singapore-what-to-do-first')!
  assert.equal(first.stage, 'just-happened')
  const headings = first.blocks.flatMap((b) => (b.kind === 'heading' && b.level === 2 ? [b.text] : []))
  // The record request comes after the accounts are secured and everything is reported in writing.
  assert.ok(headings.indexOf('Step 8: Ask the bank for its technical records') > headings.indexOf('Step 3: Report to your bank in writing'))
  assert.ok(hrefs(first.slug).includes('/guides/bank-rejected-scam-claim-singapore#ask-the-bank-for-its-technical-records'))
  assert.ok(hrefs(first.slug).includes('/sample/evaluation'))
  const bank = guides.get('bank-rejected-scam-claim-singapore')!
  assert.equal(bank.title, 'Bank rejected your scam dispute? What to prepare before FIDReC')
  assert.ok(hrefs(bank.slug).includes('https://www.fidrec.com.sg/knowledgebase/article/KA-01325/en-us'))
  assert.ok(hrefs(bank.slug).includes('/sample/evaluation'))
  for (const part of ['Your checklist', 'What to gather', 'Build your timeline']) assert.ok(bank.blocks.some((b) => b.kind === 'heading' && b.text === part), part)
})

test('Elena, 8 Dec: every sentence that prices adjudication states the fee as FIDReC does, S$50 plus GST', () => {
  // FIDReC, "How do I prepare for Adjudication at FIDReC?" (KA-01264): S$50 per claim for individuals and sole
  // proprietors, "subject to prevailing GST". The page header's description and answer (shown in search results) are
  // checked with the body; questions (headings) are not, as they only refer back to the fee.
  const offending: string[] = []
  for (const { slug } of publishedGuideFiles()) {
    const text = readFileSync(`content/guides/${slug}.md`, 'utf8').replace(/\r\n/g, '\n')
    const header = (text.match(/^---\n([\s\S]*?)\n---\n/)?.[1] ?? '').split('\n').filter((l) => /^(description|answer):/.test(l))
    const body = text.replace(/^---\n[\s\S]*?\n---\n/, '')
    for (const line of [...header, ...body.split('\n')].filter((l) => l.trim() && !l.startsWith('#'))) {
      for (const sentence of line.split(/(?<=[.!?])\s+/)) {
        if (/S\$50(?![,\d])/.test(sentence) && /adjudicat|\bfee\b/i.test(sentence) && !/plus GST/.test(sentence)) offending.push(`${slug}: ${sentence}`)
      }
    }
  }
  assert.deepEqual(offending, [])
})

test('Elena, 8 Dec: every guide with questions carries FAQPage markup that matches the page', () => {
  for (const guide of loadPublishedGuides()) {
    const shown = guide.blocks.filter((b) => b.kind === 'heading' && b.level === 3).length
    const questions = guideQuestions(guide)
    const hasSection = guide.blocks.some((b) => b.kind === 'heading' && b.text === 'Questions people ask')
    assert.equal(questions.length, hasSection ? questions.length : 0)
    if (!hasSection) continue
    assert.ok(questions.length > 0, guide.slug)
    for (const q of questions) assert.ok(q.answer.length > 20, `${guide.slug}: ${q.question} has no answer`)
    const faq = guideFaqJsonLd(guide.slug, questions)!
    assert.equal(faq['@type'], 'FAQPage')
    assert.equal((faq.mainEntity as unknown[]).length, questions.length)
    assert.ok(questions.length <= shown)
  }
  const page = readFileSync('app/(marketing)/guides/[slug]/page.tsx', 'utf8')
  assert.match(page, /guideFaqJsonLd\(guide\.slug, guideQuestions\(guide\)\)/)
  assert.match(page, /id=\{headingId\(block\.text\)\}/)
  assert.match(readFileSync('app/(marketing)/guides/page.tsx', 'utf8'), /guideListJsonLd\(/)
  const article = articleJsonLd(loadPublishedGuides()[0])
  for (const key of ['abstract', 'datePublished', 'author', 'citation', 'mainEntityOfPage']) assert.ok(key in article, key)
  assert.equal(headingId('Ask the bank for its technical records'), 'ask-the-bank-for-its-technical-records')
})

test('§O, §E3: the call to action follows the stage and the pack state', () => {
  assert.deepEqual(guideAction('reported', false), { kind: 'evaluation' })
  assert.deepEqual(guideAction('reported', true), { kind: 'pack', label: 'Prepare my bank complaint', href: '/start-pack/bank' })
  assert.deepEqual(guideAction('final-reply', true), { kind: 'pack', label: 'Prepare my FIDReC case', href: '/start-pack/fidrec' })
  assert.deepEqual(guideAction('just-happened', true), { kind: 'evaluation' })
})

test('§O: Article and BreadcrumbList structured data; Guides is added to the menu only once published', () => {
  const [, guide] = loadGuides(FIXTURES)
  const article = articleJsonLd(guide)
  assert.equal(article['@type'], 'Article')
  assert.equal(article.url, 'https://guidebuoyai.sg/guides/example-published')
  assert.deepEqual(article.reviewedBy, { '@type': 'Person', name: 'Test Reviewer' })
  const crumbs = breadcrumbJsonLd([{ name: 'Home', path: '/' }, { name: 'Guides', path: '/guides' }])
  assert.equal(crumbs['@type'], 'BreadcrumbList')
  assert.equal((crumbs.itemListElement as { position: number }[])[1].position, 2)
  // Elena, 4 Dec: Resources always stays; once a guide is published it becomes a dropdown holding the Resources page
  // and Guides.
  assert.deepEqual(menuLinks(0).map((l) => l.label), ['How it works', 'Pricing', 'Resources', 'About', 'FAQ'])
  assert.deepEqual(menuLinks(0)[2].children!.map((l) => l.href), ['/resources', '/resources/support'], 'Guides joins only once one is published')
  assert.deepEqual(menuLinks(1).map((l) => l.label), ['How it works', 'Pricing', 'Resources', 'About', 'FAQ'])
  assert.deepEqual(menuLinks(1)[2].children!.map((l) => [l.label, l.href]), [['Help and hotlines', '/resources'], ['Emotional support', '/resources/support'], ['Guides', '/guides']])
  const header = readFileSync('components/harbor/public-header.tsx', 'utf8')
  assert.match(header, /<NavDropdown /)
  assert.match(readFileSync('components/harbor/nav-dropdown.tsx', 'utf8'), /aria-expanded=\{open\}/)
  const page = readFileSync('app/(marketing)/guides/[slug]/page.tsx', 'utf8')
  for (const part of ['>Sources<', 'Last reviewed', '<WhatGuideBuoyIs', 'articleJsonLd(guide)', 'breadcrumbJsonLd(']) assert.ok(page.includes(part), part)
})
