// Draws the home page's big letters, filled with vines, leaves and flowers, into public/hero-letters.svg.
// Usage: node scripts/hero-letters.mjs
// The method follows Lingdong Huang's ornament sketches (github.com/LingDong-/dither-sketches): split a letter
// into cells, run stems along the edges between cells, then grow a leaf or a flower to fill each cell.
// hero-letters.json holds the letter outlines: Helvetica Bold and Regular, 1000 units to the em, y down.
import { readFileSync, writeFileSync } from 'node:fs'

const COLORS = { ground: '#1a1a1a', stem: '#e5cc99', leaf: '#b2e5cc', flower: '#ff7f66' }
const SEED = 7

// The picture is 250 units to line one's em. Letters are squeezed to 0.62 of their width and stretched to 1.4 times
// their height. size and tracking are in ems, and baseline is in ems from the picture's top. fine is the scale of
// the plants: line two has thinner strokes, so it needs smaller ones.
const EM = 250
const SQUEEZE = 0.62
const STRETCH = 1.4
const LINES = [
  { size: 1, tracking: -0.065, baseline: 1.043, fine: 1 },
  { size: 12.5 / 13, tracking: -0.025, baseline: 2.055, fine: 0.62 },
]
const HEIGHT = 2.09

// Sizes of the plants, in the picture's units before fine.
const CELL = 13 // typical width of a leaf's cell
const FLOWER_WEIGHT = 1.9 // how much wider a flower's cell is
const LEAVES_PER_FLOWER = 8
const MARGIN = 1.6 // nothing starts closer than this to a letter's edge
const RIM = 1 // solid edge kept clear all round, so letters stay crisp
const STEM = 1.7
const OUTLINE = 0.7
const EYE = 4

// The same random numbers on every run.
let seed = SEED
function random() {
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

// ---- Points and polygons

const add = (a, b) => [a[0] + b[0], a[1] + b[1]]
const sub = (a, b) => [a[0] - b[0], a[1] - b[1]]
const times = (a, k) => [a[0] * k, a[1] * k]
const mix = (a, b, t) => add(a, times(sub(b, a), t))
const dot = (a, b) => a[0] * b[0] + a[1] * b[1]
const cross = (a, b) => a[0] * b[1] - a[1] * b[0]
const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])
const toward = (angle) => [Math.cos(angle), Math.sin(angle)]
const average = (points) => times(points.reduce(add), 1 / points.length)
const sides = (polygons) => polygons.flatMap((g) => g.map((p, i) => [p, g[(i + 1) % g.length]]))

function isInside(p, walls) {
  let inside = false
  for (const [a, b] of walls) {
    if (a[1] > p[1] !== b[1] > p[1] && p[0] < a[0] + ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1])) inside = !inside
  }
  return inside
}

// How far p is from the nearest wall, or -1 outside them.
function depth(p, walls) {
  if (!isInside(p, walls)) return -1
  return Math.min(
    ...walls.map(([a, b]) => {
      const side = sub(b, a)
      const t = dot(sub(p, a), side) / (dot(side, side) || 1)
      return distance(p, mix(a, b, Math.min(1, Math.max(0, t))))
    })
  )
}

// How far you can go from p in a direction before meeting a wall.
function reach(p, direction, walls) {
  let nearest = Infinity
  for (const [a, b] of walls) {
    const side = sub(b, a)
    const slant = cross(direction, side)
    if (Math.abs(slant) < 1e-9) continue
    const along = cross(sub(a, p), side) / slant
    const across = cross(sub(a, p), direction) / slant
    if (along > 1e-6 && across >= 0 && across <= 1) nearest = Math.min(nearest, along)
  }
  return nearest
}

// ---- Drawing, as SVG path commands kept as arrays: ['M', p], ['C', p, p, p], ['Q', p, p], ['Z']

const drawing = () => ({ leaves: [], stems: [], petals: [], eyes: [] })

// Path data with every point relative to the one before, which is about half the size.
function pathData(commands) {
  const n = (v) => String(Math.round(v * 10) / 10).replace(/^(-?)0\./, '$1.')
  const snap = (p) => p.map((v) => Math.round(v * 10) / 10)
  let at = [0, 0]
  let start = at
  return commands
    .map(([letter, ...points]) => {
      if (letter === 'Z') {
        at = start
        return 'z'
      }
      const data = points.map((p) => sub(snap(p), at).map(n).join(' ')).join(' ').replace(/ -/g, '-')
      at = snap(points.at(-1))
      if (letter === 'M') start = at
      return letter.toLowerCase() + data
    })
    .join('')
}

// A smooth curve through all the points.
function curveThrough(points) {
  const curves = points.slice(1).map((to, i) => {
    const from = points[i]
    const before = points[i - 1] ?? from
    const after = points[i + 2] ?? to
    return ['C', add(from, times(sub(to, before), 1 / 6)), sub(to, times(sub(after, from), 1 / 6)), to]
  })
  return [['M', points[0]], ...curves]
}

// ---- Growing

// Splits a letter into cells: a few big ones for flowers, in the middle of the strokes, and small ones for leaves.
function plantSeeds(walls, polygons) {
  const xs = walls.map(([p]) => p[0])
  const ys = walls.map(([p]) => p[1])
  const [left, right, top, bottom] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
  const area = Math.abs(polygons.reduce((sum, g) => sum + sides([g]).reduce((s, [a, b]) => s + cross(a, b) / 2, 0), 0))
  const count = Math.round(area / (CELL ** 2 * 0.8))
  const flowers = Math.max(1, Math.round(count / (LEAVES_PER_FLOWER + 1)))

  const spot = () => {
    for (;;) {
      const p = [left + random() * (right - left), top + random() * (bottom - top)]
      const room = depth(p, walls)
      if (room > MARGIN) return { p, room }
    }
  }
  // Each seed is the best of 40 spots: the farthest from the others, and for flowers also well inside the stroke.
  const seeds = []
  for (let i = 0; i < count; i++) {
    const weight = i < flowers ? FLOWER_WEIGHT : 1
    const spots = Array.from({ length: 40 }, () => {
      const { p, room } = spot()
      const apart = Math.min(1e8, ...seeds.map((s) => distance(p, s.p) / s.weight))
      return { p, score: weight > 1 ? Math.min(apart, CELL * 3.2) * Math.min(room, 14) : apart }
    })
    seeds.push({ p: spots.reduce((a, b) => (b.score > a.score ? b : a)).p, weight })
  }

  // The part of the letter's box that's nearer to a seed than to any other, with the line between two seeds moved
  // away from the heavier one.
  const cellOf = (s) =>
    seeds.reduce(
      (cell, o) => {
        if (o === s) return cell
        const across = sub(o.p, s.p)
        const pull = ((s.weight ** 2 - o.weight ** 2) * (CELL * 0.42) ** 2) / (2 * dot(across, across))
        const middle = mix(s.p, o.p, Math.min(0.88, Math.max(0.12, 0.5 + pull)))
        const past = (p) => dot(sub(p, middle), across)
        return cell.flatMap((p, i) => {
          const q = cell[(i + 1) % cell.length]
          const [u, v] = [past(p), past(q)]
          return [...(u <= 0 ? [p] : []), ...(u < 0 !== v < 0 ? [mix(p, q, u / (u - v))] : [])]
        })
      },
      [[left, top], [right, top], [right, bottom], [left, bottom]]
    )
  // Moves seeds towards the middle of their cells, which evens the cells out.
  const settle = (rounds, flowerStep) => {
    for (let round = 0; round < rounds; round++) {
      const cells = seeds.map(cellOf)
      seeds.forEach((s, i) => {
        const corners = cells[i].filter((p) => isInside(p, walls))
        if (corners.length < 3) return
        const next = mix(s.p, average(corners), s.weight > 1 ? flowerStep : 0.6)
        if (depth(next, walls) > MARGIN) s.p = next
      })
    }
  }
  settle(4, 0.2)
  for (const s of seeds.filter((s) => s.weight > 1)) centre(s, seeds, walls)
  settle(2, 0)
  return seeds.map((s) => ({ ...s, cell: cellOf(s) }))
}

// Walks a flower uphill to the middle of its stroke, without crowding another flower.
function centre(flower, seeds, walls) {
  const others = seeds.filter((s) => s !== flower && s.weight > 1)
  for (let step = 1.2; step > 0.2; ) {
    const best = Array.from({ length: 12 }, (_, i) => add(flower.p, times(toward((i * Math.PI) / 6), step)))
      .filter((p) => others.every((o) => distance(o.p, p) > CELL * 1.7))
      .map((p) => ({ p, room: depth(p, walls) }))
      .reduce((a, b) => (b.room > a.room + 0.05 ? b : a), { p: flower.p, room: depth(flower.p, walls) })
    if (best.p === flower.p) step /= 2
    flower.p = best.p
  }
}

const link = (a, b) => {
  a.next.add(b)
  b.next.add(a)
}

// The corners where cells meet inside the letter, joined along the cells' edges. Stems grow along these.
function findCorners(seeds, walls) {
  const corners = []
  const cornerAt = (p) => {
    // Corners that nearly touch count as one, so stems don't run side by side.
    let corner = corners.find((c) => distance(c.p, p) < 3.2)
    if (!corner) corners.push((corner = { p, next: new Set(), seeds: new Set() }))
    return corner
  }
  for (const s of seeds) s.corners = s.cell.map((p) => (depth(p, walls) > MARGIN ? cornerAt(p) : null))
  for (const s of seeds) {
    s.corners.forEach((a, i) => {
      const b = s.corners[(i + 1) % s.corners.length]
      a?.seeds.add(s)
      if (a && b && a !== b && depth(mix(a.p, b.p, 0.5), walls) > MARGIN) link(a, b)
    })
  }
  // Smooths the network, pushes it clear of the flowers, and moves the cells to match.
  for (let round = 0; round < 2; round++) {
    const moved = corners.map((c) => {
      const clear = [...c.seeds].map((s) => times(sub(c.p, s.p), (s.weight - 1) * 0.06)).reduce(add)
      const smooth = c.next.size > 1 ? average([...c.next].map((o) => o.p)) : c.p
      const next = add(mix(c.p, smooth, 0.28), clear)
      return depth(next, walls) > MARGIN ? next : c.p
    })
    corners.forEach((c, i) => (c.p = moved[i]))
  }
  for (const s of seeds) s.cell = s.cell.map((p, i) => s.corners[i]?.p ?? p)
  bridgeGaps(corners, seeds, walls)
  return corners
}

// Where a stroke is only about a cell wide, the corners fall into separate groups and the vine would come out in
// pieces. This links nearby groups wherever a stem fits between the letter's edges and the flowers.
function bridgeGaps(corners, seeds, walls) {
  const flowers = seeds.filter((s) => s.weight > 1)
  const fits = (a, b) =>
    [0.15, 0.3, 0.45, 0.6, 0.75, 0.9]
      .map((t) => mix(a.p, b.p, t))
      .every((p) => depth(p, walls) > MARGIN && flowers.every((f) => distance(f.p, p) > CELL * 0.6))
  const connected = (a, b) => {
    const group = new Set([a])
    for (const c of group) for (const o of c.next) group.add(o)
    return group.has(b)
  }
  corners
    .flatMap((a, i) => corners.slice(i + 1).map((b) => ({ a, b, gap: distance(a.p, b.p) })))
    .filter(({ gap }) => gap < CELL * 1.7)
    .sort((p, q) => p.gap - q.gap)
    .forEach(({ a, b }) => {
      if (!connected(a, b) && fits(a, b)) link(a, b)
    })
}

// Runs stems through every corner: first out of each flower, then as side shoots. Returns the corner pairs joined.
function growStems(seeds, corners, art) {
  const reached = new Set()
  const joined = new Map(corners.map((c) => [c, new Set()]))
  // Carries on along whichever way bends least, until every way on is taken or too sharp.
  const grow = (from, first) => {
    const stem = [first]
    reached.add(first)
    for (let before = from; ; ) {
      const here = stem.at(-1)
      const ways = [...here.next].filter((c) => !reached.has(c)).map((c) => {
        const [came, goes] = [before && sub(here.p, before), sub(c.p, here.p)]
        return { c, bend: before ? Math.abs(Math.atan2(cross(came, goes), dot(came, goes))) : 0 }
      })
      const best = ways.reduce((a, b) => (b.bend < a.bend ? b : a), { bend: 1.5 })
      if (!best.c) return stem
      reached.add(best.c)
      stem.push(best.c)
      joined.get(here).add(best.c)
      joined.get(best.c).add(here)
      before = here.p
    }
  }
  const draw = (points) => points.length > 1 && art.stems.push(...curveThrough(points))

  for (const s of seeds.filter((s) => s.weight > 1)) {
    const free = s.corners.filter((c) => c && !reached.has(c))
    if (!free.length) continue
    const first = free.reduce((a, b) => (b.next.size > a.next.size ? b : a))
    draw([s.p, ...grow(s.p, first).map((c) => c.p)])
  }
  while (reached.size < corners.length) {
    let shoots = 0
    for (const root of [...reached]) {
      for (const c of root.next) {
        if (reached.has(c)) continue
        joined.get(root).add(c)
        joined.get(c).add(root)
        draw([root.p, ...grow(root.p, c).map((o) => o.p)])
        shoots++
      }
    }
    const untouched = corners.find((c) => !reached.has(c))
    if (!shoots && untouched) draw(grow(null, untouched).map((c) => c.p))
  }
  return joined
}

function growFlower({ p, cell }, walls, art) {
  const count = 6 + Math.floor(random() * 3)
  const turn = random() * 7
  const petals = Array.from({ length: count }, (_, i) => {
    const direction = toward(turn + (i * 2 * Math.PI) / count + (random() - 0.5) * 0.2)
    return { direction, room: Math.min(reach(p, direction, sides([cell])), reach(p, direction, walls)) }
  })
  const usual = petals.reduce((sum, petal) => sum + petal.room, 0) / count
  // Each petal fills the room it has, but none is so short that it looks crumpled. Long ones go at the back.
  petals
    .map(({ direction, room }) => ({ direction, length: Math.max(usual * 0.7, Math.min(room - 0.5, usual * 1.35, 16)) }))
    .sort((a, b) => b.length - a.length)
    .forEach(({ direction, length }) => {
      const tip = add(p, times(direction, length))
      const wide = times([-direction[1], direction[0]], (Math.min(usual * 1.1, length * 1.2) * Math.PI * 1.05) / count)
      art.petals.push([
        ['M', p],
        ['C', add(mix(p, tip, 0.35), times(wide, 0.9)), add(mix(p, tip, 0.95), times(wide, 1.25)), tip],
        ['C', sub(mix(p, tip, 0.95), times(wide, 1.25)), sub(mix(p, tip, 0.35), times(wide, 0.9)), p],
        ['Z'],
      ])
    })
  art.eyes.push(['M', p], ['C', p, p, p])
}

// Roots a leaf on the stem beside its cell and points it down the longest way across.
function growLeaf({ cell, corners }, joined, walls, art) {
  const edges = cell.map((p, i) => [p, cell[(i + 1) % cell.length], corners[i], corners[(i + 1) % cell.length]])
  let roots = edges.flatMap(([p, q, a, b]) => [...(a && b && joined.get(a).has(b) ? [mix(p, q, 0.5)] : []), ...(a ? [p] : [])])
  if (!roots.length) roots = edges.map(([p, q]) => mix(p, q, 0.5)).filter((p) => depth(p, walls) > MARGIN)

  const cellWalls = sides([cell])
  const room = (p, direction) => Math.min(reach(p, direction, cellWalls), reach(p, direction, walls))
  const ways = roots.flatMap((root) =>
    Array.from({ length: 24 }, (_, i) => {
      const direction = toward((i * Math.PI) / 12)
      const start = add(root, times(direction, 0.4))
      return { root, direction, length: isInside(start, cellWalls) ? room(start, direction) : 0 }
    })
  )
  const { root, direction, length: across } = ways.reduce((a, b) => (b.length > a.length ? b : a), { length: 0 })
  if (across < 3) return

  const length = across * 0.93
  const tip = add(root, times(direction, length))
  const middle = mix(root, tip, 0.5)
  const out = [-direction[1], direction[0]]
  const bend = (random() - 0.5) * length * 0.12
  const [near, far] = [out, times(out, -1)].map((d) => Math.max(0.9, Math.min(room(middle, d) - 0.4, length * 0.34)) * 1.33)
  const leaf = [
    ['M', root],
    ['C', add(mix(root, tip, 0.25), times(out, near)), add(mix(root, tip, 0.7), times(out, near + bend)), tip],
    ['C', sub(mix(root, tip, 0.7), times(out, far - bend)), sub(mix(root, tip, 0.25), times(out, far)), root],
    ['Z'],
  ]
  // Small leaves have no room for a vein, and on lopsided ones it would run into the edge.
  if (length > CELL * 0.55 && Math.min(near, far) > 2.2) {
    const vein = (along, k) => add(mix(root, tip, along), times(out, bend * k))
    leaf.push(['M', root], ['Q', vein(0.45, 0.4), vein(0.74, 0.5)])
  }
  art.leaves.push(leaf)
}

function fillLetter(polygons, art) {
  const walls = sides(polygons)
  const seeds = plantSeeds(walls, polygons)
  const joined = growStems(seeds, findCorners(seeds, walls), art)
  for (const s of seeds) {
    if (s.weight > 1) growFlower(s, walls, art)
    else growLeaf(s, joined, walls, art)
  }
}

// ---- The picture

// A letter's outline as path commands in the picture's units.
function placeOutline(outline, place) {
  return [...outline.matchAll(/([MLQZ])([^MLQZ]*)/g)].map(([, letter, data]) => {
    const v = data.trim().split(' ').map(Number)
    return [letter, ...Array.from({ length: Math.floor(v.length / 2) }, (_, i) => place(v[i * 2], v[i * 2 + 1]))]
  })
}

// The outline as polygons, with each curve cut into ten.
function toPolygons(commands) {
  const polygons = []
  for (const [letter, ...points] of commands) {
    if (letter === 'M') polygons.push([points[0]])
    if (letter === 'L') polygons.at(-1).push(points[0])
    if (letter === 'Q') {
      const [from, [via, to]] = [polygons.at(-1).at(-1), points]
      for (let t = 0.1; t < 1.05; t += 0.1) polygons.at(-1).push(mix(mix(from, via, t), mix(via, to, t), t))
    }
  }
  return polygons
}

const lines = JSON.parse(readFileSync(new URL('hero-letters.json', import.meta.url), 'utf8'))
const widths = lines.map((letters, i) => letters.reduce((sum, l) => sum + l.advance / 1000 + LINES[i].tracking, 0) * LINES[i].size * SQUEEZE)
const width = Math.max(...widths)

const paths = (shapes) => shapes.map((shape) => `<path d="${pathData(shape)}"/>`).join('')

const groups = lines.map((letters, i) => {
  const { size, tracking, baseline, fine } = LINES[i]
  const scale = (EM * size) / fine / 1000
  const art = drawing()
  const outlines = []
  let pen = 0
  for (const { advance, outline } of letters) {
    const left = pen
    pen += advance + tracking * 1000
    if (!outline) continue
    const commands = placeOutline(outline, (x, y) => [(left + x) * scale * SQUEEZE, y * scale * STRETCH])
    outlines.push(...commands)
    fillLetter(toPolygons(commands), art)
  }
  const x = ((width - widths[i]) / 2) * EM
  return `<g transform="translate(${x.toFixed(1)} ${(baseline * EM).toFixed(1)}) scale(${fine})">
<defs><path id="letters${i}" d="${pathData(outlines)}"/><path id="stems${i}" d="${pathData(art.stems)}"/></defs>
<clipPath id="inside${i}"><use href="#letters${i}"/></clipPath>
<use href="#letters${i}" fill="${COLORS.ground}"/>
<g clip-path="url(#inside${i})" fill="none" stroke="${COLORS.ground}" stroke-width="${OUTLINE}" stroke-linecap="round" stroke-linejoin="round">
<g fill="${COLORS.leaf}">${paths(art.leaves)}</g>
<use href="#stems${i}" stroke-width="${STEM + OUTLINE * 2}"/>
<use href="#stems${i}" stroke="${COLORS.stem}" stroke-width="${STEM}"/>
<g fill="${COLORS.flower}">${paths(art.petals)}</g>
<path d="${pathData(art.eyes)}" stroke-width="${EYE}"/>
<use href="#letters${i}" stroke-width="${RIM * 2}"/>
</g>
</g>`
})

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${Math.ceil(width * EM)} ${HEIGHT * EM}">
${groups.join('\n')}
</svg>
`
writeFileSync(new URL('../public/hero-letters.svg', import.meta.url), svg)
console.log(`public/hero-letters.svg, ${Math.round(svg.length / 1024)} KB, ${(width * EM).toFixed(1)} wide`)
