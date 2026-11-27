import fs from 'fs'
import path from 'path'
import matter from 'gray-matter'
import { remark } from 'remark'
import html from 'remark-html'
import type { ReadingPage } from './types'

const readingDir = path.join(process.cwd(), 'content', 'reading')
// Posts copied from Substack by scripts/import-substack.mjs, stored as HTML.
const writingDir = path.join(process.cwd(), 'content', 'writing')

const slugsIn = (dir: string, ext: string) =>
  fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(ext))
    .map((f) => f.slice(0, -ext.length))

export function getPageSlugs(): string[] {
  return [...slugsIn(readingDir, '.md'), ...slugsIn(writingDir, '.html')]
}

export async function getPage(slug: string): Promise<ReadingPage> {
  const writingPath = path.join(writingDir, `${slug}.html`)
  if (fs.existsSync(writingPath)) {
    const { data, content } = matter(fs.readFileSync(writingPath, 'utf8'))
    return { title: data.title, subtitle: data.subtitle, date: data.date, source: data.source, html: content }
  }

  const { data, content } = matter(fs.readFileSync(path.join(readingDir, `${slug}.md`), 'utf8'))
  const result = await remark().use(html).process(content)
  return {
    title: data.title || slug,
    subtitle: data.subtitle,
    html: result.toString(),
  }
}
