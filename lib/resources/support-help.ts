// Resources → Emotional support (Elena, 9 Dec 2026). Server-rendered from this file. The starting list is ScamShield's
// "Avenues of support" for scam victims (sourceUrl below); each service's own website, or a government page, confirms
// every number added on top of it. Hours are shown only where the source states them. Elena reviews this list before
// each production release that changes it.

export const SUPPORT_LAST_CHECKED = '2026-12-09'

export const SCAMSHIELD_SUPPORT_URL = 'https://www.scamshield.gov.sg/avenues-of-support/'

export type SupportContact = {
  // How the number is written, the same number for a link, and what kind of link it is.
  display: string
  href: string
  kind: 'phone' | 'whatsapp' | 'web'
}

export type SupportService = {
  name: string
  // One line from the source's own description: who it is for, and when it answers.
  line: string
  contacts: readonly SupportContact[]
  sourceUrl: string
}

export type SupportGroup = {
  id: string
  title: string
  intro: string
  services: readonly SupportService[]
}

const phone = (display: string, digits: string): SupportContact => ({ display, href: `tel:${digits}`, kind: 'phone' })

export const SUPPORT_GROUPS: readonly SupportGroup[] = [
  {
    id: 'talk-now',
    title: 'Talk to someone now, at any hour',
    intro: 'These lines answer 24 hours a day, every day.',
    services: [
      {
        name: 'national mindline 1771',
        line: 'Singapore’s national mental health helpline and textline, with trained counsellors. Call, message on WhatsApp, or chat online.',
        contacts: [
          phone('1771', '1771'),
          { display: 'WhatsApp 6669 1771', href: 'https://api.whatsapp.com/send/?phone=6566691771', kind: 'whatsapp' },
          { display: 'Chat on mindline.sg', href: 'https://mindline.sg/fsmh', kind: 'web' },
        ],
        sourceUrl: 'https://www.moh.gov.sg/seeking-healthcare/find-a-facility-or-service/mental-health-services/',
      },
      {
        name: 'Samaritans of Singapore (SOS)',
        line: 'Emotional support for anyone in distress or crisis, by trained volunteers. You can stay anonymous.',
        contacts: [
          phone('1767', '1767'),
          { display: 'CareText on WhatsApp 9151 1767', href: 'https://api.whatsapp.com/send/?phone=6591511767', kind: 'whatsapp' },
        ],
        sourceUrl: 'https://www.sos.org.sg/contact-us/',
      },
      {
        name: 'Institute of Mental Health Helpline',
        line: 'The 24-hour mental health helpline of the Institute of Mental Health.',
        contacts: [phone('6389 2222', '+6563892222')],
        sourceUrl: SCAMSHIELD_SUPPORT_URL,
      },
    ],
  },
  {
    id: 'victim-care',
    title: 'A Victim Care Officer, through the police',
    intro:
      'Victim Care Officers are trained volunteers who work with the Singapore Police Force. They give emotional and practical support to victims of crime, scams included, from the police statement through to any court trial, and can point you to longer-term help. To ask for one, tell the Investigation Officer handling your police report.',
    services: [],
  },
  {
    id: 'counselling',
    title: 'Counselling',
    intro: 'Counselling services listed by ScamShield for people affected by scams. Call to ask about hours and fees.',
    services: [
      { name: 'Singapore Association for Mental Health', line: 'The mental health helpline of the Singapore Association for Mental Health.', contacts: [phone('1800 283 7019', '+6518002837019')], sourceUrl: SCAMSHIELD_SUPPORT_URL },
      { name: 'Counselling and Care Centre', line: 'A counselling centre listed by ScamShield for people affected by scams.', contacts: [phone('6536 6366', '+6565366366')], sourceUrl: SCAMSHIELD_SUPPORT_URL },
      { name: 'TOUCHline (Counselling)', line: 'The counselling line of TOUCH Community Services.', contacts: [phone('1800 377 2252', '+6518003772252')], sourceUrl: SCAMSHIELD_SUPPORT_URL },
      { name: 'Care Corner Mandarin Counselling Hotline', line: 'A toll-free counselling hotline in Mandarin.', contacts: [phone('1800 3535 800', '+6518003535800')], sourceUrl: SCAMSHIELD_SUPPORT_URL },
      { name: 'Care Corner Counselling Centre', line: 'The counselling centre of Care Corner Singapore.', contacts: [phone('6353 1180', '+6563531180')], sourceUrl: SCAMSHIELD_SUPPORT_URL },
      { name: 'Silver Ribbon (Singapore)', line: 'A mental health charity; ScamShield lists its counselling service.', contacts: [phone('6386 1928', '+6563861928')], sourceUrl: SCAMSHIELD_SUPPORT_URL },
    ],
  },
  {
    id: 'money',
    title: 'If the loss has left you short of money or in debt',
    intro: 'Help with basic needs, with family and social difficulties, and with debts.',
    services: [
      {
        name: 'ComCare hotline (Ministry of Social and Family Development)',
        line: 'Financial assistance and social support for people who have difficulty meeting basic needs. Open 7am to midnight, every day.',
        contacts: [phone('1800 222 0000', '+6518002220000')],
        sourceUrl: 'https://www.msf.gov.sg/contact-us-feedback',
      },
      {
        name: 'Family Service Centres',
        line: 'Social workers in your neighbourhood who help with emotional, family and social difficulties. No referral needed. Call ComCare to find your nearest centre.',
        contacts: [{ display: 'About Family Service Centres', href: 'https://www.msf.gov.sg/article/programmes/Family-Service-Centres', kind: 'web' }],
        sourceUrl: 'https://supportgowhere.life.gov.sg/services/SVC-FSCF/family-service-centre-fsc',
      },
      {
        name: 'Credit Counselling Singapore',
        line: 'A non-profit that helps people who are struggling with debt.',
        contacts: [phone('6225 5227', '+6562255227')],
        sourceUrl: 'https://ipd.ica.gov.sg/wellbeing-resources/finances/providers/',
      },
    ],
  },
]
