import Navigation from '@/components/navigation'
import PageBanner from '@/components/page-banner'
import Footer from '@/components/footer'
import MatchedCTA from '@/components/matched-cta'
import CityDirectory from '@/components/cities/city-directory'
import { countries } from '@/lib/country-data'
import { cities } from '@/lib/place-data'

export default function CitiesPage() {
  return (
    <>
      <Navigation />
      <main>
        <PageBanner title="Get to know your next city" action={{ label: 'Find your university', href: '/universities' }} />
        <section className="bg-white px-6 py-14">
          <div className="mx-auto max-w-7xl">
            <CityDirectory cities={cities} countries={countries.map(({ name, slug }) => ({ name, slug }))} />
            <MatchedCTA variant="compact" title="Not sure which city is right for you?" description="Tell us your university and we'll take care of the rest." buttonText="Get Matched" buttonHref="/get-matched" />
          </div>
        </section>
      </main>
      <Footer />
    </>
  )
}
