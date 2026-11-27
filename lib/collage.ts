// Scatters the links and playlists down the page like a loose masonry: varied sizes, slight tilts.
// Positions are worked out at build time for each screen size, so a new item finds its own spot.
// Units are percent of the collage's width, for both x and y, so a layout scales with the screen.
import fs from 'node:fs'
import path from 'node:path'
import { IPOD_SIZE } from '@/components/Ipod'
import { CAPTION } from '@/components/TilesSection'
import type { CollageItem, CollageLayout, Screen, TileItem } from './types'

// minWidthPx is the narrowest collage each layout is drawn for, where captions take the most room: phone is a
// 280px screen less padding, and tablet and desktop match the @container queries in TilesSection.module.css.
const screens: Record<Screen, { minWidthPx: number; base: number; min: number; max: number; gap: number }> = {
  phone: { minWidthPx: 248, base: 40, min: 30, max: 62, gap: 4 },
  tablet: { minWidthPx: 600, base: 24, min: 17, max: 38, gap: 2.5 },
  desktop: { minWidthPx: 1000, base: 15.5, min: 11, max: 25, gap: 1.8 },
}

// Average width of a character in the caption's font, Inter.
const CHAR_WIDTH = CAPTION.fontSize * 0.555

// Tallest a picture can be, as a multiple of the screen's base width.
const MAX_HEIGHT = 1.6

export function layoutCollage(tiles: TileItem[]): CollageLayout {
  const items = tiles.map((tile) => {
    const size = tile.kind === 'link' ? sizeOf(tile.art) : IPOD_SIZE
    return { tile, ...size, aspect: size.width / size.height }
  })
  const placed = (Object.keys(screens) as Screen[]).map((screen) => [screen, scatter(items, screen)] as const)
  const byScreen = <T,>(pick: (layout: (typeof placed)[number][1]) => T) =>
    Object.fromEntries(placed.map(([screen, layout]) => [screen, pick(layout)])) as Record<Screen, T>

  return {
    height: byScreen((layout) => layout.height),
    items: items.map(({ tile, width, height }, i): CollageItem => ({
      tile,
      width,
      height,
      place: byScreen((layout) => layout.places[i]),
    })),
  }
}

function scatter(items: { tile: TileItem; aspect: number }[], screen: Screen) {
  const { minWidthPx, base, min, max, gap } = screens[screen]
  // Heights still to fill under each stretch of the width, left to right.
  let skyline = [{ x0: 0, x1: 100, y: 0 }]

  const toUnits = (px: number) => px / (minWidthPx / 100)

  const places = items.map(({ tile, aspect }) => {
    const random = seeded(`${tile.id}:${screen}`)
    // Same picture area whatever its shape, then a random size so the collage isn't uniform. Tall, thin
    // things are capped in height, and the item is never narrower than a readable caption.
    const ideal = clamp(base * Math.sqrt(aspect) * (0.7 + 0.7 * random()), min, max)
    const art = Math.min(ideal, MAX_HEIGHT * base * aspect)
    const box = Math.max(art, toUnits(CAPTION.minWidth))

    // Open stretches: each skyline step widened over its lower neighbours. Take the lowest one the item
    // fits, shrinking it by up to a fifth to fill a gap; near-ties are broken at random.
    const runs = skyline.map((s, i) => {
      let a = i
      let b = i
      while (a > 0 && skyline[a - 1].y <= s.y) a--
      while (b < skyline.length - 1 && skyline[b + 1].y <= s.y) b++
      return { x0: skyline[a].x0, x1: skyline[b].x1, y: s.y }
    })
    const fits = runs.filter((r) => r.x1 - r.x0 >= Math.max(toUnits(CAPTION.minWidth), 0.8 * box))
    const lowest = Math.min(...fits.map((r) => r.y))
    const near = fits.filter((r) => r.y <= lowest + gap)
    const run = near[Math.floor(random() * near.length)]

    const w = Math.min(box, run.x1 - run.x0)
    const artW = Math.min(art, w)
    const h = artW / aspect + toUnits(captionHeight(tile, (w / 100) * minWidthPx))
    const x = run.x0 + random() * (run.x1 - run.x0 - w)
    const y = run.y + random() * gap
    skyline = raise(skyline, x, x + w, y + h + gap)
    const tilt = tile.kind === 'link' ? 7 : 4
    return {
      x: round(x),
      y: round(y),
      w: round(w),
      a: round((artW / w) * 100),
      r: round((random() * 2 - 1) * tilt),
    }
  })

  return { height: round(Math.max(...skyline.map((s) => s.y))), places }
}

// Sets the skyline to height y between x0 and x1.
function raise(skyline: { x0: number; x1: number; y: number }[], x0: number, x1: number, y: number) {
  const out = skyline.flatMap((s) =>
    s.x1 <= x0 || s.x0 >= x1
      ? [s]
      : [
          ...(s.x0 < x0 ? [{ ...s, x1: x0 }] : []),
          ...(s.x1 > x1 ? [{ ...s, x0: x1 }] : []),
        ]
  )
  out.push({ x0, x1, y })
  return out.sort((a, b) => a.x0 - b.x0)
}

// The title's lines and the author's, each wrapped to the item's width.
function captionHeight(tile: TileItem, widthPx: number) {
  const perLine = Math.max(1, Math.floor(widthPx / CHAR_WIDTH))
  const lines = Math.ceil(tile.title.length / perLine) + Math.ceil(tile.author.length / perLine)
  return CAPTION.marginTop + lines * CAPTION.lineHeight
}

// Size of an AVIF, PNG or SVG in public/.
function sizeOf(src: string) {
  const file = path.join(process.cwd(), 'public', src)
  if (src.endsWith('.avif')) {
    // "ispe" boxes give sizes: 4 bytes of version and flags, then width and height. A large picture is
    // stored as a grid of tiles, each with its own, so the whole picture is the largest.
    const bytes = fs.readFileSync(file)
    let size = { width: 0, height: 0 }
    for (let at = bytes.indexOf('ispe'); at > 0; at = bytes.indexOf('ispe', at + 4)) {
      const found = { width: bytes.readUInt32BE(at + 8), height: bytes.readUInt32BE(at + 12) }
      if (found.width * found.height > size.width * size.height) size = found
    }
    if (size.width) return size
  }
  if (src.endsWith('.png')) {
    const head = fs.readFileSync(file).subarray(16, 24)
    return { width: head.readUInt32BE(0), height: head.readUInt32BE(4) }
  }
  if (src.endsWith('.svg')) {
    const viewBox = fs.readFileSync(file, 'utf8').match(/viewBox="[\d.-]+ [\d.-]+ ([\d.]+) ([\d.]+)"/)
    if (viewBox) return { width: Number(viewBox[1]), height: Number(viewBox[2]) }
  }
  throw new Error(`Collage art must be an AVIF, a PNG or an SVG with a viewBox: ${src}`)
}

// The same random numbers on every build, different for each item and screen.
function seeded(key: string) {
  let seed = key.split('').reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619), 2166136261)
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n))
const round = (n: number) => Math.round(n * 100) / 100
