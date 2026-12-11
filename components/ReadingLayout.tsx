import Link from 'next/link'
import { useRouter } from 'next/router'
import { canGoBackWithinSite } from '@/lib/navigation'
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
  const router = useRouter()

  return (
    <article className={styles.container}>
      <Link
        href="/#links"
        className={styles.back}
        // Back to the spot the visitor came from; opened directly, go to the list of writing instead.
        onClick={(e) => {
          if (!canGoBackWithinSite()) return
          e.preventDefault()
          router.back()
        }}
      >
        &larr; Back
      </Link>
      <header className={styles.header}>
        <h1 className={styles.title}>{page.title}</h1>
        {page.subtitle && <p className={styles.subtitle}>{page.subtitle}</p>}
        {page.date && <p className={styles.date}>{formatDate(page.date)}</p>}
      </header>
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
