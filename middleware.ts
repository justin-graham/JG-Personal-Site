import { NextResponse, type NextRequest } from 'next/server'

// Sends /prompt-and-circumstance to /prompt-and-circumstance/ so the proxied GitHub Pages
// writing (see next.config.mjs) resolves its relative assets.
export function middleware(request: NextRequest) {
  const url = new URL(request.url)
  if (url.pathname.endsWith('/')) return
  url.pathname += '/'
  return NextResponse.redirect(url.toString(), 308)
}

// Must be literal for Next.js to read it; keep in sync with githubPages in next.config.mjs.
export const config = {
  matcher: ['/robotics_data_layer', '/prompt-and-circumstance', '/numbers-every-roboticist-should-know'],
}
