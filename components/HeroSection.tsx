import styles from './HeroSection.module.css'

export default function HeroSection() {
  return (
    <section id="hero" className={styles.hero}>
      <div className={styles.typeContainer}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/hero-letters.svg"
          width={1161}
          height={523}
          className={styles.letters}
          alt="Justin Graham, Master Notes"
        />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/matisse.avif"
          className={styles.character}
          alt=""
          aria-hidden="true"
        />
      </div>
      <div className={styles.divider} />
    </section>
  )
}
