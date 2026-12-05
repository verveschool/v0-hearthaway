import type { Metadata } from 'next'
import Navigation from '@/components/navigation'
import Footer from '@/components/footer'
import HeroSection from '@/components/home/hero-section'
import TotalHomeDiscovery from '@/components/home/total-home-discovery'
import AccommodationPartnersSection from '@/components/home/accommodation-partners-section'
import TrustStatsSection from '@/components/home/trust-stats-section'
import HowItWorks from '@/components/home/how-it-works'
import MovingAbroadPreview from '@/components/home/moving-abroad-preview'
import { HomeMotion } from '@/components/home/home-motion'

export const metadata: Metadata = {
  alternates: { canonical: '/' },
}

export default function HomePage() {
  return (
    <>
      <Navigation />

      <main>
        <HomeMotion />
        <HeroSection />
        <TrustStatsSection />
        <TotalHomeDiscovery />
        <AccommodationPartnersSection />
        <HowItWorks />
        <MovingAbroadPreview />
      </main>

      <Footer />
    </>
  )
}
