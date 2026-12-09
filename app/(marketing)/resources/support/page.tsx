import type { Metadata } from 'next'
import Link from 'next/link'
import { ExternalLink, HeartHandshake, MessageCircle, PhoneCall } from 'lucide-react'
import { MarketingPage, MarketingSection } from '@/components/harbor/marketing-page'
import { JsonLd } from '@/components/seo/json-ld'
import { pageAlternates, pagePreview } from '@/lib/seo/indexing'
import { breadcrumbJsonLd } from '@/lib/seo/structured-data'
import { SCAMSHIELD_SUPPORT_URL, SUPPORT_GROUPS, SUPPORT_LAST_CHECKED, type SupportContact } from '@/lib/resources/support-help'

// Resources → Emotional support (Elena, 9 Dec 2026): helplines and counselling for scam victims, server-rendered
// from lib/resources/support-help.ts, every number from the service's own site or a government page.

const TITLE = 'Emotional support after a scam in Singapore · GuideBuoy'
const DESCRIPTION =
  'Helplines, counselling and victim care for people affected by a scam in Singapore, with financial and debt help. Every number from an official source.'

const sectionTitle = 'text-[1.75rem] leading-tight font-semibold sm:text-[2rem] text-harbor-deep'

function formatChecked(isoDate: string) {
  return new Date(`${isoDate}T00:00:00Z`).toLocaleDateString('en-SG', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
}

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: pageAlternates('/resources/support'),
  ...pagePreview('/resources/support', TITLE, DESCRIPTION),
}

function ContactLink({ contact }: { contact: SupportContact }) {
  const external = contact.kind !== 'phone'
  const Icon = contact.kind === 'phone' ? PhoneCall : contact.kind === 'whatsapp' ? MessageCircle : ExternalLink
  return (
    <a
      href={contact.href}
      {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
      className="inline-flex min-h-11 items-center gap-2 font-semibold text-primary underline underline-offset-4"
    >
      <Icon className="size-4" aria-hidden="true" />
      {contact.display}
      {external ? <span className="sr-only"> (opens in a new tab)</span> : null}
    </a>
  )
}

export default function SupportPage() {
  return (
    <MarketingPage
      eyebrow="Resources"
      title="You do not have to carry this alone."
      intro="Losing money to a scam can be distressing, whatever the amount. Talking to family, friends or a trained counsellor can help. Here is who you can reach, at any hour or by appointment."
    >
      <JsonLd
        data={breadcrumbJsonLd([
          { name: 'Home', path: '/' },
          { name: 'Resources', path: '/resources' },
          { name: 'Emotional support', path: '/resources/support' },
        ])}
      />
      <MarketingSection>
        <aside className="rounded-2xl border border-destructive/30 bg-harbor-error-tint p-6" aria-labelledby="urgent-title">
          <div className="flex gap-4">
            <HeartHandshake className="mt-1 size-6 shrink-0 text-destructive" aria-hidden="true" />
            <div>
              <h2 id="urgent-title" className="text-xl font-semibold">If you or someone else is in danger right now</h2>
              <p className="mt-2 leading-7">
                Call <a href="tel:995" className="font-semibold underline">995</a> for an ambulance or{' '}
                <a href="tel:999" className="font-semibold underline">999</a> for the police, or go to the nearest emergency department. If you
                are thinking about ending your life, call the Samaritans of Singapore on{' '}
                <a href="tel:1767" className="font-semibold underline">1767</a>, at any hour.
              </p>
            </div>
          </div>
        </aside>

        <p className="mt-10 max-w-3xl leading-7 text-muted-foreground">
          The list starts from ScamShield’s{' '}
          <a href={SCAMSHIELD_SUPPORT_URL} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">
            avenues of support for scam victims<span className="sr-only"> (opens in a new tab)</span>
          </a>
          . Each number was checked on the service’s own website or a government page. Last checked{' '}
          <time dateTime={SUPPORT_LAST_CHECKED}>{formatChecked(SUPPORT_LAST_CHECKED)}</time>. GuideBuoy is not affiliated with or endorsed by
          these organisations.
        </p>

        {SUPPORT_GROUPS.map((group) => (
          <section key={group.id} id={group.id} className="mt-10 scroll-mt-24" aria-labelledby={`${group.id}-title`}>
            <h2 id={`${group.id}-title`} className={sectionTitle}>{group.title}</h2>
            <p className="mt-3 max-w-3xl leading-7">{group.intro}</p>
            {group.services.length ? (
              <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {group.services.map((service) => (
                  <li key={service.name} className="flex flex-col rounded-card border bg-card p-5">
                    <h3 className="font-semibold text-harbor-deep">{service.name}</h3>
                    <p className="mt-1 leading-7 text-muted-foreground">{service.line}</p>
                    <div className="mt-2 flex flex-col">
                      {service.contacts.map((contact) => (
                        <ContactLink key={contact.href} contact={contact} />
                      ))}
                    </div>
                    <a href={service.sourceUrl} target="_blank" rel="noopener noreferrer" className="mt-auto inline-flex min-h-11 items-center pt-2 text-sm underline underline-offset-4">
                      Source<span className="sr-only"> for {service.name} (opens in a new tab)</span>
                    </a>
                  </li>
                ))}
              </ul>
            ) : null}
          </section>
        ))}

        <div className="mt-10 rounded-2xl bg-harbor-sage-tint p-6">
          <p className="leading-7">
            When you feel ready to deal with the bank, the{' '}
            <Link href="/resources" className="font-semibold underline underline-offset-4">fraud hotlines and official help</Link> and the{' '}
            <Link href="/guides/scammed-in-singapore-what-to-do-first" className="font-semibold underline underline-offset-4">
              step-by-step guide for the first hours after a scam
            </Link>{' '}
            set out what to do next.
          </p>
        </div>
      </MarketingSection>
    </MarketingPage>
  )
}
