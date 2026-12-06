import '@/styles/globals.css'
import { useEffect } from 'react'
import type { AppProps } from 'next/app'
import { useRouter } from 'next/router'
import { Anton, Inter, Lora } from 'next/font/google'
import { noteRouteChange } from '@/lib/navigation'

const anton = Anton({
  weight: '400',
  subsets: ['latin'],
  variable: '--font-anton',
})

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
})

const lora = Lora({
  subsets: ['latin'],
  variable: '--font-lora',
})

export default function App({ Component, pageProps }: AppProps) {
  const router = useRouter()

  useEffect(() => {
    router.events.on('routeChangeComplete', noteRouteChange)
    return () => router.events.off('routeChangeComplete', noteRouteChange)
  }, [router.events])

  return (
    <div className={`${anton.variable} ${inter.variable} ${lora.variable}`}>
      <Component {...pageProps} />
    </div>
  )
}
