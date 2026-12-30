// Scatters the links and playlists down the page like a loose masonry: varied sizes, slight tilts.
// Positions are worked out at build time for each screen size, so a new item finds its own spot. Many
// scatters are tried and the one with the fewest holes and the fewest things lined up in columns is
// kept, so adding or resizing one item can move the others.
// Units are percent of the collage's width, for both x and y, so a layout scales with the screen.
import fs from 'node:fs'
import path from 'node:path'
import { IPOD_SIZE } from '@/components/Ipod'
import { CAPTION } from '@/components/TilesSection'
import type { CollageItem, CollageLayout, Placement, Screen, TileItem } from './types'

// minWidthPx is the narrowest collage each layout is drawn for, where captions take the most room: phone is a
// 280px screen less padding, and tablet and desktop match the @container queries in TilesSection.module.css.
const screens: Record<Screen, { minWidthPx: number; base: number; min: number; max: number; gap: number }> = {
  phone: { minWidthPx: 248, base: 40, min: 30, max: 62, gap: 4 },
  tablet: { minWidthPx: 600, base: 24, min: 17, max: 38, gap: 2.5 },
  desktop: { minWidthPx: 1000, base: 15.5, min: 11, max: 25, gap: 1.8 },
}

// Average width of a character in the caption's font, Inter.
const CHAR_WIDTH = CAPTION.fontSize * 0.555

// Tallest a picture with no scale of its own can be, as a multiple of the screen's base width.
const MAX_HEIGHT = 1.6

// How many scatters to try for each screen.
const TRIES = 4000

// Two things stacked with their middles this close, in percent of the width, look like a column. Each such
// pair counts against a scatter as much as this much extra height, as a multiple of the base width.
const LINED_UP = 1.5
const LINED_UP_COST = 0.15

export function layoutCollage(tiles: TileItem[]): CollageLayout {
  const items = tiles.map((tile) => {
    const size = tile.kind === 'link' ? sizeOf(tile.art) : IPOD_SIZE
    return { tile, ...size, aspect: size.width / size.height }
  })
  const placed = (Object.keys(screens) as Screen[]).map((screen) => {
    const tries = Array.from({ length: TRIES }, (_, i) => scatter(items, screen, i))
    return [screen, tries.reduce((best, next) => (next.cost < best.cost ? next : best))] as const
  })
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

function scatter(items: { tile: TileItem; aspect: number }[], screen: Screen, attempt: number) {
  const { minWidthPx, base, min, max, gap } = screens[screen]
  // Heights still to fill under each stretch of the width, left to right.
  let skyline = [{ x0: 0, x1: 100, y: 0 }]

  const toUnits = (px: number) => px / (minWidthPx / 100)

  const places = items.map(({ tile, aspect }) => {
    // The size it aims for and its tilt belong to the item, so they're the same in every attempt. Its spot
    // changes, and it may shrink a little to fit there.
    const own = seeded(`${tile.id}:${screen}`)
    const random = seeded(`${tile.id}:${screen}:${attempt}`)
    // Same picture area whatever its shape, times its scale or a random one so the collage isn't uniform.
    // The item is never narrower than a readable caption.
    const usual = base * Math.sqrt(aspect)
    const ideal = tile.scale
      ? usual * tile.scale
      : Math.min(clamp(usual * (0.7 + 0.7 * own()), min, max), MAX_HEIGHT * base * aspect)
    const art = Math.min(ideal, 100 - gap)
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
    const fits = runs.filter((r) => r.x1 - r.x0 - gap >= Math.max(toUnits(CAPTION.minWidth), 0.8 * box))
    const lowest = Math.min(...fits.map((r) => r.y))
    const near = fits.filter((r) => r.y <= lowest + gap)
    const run = near[Math.floor(random() * near.length)]

    const room = run.x1 - run.x0 - gap
    const w = Math.min(box, room)
    const artW = Math.min(art, w)
    const h = artW / aspect + toUnits(captionHeight(tile, (w / 100) * minWidthPx))
    const x = run.x0 + gap / 2 + random() * (room - w)
    const y = run.y + random() * gap
    skyline = raise(skyline, x - gap / 2, x + w + gap / 2, y + h + gap)
    const tilt = tile.kind === 'link' ? 7 : 4
    return {
      x: round(x),
      y: round(y),
      w: round(w),
      a: round((artW / w) * 100),
      r: round((own() * 2 - 1) * tilt),
    }
  })

  // A shorter collage has fewer holes inside it, and an even bottom edge has fewer below.
  const height = Math.max(...skyline.map((s) => s.y))
  const below = skyline.reduce((sum, s) => sum + ((height - s.y) * (s.x1 - s.x0)) / 100, 0)
  return { height: round(height), cost: height + below + LINED_UP_COST * base * linedUp(places), places }
}

// How many things have the next one down in line with them.
function linedUp(places: Placement[]) {
  const middle = (p: Placement) => p.x + p.w / 2
  return places.filter((p) => {
    const under = places.filter((q) => q.y > p.y && q.x < middle(p) && q.x + q.w > middle(p))
    const next = under.sort((a, b) => a.y - b.y)[0]
    return next && Math.abs(middle(next) - middle(p)) < LINED_UP
  }).length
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
