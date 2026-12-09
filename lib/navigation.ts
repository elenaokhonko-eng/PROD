export type NavLink = {
  href: string
  label: string
  /** A menu item with children opens a dropdown; its own href is the first child's. */
  children?: NavLink[]
}

import { PUBLISHED_GUIDES } from "./guides/published.mjs"

export const RESOURCES_LINK: NavLink = { href: "/resources", label: "Resources" }

// Brief W1 §I, §O: Resources is a dropdown: the Resources page, Emotional support (Elena, 9 Dec 2026), and Guides
// once a guide is published (Elena, 4 Dec 2026; replaces "Guides after Resources" of 19 Nov).
export const menuLinks = (publishedGuides: number): NavLink[] => [
  { href: "/how-it-works", label: "How it works" },
  { href: "/pricing", label: "Pricing" },
  {
    ...RESOURCES_LINK,
    children: [
      { href: "/resources", label: "Help and hotlines" },
      { href: "/resources/support", label: "Emotional support" },
      ...(publishedGuides > 0 ? [{ href: "/guides", label: "Guides" }] : []),
    ],
  },
  { href: "/about", label: "About" },
  { href: "/faq", label: "FAQ" },
]

export const marketingNavLinks: NavLink[] = menuLinks(PUBLISHED_GUIDES.length)
