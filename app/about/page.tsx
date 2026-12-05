import Link from 'next/link'
import { ArrowUpRight, Plus } from 'lucide-react'
import { TeamPortrait } from '@/components/team-portrait'
import styles from './about.module.css'
import Navigation from '@/components/navigation'
import Footer from '@/components/footer'
import PageBanner from '@/components/page-banner'
import { OfficeAddresses } from '@/components/office-addresses'
import { countries } from '@/lib/country-data'

const team = [
  {
    photo: '/faraz-arif.jpeg',
    name: 'Faraz Arif',
    role: 'Co-founder & CEO',
    linkedin: 'https://www.linkedin.com/in/arif-faraz/',
  },
  {
    photo: '/a-duggal.jpeg',
    name: 'Ayush Duggal',
    role: 'Co-founder & CPTO',
    linkedin: 'https://www.linkedin.com/in/okduggal/',
  },
  {
    photo: '/zubia-shah.jpeg',
    name: 'Zubia Shah',
    role: 'Chief of Staff',
    linkedin: 'https://www.linkedin.com/in/zubia-shah-11332a228/',
  },
]

const flags: Partial<Record<(typeof countries)[number]['slug'], string>> = {
  uk: '🇬🇧', ireland: '🇮🇪', france: '🇫🇷', uae: '🇦🇪', germany: '🇩🇪',
  australia: '🇦🇺', singapore: '🇸🇬', malaysia: '🇲🇾', italy: '🇮🇹', malta: '🇲🇹',
  spain: '🇪🇸', austria: '🇦🇹', belgium: '🇧🇪', hungary: '🇭🇺', netherlands: '🇳🇱',
}

const section = 'mx-auto max-w-7xl px-6 py-12 sm:px-10 md:py-16 lg:px-8'
const heading = 'font-heading text-3xl font-bold tracking-tight sm:text-4xl'
const textLink = 'inline-flex min-h-11 items-center font-semibold text-[#00319D] underline decoration-transparent underline-offset-4 hover:decoration-current focus-visible:decoration-current'

export default function AboutPage() {
  return (
    <>
      <Navigation />
      <main className="text-[#1A1A1A] [&_a:focus-visible]:outline-2 [&_a:focus-visible]:outline-offset-4 [&_a:focus-visible]:outline-[#00319D]">
        <PageBanner title="About Us" action={{ label: 'See how it works', href: '/how-it-works' }} />
        <section aria-labelledby="our-story" className="bg-[#F7F6F3]">
          <div className={section + ' grid gap-5 lg:grid-cols-[1fr_1.55fr] lg:gap-16'}>
            <h2 id="our-story" className={heading}>Why we started HearthAway</h2>
            <div className="max-w-[65ch] space-y-4 text-base leading-relaxed text-[#56544E] sm:text-lg">
              <p>
                Choosing a home from another country means imagining an ordinary day in a place
                you may never have visited. The room matters. So does the journey to campus,
                the neighbourhood you’ll come back to and what the rent leaves you to live on.
              </p>
              <p>
                We started HearthAway to help international students see those things together.
                We call that idea Total Home. It began in London, where getting to know a city
                can change your mind about where you want to live.
              </p>
              <p>
                We want students and their families to feel comfortable asking the small questions.
                What does this price include? If my flight lands late, how will I get my keys?
                Taking those questions seriously, and being clear about what still needs checking,
                is how we hope to earn their trust.
              </p>
              <Link href="/cities/london" className={textLink + ' text-base'}>
                Explore student housing in London <ArrowUpRight aria-hidden="true" size={16} className="ml-2 shrink-0" />
              </Link>
            </div>
          </div>
        </section>
        <section className={section}>
          <h2 className={heading + ' ' + styles.arrive}>Where we help students</h2>
          <div className="mt-8 grid items-start gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {countries.map(country => (
                <details suppressHydrationWarning name="study-destinations" key={country.slug} className="group rounded-2xl border border-[#E8E6E1] bg-[#F7F6F3] hover:border-[#00319D] focus-within:border-[#00319D] motion-safe:transition-colors">
                  <summary className={styles.summary + ' cursor-pointer rounded-2xl p-5'}>
                    <span className="flex items-center justify-between gap-3">
                      <span className="inline-flex items-center gap-3 font-heading text-xl font-bold"><span aria-hidden="true">{flags[country.slug]}</span>{country.name}</span>
                      <Plus aria-hidden="true" className="shrink-0 text-[#00319D] motion-safe:transition-transform group-open:rotate-45" size={18} />
                    </span>
                    <span className="mt-3 block text-sm leading-relaxed text-[#56544E]">{country.summary.charAt(0).toUpperCase() + country.summary.slice(1)}</span>
                  </summary>
                  <div className="mx-5 space-y-2 border-t border-[#E8E6E1] pb-4 pt-4 text-[#56544E]">
                    <p>{country.studentHousingNotes}</p>
                    <Link className={textLink} href={'/' + country.slug}>Explore {country.name} <ArrowUpRight size={16} aria-hidden="true" className="ml-2 shrink-0" /></Link>
                  </div>
                </details>
            ))}
          </div>
        </section>
        <section className="bg-[#F7F6F3]">
          <div className={section}>
            <h2 id="our-team" className={heading + ' scroll-mt-24 ' + styles.arrive}>The people behind HearthAway</h2>
            <ul className="mt-8 grid gap-5 md:grid-cols-3">
              {team.map(person => (
                <li key={person.name} className="flex items-center gap-4 rounded-xl border border-[#E8E6E1] bg-white p-4">
                  <TeamPortrait name={person.name} photo={person.photo} />
                  <div className="min-w-0">
                    <h3 className="font-heading text-lg font-bold">{person.name}</h3>
                    <p className="mt-1 text-sm font-semibold text-[#56544E]">{person.role}</p>
                    <a href={person.linkedin} className={textLink + ' text-sm'} aria-label={person.name + ' on LinkedIn'}>LinkedIn <ArrowUpRight aria-hidden="true" size={16} className="ml-1" /></a>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>
        <section aria-labelledby="company-addresses" className={section + ' border-t border-[#E8E6E1]'}>
          <h2 id="company-addresses" className={heading}>Our offices</h2>
          <OfficeAddresses />
        </section>
      </main>
      <Footer />
    </>
  )
}
