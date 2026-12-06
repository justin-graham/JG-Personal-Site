// Whether this tab has moved between pages of the site without a full page load, which means going back in
// history stays on the site (and Next.js puts the visitor back where they were). Set from pages/_app.tsx.
let movedWithinSite = false

export const noteRouteChange = () => {
  movedWithinSite = true
}

export const canGoBackWithinSite = () => movedWithinSite
