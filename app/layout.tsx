import { Analytics } from '@vercel/analytics/next'
import { SpeedInsights } from '@vercel/speed-insights/next'
import type { Metadata, Viewport } from 'next'
import { Manrope } from 'next/font/google'
import { HousingChat } from '@/components/housing-chat'
import NavigationFeedback from '@/components/navigation-feedback'
import { Suspense } from 'react'
import { siteOrigin } from '@/lib/site-origin'
import './globals.css'

const manrope = Manrope({
  variable: '--font-manrope',
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700', '800'],
})

const brandIconPath = '/brand-optimized/icon-dark.png'
const brandBannerPath = '/All_Students.png'

export const metadata: Metadata = {
  // Without this, Next.js resolves relative OG/Twitter image URLs (like brandBannerPath
  // below) against the current deployment's preview URL rather than the production
  // domain. That mismatch is what lets social platforms cache a broken or stale
  // preview image against the wrong host across deployments.
  metadataBase: new URL(siteOrigin),
  title: 'HearthAway | Student Properties and Rooms',
  description:
    'Explore student properties by city, compare property details, browse student room types, and manage your housing plans with a private HearthAway account.',
  keywords:
    'student properties, student rooms, international students, UK student housing, university properties, student housing abroad',
  icons: {
    icon: [
      { url: brandIconPath, type: 'image/png', sizes: '96x96' },
    ],
    apple: brandIconPath,
  },
  openGraph: {
  title: 'HearthAway | Student Properties and Rooms',
  description:
    'Explore student properties by city, compare property details, browse student room types, and manage your housing plans with a private HearthAway account.',
  type: 'website',
  locale: 'en_GB',
  images: [
    {
      url: brandBannerPath,
      width: 1869,
      height: 484,
      alt: 'HearthAway',
    },
  ],
},
twitter: {
  card: 'summary_large_image',
  title: 'HearthAway | Student Properties and Rooms',
  description:
    'Explore student properties by city, compare property details, browse student room types, and manage your housing plans with a private HearthAway account.',
  images: [brandBannerPath],
},
}

export const viewport: Viewport = {
  themeColor: '#01329C',
  width: 'device-width',
  initialScale: 1,
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="en"
      className={`${manrope.variable} bg-background`}
    >
      <body className="font-sans antialiased">
        <Suspense fallback={null}>
          <NavigationFeedback />
        </Suspense>
        {children}
        <HousingChat />
        {process.env.NODE_ENV === 'production' && <Analytics />}
        <SpeedInsights />
      </body>
    </html>
  )
}

