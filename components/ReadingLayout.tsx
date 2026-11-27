import Link from 'next/link'
import type { ReadingPage } from '@/lib/types'
import styles from './ReadingLayout.module.css'

interface ReadingLayoutProps {
  page: ReadingPage
}

const formatDate = (date: string) =>
  new Date(date).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  })

export default function ReadingLayout({ page }: ReadingLayoutProps) {
  return (
    <article className={styles.container}>
      <Link href="/#links" className={styles.back}>
        &larr; Back
      </Link>
      <h1 className={styles.title}>{page.title}</h1>
      {page.subtitle && <p className={styles.subtitle}>{page.subtitle}</p>}
      {page.date && <p className={styles.date}>{formatDate(page.date)}</p>}
      <div
        className={page.source ? `${styles.body} ${styles.imported}` : styles.body}
        dangerouslySetInnerHTML={{ __html: page.html }}
      />
      {page.source && (
        <p className={styles.source}>
          Originally published on <a href={page.source}>Substack</a>
        </p>
      )}
    </article>
  )
}
