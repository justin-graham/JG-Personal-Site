import { useEffect, useRef, useState, type CSSProperties } from 'react'
import Ipod from './Ipod'
import type { CollageItem, CollageLayout, SpotifyTile } from '@/lib/types'
import styles from './TilesSection.module.css'

interface TilesSectionProps {
  layout: CollageLayout
}

// Caption text in px. lib/collage.ts leaves room for captions this size.
export const CAPTION = { fontSize: 11, lineHeight: 15, marginTop: 8, minWidth: 110 }

// Positions from lib/collage.ts as CSS variables, e.g. --x-phone, which the stylesheet picks from per screen size.
function placement(item: CollageItem) {
  return Object.fromEntries(
    Object.entries(item.place).flatMap(([screen, place]) =>
      Object.entries(place).map(([key, value]) => [`--${key}-${screen}`, value])
    )
  ) as CSSProperties
}

const embedSrc = (playlistUrl: string) =>
  `${playlistUrl.replace('open.spotify.com/', 'open.spotify.com/embed/')}?utm_source=generator`

export default function TilesSection({ layout }: TilesSectionProps) {
  const player = useRef<HTMLDialogElement>(null)
  const [playing, setPlaying] = useState<SpotifyTile | null>(null)

  useEffect(() => {
    if (playing) player.current?.showModal()
  }, [playing])

  const collage = {
    ...Object.fromEntries(Object.entries(layout.height).map(([screen, h]) => [`--h-${screen}`, h])),
    '--caption-size': `${CAPTION.fontSize}px`,
    '--caption-line': `${CAPTION.lineHeight}px`,
    '--caption-gap': `${CAPTION.marginTop}px`,
  } as CSSProperties

  return (
    <section id="tiles" className={styles.section}>
      <div className={styles.collage} style={collage}>
        {layout.items.map((item) => {
          const { tile } = item
          const caption = (
            <span className={styles.caption}>
              <span className={styles.title}>{tile.title}</span>
              <span className={styles.author}>{tile.author}</span>
            </span>
          )

          return (
            <div key={tile.id} className={styles.item} style={placement(item)}>
              {tile.kind === 'link' ? (
                <a href={tile.url} target="_blank" rel="noopener noreferrer" className={styles.thing}>
                  <img
                    src={tile.art}
                    alt=""
                    width={item.width}
                    height={item.height}
                    loading="lazy"
                    decoding="async"
                    className={styles.art}
                  />
                  {caption}
                </a>
              ) : (
                <button
                  type="button"
                  className={styles.thing}
                  aria-haspopup="dialog"
                  aria-label={`${tile.title}, ${tile.author}, Spotify playlist`}
                  onClick={() => setPlaying(tile)}
                >
                  <Ipod id={tile.id} title={tile.title} author={tile.author} cover={tile.cover} className={styles.art} />
                  {caption}
                </button>
              )}
            </div>
          )
        })}
      </div>

      <dialog
        ref={player}
        className={styles.player}
        aria-label={playing ? `${playing.title} on Spotify` : undefined}
        onClose={() => setPlaying(null)}
        // The contents fill the dialog, so a click on the dialog itself is a click on the backdrop.
        onClick={(e) => e.target === e.currentTarget && player.current?.close()}
      >
        {playing && (
          <div>
            <button type="button" className={styles.close} onClick={() => player.current?.close()}>
              Close
            </button>
            <iframe
              src={embedSrc(playing.url)}
              className={styles.embed}
              height="352"
              allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
              title={`${playing.title} playlist`}
            />
          </div>
        )}
      </dialog>
    </section>
  )
}
