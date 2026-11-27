import { useState, useCallback, CSSProperties } from 'react'
import type { BioVariant } from '@/lib/types'
import styles from './BioSlider.module.css'

interface BioSliderProps {
  variants: BioVariant[]
}

function BioText({ text, link }: BioVariant) {
  const at = link ? text.indexOf(link.text) : -1
  if (!link || at === -1) return <>{text}</>
  return (
    <>
      {text.slice(0, at)}
      <a href={link.href} target="_blank" rel="noopener noreferrer" className={styles.link}>
        {link.text}
      </a>
      {text.slice(at + link.text.length)}
    </>
  )
}

export default function BioSlider({ variants }: BioSliderProps) {
  // Start on the last variant, "Professional Justin".
  const [index, setIndex] = useState(variants.length - 1)
  const [fading, setFading] = useState(false)
  const [displayIndex, setDisplayIndex] = useState(variants.length - 1)

  const handleChange = useCallback(
    (newIndex: number) => {
      if (newIndex === index) return
      setFading(true)
      setTimeout(() => {
        setDisplayIndex(newIndex)
        setIndex(newIndex)
        setFading(false)
      }, 150)
    },
    [index]
  )

  // Calculate progress percentage for background gradient
  const progress = (index / (variants.length - 1)) * 100

  return (
    <div className={styles.wrapper}>
      <div className={styles.textContainer}>
        <p
          className={`${styles.variantText} ${
            fading ? styles.fadeOut : styles.fadeIn
          }`}
        >
          <BioText {...variants[displayIndex]} />
        </p>
      </div>

      <div className={styles.sliderSection}>
        <div className={styles.sliderContainer}>
          <span className={styles.label}>Fun Justin</span>
          <input
            type="range"
            min={0}
            max={variants.length - 1}
            value={index}
            onChange={(e) => handleChange(Number(e.target.value))}
            className={styles.slider}
            style={{ '--progress': `${progress}%` } as CSSProperties}
            aria-label="Bio personality slider"
          />
          <span className={styles.label}>Professional Justin</span>
        </div>
      </div>
    </div>
  )
}
