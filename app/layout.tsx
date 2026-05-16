import type { Metadata } from 'next'
import { Geist } from 'next/font/google'
import './globals.css'

const geist = Geist({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'Spanish Pronunciation Practice',
  description: 'Practice your Spanish pronunciation with AI-powered feedback',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={geist.className}>
      <body>{children}</body>
    </html>
  )
}
