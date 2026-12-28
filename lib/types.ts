export interface BioVariant {
  text: string
  // Turns the first occurrence of `text` in the bio into a link.
  link?: { text: string; href: string }
}

export interface LinkItem {
  title: string
  slug: string
  href?: string
  isHeader?: boolean
  spaceBefore?: boolean
}

interface BaseTile {
  id: string
  url: string
  title: string
  // Who wrote or made it, shown under the title.
  author: string
  // How big it is in the collage, where 1 is an ordinary size. Left out, it gets a random size around that.
  scale?: number
}

export interface SpotifyTile extends BaseTile {
  kind: 'spotify'
  // Playlist cover, shown on the iPod's screen.
  cover: string
}

export interface LinkTile extends BaseTile {
  kind: 'link'
  // Cut-out picture of a thing: a transparent AVIF or PNG, or an SVG, in public/.
  art: string
}

export type TileItem = SpotifyTile | LinkTile

export type Screen = 'phone' | 'tablet' | 'desktop'

// Position in percent of the collage's width: x, y and width w. The picture is a percent of the item's
// width, centered over its caption; tilt r is in degrees.
export interface Placement {
  x: number
  y: number
  w: number
  a: number
  r: number
}

export interface CollageItem {
  tile: TileItem
  // Size of the picture, in px for an AVIF or PNG and in viewBox units for an SVG.
  width: number
  height: number
  place: Record<Screen, Placement>
}

export interface CollageLayout {
  height: Record<Screen, number>
  items: CollageItem[]
}

export interface MenuItem {
  label?: string
  href?: string
  divider?: boolean
  external?: boolean
  children?: MenuItem[]
}

export interface ReadingPage {
  title: string
  subtitle?: string
  html: string
  // Set for writing imported from elsewhere: publish date (YYYY-MM-DD) and original URL.
  date?: string
  source?: string
}
