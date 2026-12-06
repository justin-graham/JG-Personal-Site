import { useEffect } from 'react'
import Link from 'next/link'
import type { LinkItem } from '@/lib/types'
import styles from './LinkList.module.css'

interface LinkListProps {
  items: LinkItem[]
}

// Writing on GitHub Pages loads as a separate page, and Next.js only restores the scroll position for its
// own pages, so the spot the visitor left from is kept here for when they come back.
const SCROLL_KEY = 'links-scroll'

const store = (write: (storage: Storage) => string | null | void) => {
  try {
    return write(sessionStorage)
  } catch {
    return null // Storage can be blocked, e.g. in private windows; then the page just opens at the top.
  }
}

export default function LinkList({ items }: LinkListProps) {
  useEffect(() => {
    const saved = store((s) => s.getItem(SCROLL_KEY))
    store((s) => s.removeItem(SCROLL_KEY))
    const arrival = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined
    if (saved && arrival?.type === 'back_forward') window.scrollTo({ top: Number(saved), behavior: 'instant' })
  }, [])

  return (
    <section id="links" className={styles.section}>
      <ul className={styles.list}>
        {items.map((link) => {
          const className = [
            link.isHeader ? styles.header : styles.item,
            link.spaceBefore ? styles.spaceBefore : '',
          ]
            .filter(Boolean)
            .join(' ')

          return (
            <li key={link.slug} className={className}>
              {link.isHeader ? (
                <span className={styles.headerText}>{link.title}</span>
              ) : link.href?.startsWith('/') && link.href.endsWith('/') ? (
                // GitHub Pages writing proxied by next.config.mjs: not a Next.js page, so do a full page load.
                <a href={link.href} onClick={() => store((s) => s.setItem(SCROLL_KEY, String(window.scrollY)))}>
                  {link.title}
                  <span className={styles.arrow}>&rarr;</span>
                </a>
              ) : link.href?.startsWith('/') ? (
                <Link href={link.href}>
                  {link.title}
                  <span className={styles.arrow}>&rarr;</span>
                </Link>
              ) : link.href ? (
                <a href={link.href} target="_blank" rel="noopener noreferrer">
                  {link.title}
                  <span className={styles.arrow}>&rarr;</span>
                </a>
              ) : (
                <Link href={`/${link.slug}`}>
                  {link.title}
                  <span className={styles.arrow}>&rarr;</span>
                </Link>
              )}
            </li>
          )
        })}
      </ul>
    </section>
  )
}
