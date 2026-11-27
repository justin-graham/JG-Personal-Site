// A classic white iPod showing a playlist on its Now Playing screen. Drawn at 61.8 x 103.5 mm.
interface IpodProps {
  id: string
  title: string
  author: string
  cover: string
  className?: string
}

export const IPOD_SIZE = { width: 240, height: 402 }

export default function Ipod({ id, title, author, cover, className }: IpodProps) {
  // Ids inside an inline SVG are global to the page, so prefix them per iPod.
  const ref = (name: string) => `${id}-${name}`
  const url = (name: string) => `url(#${ref(name)})`
  const [line1, line2] = wrap(title, 16, 2)

  return (
    <svg
      viewBox={`0 0 ${IPOD_SIZE.width} ${IPOD_SIZE.height}`}
      className={className}
      aria-hidden="true"
      fontFamily="-apple-system, Helvetica, Arial, sans-serif"
    >
      <defs>
        <linearGradient id={ref('body')} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="1" stopColor="#ebebe8" />
        </linearGradient>
        <linearGradient id={ref('bar')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f6f8fa" />
          <stop offset="1" stopColor="#c9d2da" />
        </linearGradient>
        <linearGradient id={ref('wheel')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f7f7f5" />
          <stop offset="1" stopColor="#e9e9e6" />
        </linearGradient>
        <linearGradient id={ref('button')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="1" stopColor="#f0f0ed" />
        </linearGradient>
        <linearGradient id={ref('fade')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.55" />
          <stop offset="1" stopColor="#fff" stopOpacity="1" />
        </linearGradient>
        <clipPath id={ref('screen')}>
          <rect x="24" y="30" width="192" height="146" rx="2" />
        </clipPath>
      </defs>

      {/* Body */}
      <rect x="1" y="1" width="238" height="400" rx="26" fill={url('body')} stroke="#d3d3cf" strokeWidth="1.5" />

      {/* Screen */}
      <rect x="20" y="26" width="200" height="154" rx="5" fill="#2b2b2d" />
      <g clipPath={url('screen')}>
        <rect x="24" y="30" width="192" height="146" fill="#fff" />
        <rect x="24" y="30" width="192" height="17" fill={url('bar')} />
        <path d="M31 35 l6 3.5 -6 3.5z" fill="#2f6fd6" />
        <text x="120" y="42" fontSize="9" fontWeight="600" textAnchor="middle" fill="#1d1d1f">
          Now Playing
        </text>
        <rect x="193" y="35" width="15" height="7" rx="1.5" fill="none" stroke="#555" strokeWidth="1" />
        <rect x="194.5" y="36.5" width="10" height="4" fill="#4cb24a" />
        <rect x="208.5" y="37" width="1.5" height="3" fill="#555" />

        {/* Cover with its reflection */}
        <image href={cover} x="32" y="55" width="80" height="80" preserveAspectRatio="xMidYMid slice" />
        <rect x="32" y="55" width="80" height="80" fill="none" stroke="#d8d8d8" strokeWidth="0.75" />
        <image
          href={cover}
          x="32"
          y="55"
          width="80"
          height="80"
          preserveAspectRatio="xMidYMid slice"
          transform="matrix(1 0 0 -1 0 270)"
        />
        <rect x="32" y="135" width="80" height="80" fill={url('fade')} />

        <text x="120" y="72" fontSize="9.5" fontWeight="700" fill="#1d1d1f">
          {line1}
        </text>
        {line2 && (
          <text x="120" y="84" fontSize="9.5" fontWeight="700" fill="#1d1d1f">
            {line2}
          </text>
        )}
        <text x="120" y={line2 ? 100 : 88} fontSize="8.5" fill="#555">
          {author}
        </text>
        <text x="120" y={line2 ? 112 : 100} fontSize="8.5" fill="#555">
          Playlist
        </text>

        {/* Progress bar */}
        <rect x="32" y="158" width="176" height="5" rx="2.5" fill="#e3e6ea" stroke="#b9c1c9" strokeWidth="0.5" />
        <rect x="32" y="158" width="52" height="5" rx="2.5" fill="#5c8fdc" />
      </g>

      {/* Click wheel */}
      <circle cx="120" cy="286" r="80" fill={url('wheel')} stroke="#dcdcd8" strokeWidth="1" />
      <circle cx="120" cy="286" r="29" fill={url('button')} stroke="#d9d9d5" strokeWidth="1" />
      <text x="120" y="228" fontSize="11" fontWeight="700" letterSpacing="0.6" textAnchor="middle" fill="#bdbdbb">
        MENU
      </text>
      <g fill="#bdbdbb">
        {/* Next */}
        <path d="M176 280 l7 6 -7 6z M183 280 l7 6 -7 6z" />
        <rect x="190" y="280" width="2" height="12" />
        {/* Previous */}
        <path d="M64 280 l-7 6 7 6z M57 280 l-7 6 7 6z" />
        <rect x="48" y="280" width="2" height="12" />
        {/* Play / pause */}
        <path d="M108 338 l8 5 -8 5z" />
        <rect x="120" y="338" width="2.5" height="10" />
        <rect x="125" y="338" width="2.5" height="10" />
      </g>
    </svg>
  )
}

// Splits text into at most `lines` lines of about `width` characters, ending with … if it doesn't fit.
function wrap(text: string, width: number, lines: number) {
  const out: string[] = []
  const words = text.split(' ')
  const cut = (line: string) => `${line.slice(0, width - 1).trimEnd()}…`
  while (words.length && out.length < lines) {
    let line = words.shift()!
    while (words.length && `${line} ${words[0]}`.length <= width) line += ` ${words.shift()}`
    // A word too long for a line ends the title there.
    if (line.length > width) return [...out, cut(line)]
    out.push(line)
  }
  if (words.length) out[out.length - 1] = cut(out[out.length - 1])
  return out
}
