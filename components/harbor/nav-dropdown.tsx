'use client'

import Link from 'next/link'
import { ChevronDown } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import type { NavLink } from '@/lib/navigation'
import { cn } from '@/lib/utils'

// A menu item with children (Resources: the Resources page and Guides). A button opens a list of links; Escape, a
// click outside, choosing a link or moving to another page closes it. Keyboard: Tab reaches the button, Enter or
// Space opens it, Tab moves through the links.
export function NavDropdown({ item, pathname, linkClass }: { item: NavLink; pathname: string; linkClass: (href: string) => string }) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const listId = useId()
  const children = item.children ?? []
  const current = children.some((child) => child.href === pathname)

  useEffect(() => setOpen(false), [pathname])

  useEffect(() => {
    if (!open) return
    const onPointer = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false)
        buttonRef.current?.focus()
      }
    }
    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div
      ref={rootRef}
      className="relative"
      onBlur={(event) => {
        if (!rootRef.current?.contains(event.relatedTarget as Node | null)) setOpen(false)
      }}
    >
      <button
        ref={buttonRef}
        type="button"
        className={cn(linkClass(item.href), 'gap-1', current && 'bg-accent text-foreground')}
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setOpen((value) => !value)}
      >
        {item.label}
        <ChevronDown aria-hidden="true" className={cn('size-4 transition-transform motion-reduce:transition-none', open && 'rotate-180')} />
      </button>
      <ul
        id={listId}
        hidden={!open}
        className="absolute left-0 top-full z-50 mt-1 min-w-48 rounded-card border bg-popover p-1 shadow-md"
      >
        {children.map((child) => (
          <li key={child.href}>
            <Link
              href={child.href}
              className={cn(linkClass(child.href), 'w-full rounded-md')}
              aria-current={pathname === child.href ? 'page' : undefined}
              onClick={() => setOpen(false)}
            >
              {child.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
