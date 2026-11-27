import type { LinkTile, ProjectTile, SpotifyTile, TileItem } from '@/lib/types'

const spotifyPlaylists: SpotifyTile[] = [
  {
    id: 'p1',
    kind: 'spotify',
    url: 'https://open.spotify.com/playlist/18rvgMchDrBkukT9HiGWbk',
    embedSrc:
      'https://open.spotify.com/embed/playlist/18rvgMchDrBkukT9HiGWbk?utm_source=generator',
    title: 'Playlist 1',
  },
  {
    id: 'p2',
    kind: 'spotify',
    url: 'https://open.spotify.com/playlist/3hkpDQVsAygpiocOKbdsda',
    embedSrc:
      'https://open.spotify.com/embed/playlist/3hkpDQVsAygpiocOKbdsda?utm_source=generator',
    title: 'Playlist 2',
  },
  {
    id: 'p3',
    kind: 'spotify',
    url: 'https://open.spotify.com/playlist/0j0F3sgTHFclXCnNn0cUnL',
    embedSrc:
      'https://open.spotify.com/embed/playlist/0j0F3sgTHFclXCnNn0cUnL?utm_source=generator',
    title: 'Playlist 3',
  },
  {
    id: 'p4',
    kind: 'spotify',
    url: 'https://open.spotify.com/playlist/37i9dQZEVXd3cXhqMoxPez',
    embedSrc:
      'https://open.spotify.com/embed/playlist/37i9dQZEVXd3cXhqMoxPez?utm_source=generator',
    title: 'Playlist 4',
  },
]

const projectTiles: ProjectTile[] = [
  {
    id: 'prompt-and-circumstance',
    kind: 'project',
    url: 'https://justin-graham.github.io/prompt-and-circumstance/',
    title: 'The Invisible Workforce',
    kicker: 'Prompt and Circumstance',
    description:
      'A research artifact on AI labor market measurement and the workers missing from chat-first data.',
    imageSrc: '/prompt-circumstance-hero-poster.jpg',
    imageAlt: 'Illustrated robots working across physical tasks',
    cta: 'Open project',
  },
]

const linkTiles: LinkTile[] = [
  {
    id: 'gleech',
    kind: 'link',
    url: 'https://www.gleech.org/',
    title: 'Gleech',
    source: 'gleech.org',
    previewSrc: '/link-art/gleech.svg',
  },
  {
    id: 'airfoil',
    kind: 'link',
    url: 'https://ciechanow.ski/airfoil/',
    title: 'Airfoil',
    source: 'Bartosz Ciechanowski',
    previewSrc: '/link-art/airfoil.svg',
  },
  {
    id: 'illustrated-transformer',
    kind: 'link',
    url: 'https://jalammar.github.io/illustrated-transformer/',
    title: 'The Illustrated Transformer',
    source: 'Jay Alammar',
    previewSrc: '/link-art/illustrated-transformer.svg',
  },
  {
    id: 'scaling-book',
    kind: 'link',
    url: 'https://jax-ml.github.io/scaling-book/conclusion/',
    title: 'The Scaling Book',
    source: 'JAX ML',
    previewSrc: '/link-art/scaling-book.svg',
  },
  {
    id: 'robotic-hand-wristband',
    kind: 'link',
    url: 'https://news.mit.edu/2026/wristband-enables-wearers-control-robotic-hand-with-own-movements-0325',
    title: 'Wristband Control for Robotic Hands',
    source: 'MIT News',
    previewSrc: '/link-art/robotic-hand-wristband.svg',
  },
  {
    id: 'decision-making',
    kind: 'link',
    url: 'https://www.newyorker.com/magazine/2019/01/21/the-art-of-decision-making',
    title: 'The Art of Decision-Making',
    source: 'The New Yorker',
    previewSrc: '/link-art/decision-making.svg',
  },
  {
    id: 'sky-blue',
    kind: 'link',
    url: 'https://explainers.blog/posts/why-is-the-sky-blue/',
    title: 'Why Is the Sky Blue?',
    source: 'Explainers',
    previewSrc: '/link-art/sky-blue.svg',
  },
  {
    id: 'nine-things',
    kind: 'link',
    url: 'http://edwardpackard.com/wp-content/uploads/2025/09/Nine-Things-I-Learned-in-Ninety-Years.pdf',
    title: 'Nine Things I Learned in Ninety Years',
    source: 'Edward Packard',
    previewSrc: '/link-art/nine-things.svg',
  },
  {
    id: 'fast',
    kind: 'link',
    url: 'https://patrickcollison.com/fast',
    title: 'Fast',
    source: 'Patrick Collison',
    previewSrc: '/link-art/fast.svg',
  },
  {
    id: 'champion-rival',
    kind: 'link',
    url: 'https://tombrady.com/posts/every-champion-needs-a-rival',
    title: 'Every Champion Needs a Rival',
    source: 'Tom Brady',
    previewSrc: '/link-art/champion-rival.svg',
  },
  {
    id: 'gervais-principle',
    kind: 'link',
    url: 'https://www.ribbonfarm.com/2009/10/07/the-gervais-principle-or-the-office-according-to-the-office/',
    title: 'The Gervais Principle',
    source: 'Ribbonfarm',
    previewSrc: '/link-art/gervais-principle.svg',
  },
  {
    id: 'sauna',
    kind: 'link',
    url: 'https://localmile.org/trumpkins-notes-on-building-a-sauna/',
    title: 'Notes on Building a Sauna',
    source: 'Local Mile',
    previewSrc: '/link-art/sauna.svg',
  },
  {
    id: 'which-year',
    kind: 'link',
    url: 'https://whichyr.com/',
    title: 'Which Year',
    source: 'Photo Year Guessing Game',
    previewSrc: '/link-art/which-year.svg',
  },
  {
    id: 'cheese-tapping',
    kind: 'link',
    url: 'https://www.cheeseprofessor.com/blog/cheese-wheel-tapping',
    title: 'Why Tap a Wheel of Cheese?',
    source: 'The Cheese Professor',
    previewSrc: '/link-art/cheese-tapping.svg',
  },
  {
    id: 'cities-and-ambition',
    kind: 'link',
    url: 'https://www.paulgraham.com/cities.html',
    title: 'Cities and Ambition',
    source: 'Paul Graham',
    previewSrc: '/link-art/cities-and-ambition.svg',
  },
  {
    id: 'circle-animals',
    kind: 'link',
    url: 'https://www.dorithegiant.com/2016/05/13-animals-made-from-13-circles.html',
    title: '13 Animals Made From 13 Circles',
    source: 'Dori the Giant',
    previewSrc: '/link-art/circle-animals.svg',
  },
  {
    id: 'beautiful-physics-paragraph',
    kind: 'link',
    url: 'https://www.reddit.com/r/explainlikeimfive/comments/ga39ic/eli5_can_someone_help_translate_whats_been_called/',
    title: 'The Most Beautiful Paragraph in Physics',
    source: 'Reddit ELI5',
    previewSrc: '/link-art/beautiful-physics-paragraph.svg',
  },
  {
    id: 'oxman',
    kind: 'link',
    url: 'https://oxman.com/',
    title: 'OXMAN',
    source: 'oxman.com',
    previewSrc: '/link-art/oxman.svg',
  },
  {
    id: 'brain-food',
    kind: 'link',
    url: 'https://www.forkingpaths.co/p/brain-food-590/comments',
    title: 'Comments - Brain Food',
    source: 'Brian Klaas',
    previewSrc: '/link-art/brain-food.svg',
  },
  {
    id: 'predictions-scorecard',
    kind: 'link',
    url: 'https://rodneybrooks.com/predictions-scorecard-2025-january-01/',
    title: 'Predictions Scorecard, 2025 January 01',
    source: 'Rodney Brooks',
    previewSrc: '/link-art/predictions-scorecard.svg',
  },
  {
    id: 'google-platforms-rant',
    kind: 'link',
    url: 'https://gist.github.com/chitchcock/1281611',
    title: "Stevey's Google Platforms Rant",
    source: 'Steve Yegge',
    previewSrc: '/link-art/google-platforms-rant.svg',
  },
  {
    id: 'cannot-spit-it-out',
    kind: 'link',
    url: 'https://tvtropes.org/pmwiki/pmwiki.php/Main/CannotSpitItOut',
    title: 'Cannot Spit It Out',
    source: 'TV Tropes',
    previewSrc: '/link-art/cannot-spit-it-out.svg',
  },
  {
    id: 'taste-for-makers',
    kind: 'link',
    url: 'https://paulgraham.com/taste.html',
    title: 'Taste for Makers',
    source: 'Paul Graham',
    previewSrc: '/link-art/taste-for-makers.svg',
  },
]

const tileOrder = [
  'p1',
  'airfoil',
  'illustrated-transformer',
  'prompt-and-circumstance',
  'gleech',
  'scaling-book',
  'p2',
  'robotic-hand-wristband',
  'decision-making',
  'sky-blue',
  'nine-things',
  'fast',
  'p3',
  'champion-rival',
  'gervais-principle',
  'sauna',
  'which-year',
  'cheese-tapping',
  'cities-and-ambition',
  'p4',
  'circle-animals',
  'beautiful-physics-paragraph',
  'oxman',
  'brain-food',
  'predictions-scorecard',
  'google-platforms-rant',
  'cannot-spit-it-out',
  'taste-for-makers',
] as const

const byId = new Map<string, TileItem>(
  [...spotifyPlaylists, ...projectTiles, ...linkTiles].map((tile) => [tile.id, tile])
)

const tiles: TileItem[] = tileOrder.map((id) => {
  const tile = byId.get(id)
  if (!tile) {
    throw new Error(`Missing tile configuration for id: ${id}`)
  }
  return tile
})

export default tiles
