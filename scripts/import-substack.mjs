// Copies Substack posts into content/writing/<slug>.html so they're served at /<slug>.
// Usage: node scripts/import-substack.mjs <slug> [<slug> ...]
// Rerunning a slug overwrites its file with the latest version from Substack.
import { mkdirSync, readdirSync, writeFileSync } from 'node:fs'

const PUBLICATION = 'https://semuta.substack.com'
// Dates are the day a post went out in the author's time zone, not in UTC.
const TIME_ZONE = 'America/Los_Angeles'
const OUT_DIR = new URL('../content/writing/', import.meta.url)
mkdirSync(OUT_DIR, { recursive: true })

const slugs = process.argv.slice(2)
if (!slugs.length) {
  console.error('Usage: node scripts/import-substack.mjs <slug> [<slug> ...]')
  process.exit(1)
}

// Posts already imported, plus this batch: links between them stay on this site.
const imported = new Set([
  ...readdirSync(OUT_DIR).filter((f) => f.endsWith('.html')).map((f) => f.replace(/\.html$/, '')),
  ...slugs,
])

const decode = (s) =>
  s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')

const attr = (tag, name) => tag.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1]

// Replaces each element whose opening tag matches `opening`, including everything nested inside it.
function replaceElements(html, opening, replace) {
  const re = new RegExp(opening.source, 'g')
  let out = ''
  let i = 0
  let m
  while ((m = re.exec(html))) {
    const tag = m[0].match(/^<([a-z0-9]+)/)[1]
    const tags = new RegExp(`<${tag}[\\s>]|</${tag}>`, 'g')
    tags.lastIndex = m.index
    let depth = 0
    let t
    while ((t = tags.exec(html))) {
      depth += t[0].startsWith('</') ? -1 : 1
      if (depth === 0) break
    }
    if (!t) throw new Error(`Unclosed <${tag}> at ${m.index}`)
    const end = t.index + t[0].length
    out += html.slice(i, m.index) + replace(html.slice(m.index, end))
    i = re.lastIndex = end
  }
  return out + html.slice(i)
}

const image = (src, alt = '', width, height) =>
  `<img src="${src}" alt="${alt}"${width ? ` width="${width}"` : ''}${height ? ` height="${height}"` : ''} loading="lazy">`

function clean(html) {
  // Images: drop Substack's zoom/share chrome, keep the picture and caption.
  html = replaceElements(html, /<figure>/, (figure) => {
    const img = figure.match(/<img [^>]*>/)?.[0] ?? ''
    const caption = figure.match(/<figcaption[^>]*>([\s\S]*?)<\/figcaption>/)?.[1]
    return `<figure>${image(attr(img, 'src'), attr(img, 'alt'), attr(img, 'width'), attr(img, 'height'))}${
      caption ? `<figcaption>${caption}</figcaption>` : ''
    }</figure>`
  })
  html = replaceElements(html, /<div class="captioned-image-container">/, (div) =>
    div.replace(/^<div[^>]*>/, '').replace(/<\/div>$/, '')
  )
  html = replaceElements(html, /<div class="image-gallery-embed"[^>]*>/, (div) => {
    const { gallery } = JSON.parse(decode(attr(div, 'data-attrs')))
    const caption = gallery.caption ? `<figcaption>${gallery.caption}</figcaption>` : ''
    return `<figure class="gallery">${gallery.images.map((img) => image(img.src, gallery.alt)).join('')}${caption}</figure>`
  })
  // Video uploaded to Substack; its /src link redirects to a fresh playable file each time.
  html = replaceElements(html, /<div class="native-video-embed"[^>]*>/, (div) => {
    const { mediaUploadId } = JSON.parse(decode(attr(div, 'data-attrs')))
    return `<figure><video src="${PUBLICATION}/api/v1/video/upload/${mediaUploadId}/src" controls playsinline preload="metadata"></video></figure>`
  })
  // Numbered lists whose items also start with a typed "1.", "2.", ...: keep one set of numbers.
  html = html.replace(/<ol>[\s\S]*?<\/ol>/g, (ol) => {
    const typed = [...ol.matchAll(/<li><p>(\d+)[.)]\s*/g)].map((m) => Number(m[1]))
    const items = (ol.match(/<li>/g) || []).length
    return typed.length === items && typed.every((n, i) => n === i + 1)
      ? ol.replace(/<li><p>\d+[.)]\s*/g, '<li><p>')
      : ol
  })
  // Subscribe and share prompts.
  html = replaceElements(html, /<div class="subscription-widget-wrap[^"]*"[^>]*>/, () => '')
  html = replaceElements(html, /<p class="button-wrapper"[^>]*>/, () => '')

  return html
    .replace(/\s(data-attrs|data-component-name|contenteditable)="[^"]*"/g, '')
    .replace(/\starget="_self"/g, '')
    .replace(/<p><\/p>/g, '')
    .replace(/https:\/\/(?:semuta\.substack\.com|open\.substack\.com\/pub\/semuta)\/p\/([a-z0-9-]+)[^"]*"/g, (link, slug) =>
      imported.has(slug) ? `/${slug}"` : link
    )
}

for (const slug of slugs) {
  const res = await fetch(`${PUBLICATION}/api/v1/posts/${slug}`)
  if (!res.ok) throw new Error(`${slug}: Substack returned ${res.status}`)
  const post = await res.json()
  if (post.audience !== 'everyone') throw new Error(`${slug}: post is for paid subscribers only`)

  const frontmatter = [
    `title: ${JSON.stringify(post.title)}`,
    `subtitle: ${JSON.stringify(post.subtitle || '')}`,
    // en-CA writes dates as YYYY-MM-DD.
    `date: ${JSON.stringify(new Date(post.post_date).toLocaleDateString('en-CA', { timeZone: TIME_ZONE }))}`,
    `source: ${JSON.stringify(post.canonical_url)}`,
  ].join('\n')
  writeFileSync(new URL(`${slug}.html`, OUT_DIR), `---\n${frontmatter}\n---\n${clean(post.body_html)}\n`)
  console.log(`Imported ${slug}`)
}
