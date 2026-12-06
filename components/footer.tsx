import { scrayePreviewLinks } from '@/lib/scraye-preview'
import Image from 'next/image'
import Link from 'next/link'
import { OfficeAddresses } from '@/components/office-addresses'
import { hearthAwayContact } from '@/lib/contact-details'

const brandWordmarkPath = '/brand-optimized/wordmark.png'

const priorityDestinations = [
  { label: 'United Kingdom', href: '/uk' },
  { label: 'Australia', href: '/australia' },
  { label: 'Germany', href: '/germany' },
  { label: 'Ireland', href: '/ireland' },
  { label: 'Italy', href: '/italy' },
  { label: 'Spain', href: '/spain' },
]

const destinationLinks = [
  { label: 'All Universities', href: '/universities' },
  { label: 'All Cities', href: '/cities' },
  ...priorityDestinations,
  { label: 'Dubai', href: '/cities/dubai' },
  { label: 'France', href: '/france' },
]

const accommodationLinks = [
  { label: 'All Providers', href: '/providers' },
  { label: 'All Properties', href: '/accommodation' },
  { label: 'All Rooms', href: '/accommodation/rooms' },
  { label: 'Vita Student', href: '/providers/vita-student' },
  { label: 'STACEY', href: '/providers/stacey' },
  { label: 'Leevin Stay', href: '/providers/leevin-stay' },
  { label: 'Iglu', href: '/providers/iglu' },
  { label: 'Neon Wood', href: '/providers/neon-wood' },
  { label: 'Study Inn', href: '/providers/study-inn' },
  ...scrayePreviewLinks,
  { label: 'Homes for Students', href: '/providers/homes-for-students' },
]

const resourceLinks = [
  { label: 'All Resources', href: '/all-resources' },
  {
    label: 'Pre-Arrival Checklist',
    href: '/moving-abroad/pre-arrival-checklist',
  },
  { label: 'Student Visa', href: '/moving-abroad/student-visa' },
  {
    label: 'Accommodation Guide',
    href: '/moving-abroad/choose-accommodation',
  },
  {
    label: 'Budget Planning',
    href: '/moving-abroad/real-cost-abroad',
  },
  { label: 'Avoid Housing Scams', href: '/moving-abroad/avoid-scams' },
  { label: 'Tenancy Agreements', href: '/moving-abroad/tenancy-agreement' },
  { label: 'Packing List', href: '/moving-abroad/packing-list' },
  { label: 'Airport to Home', href: '/moving-abroad/airport-to-home' },
  { label: 'Your First Week', href: '/moving-abroad/first-week' },
]

const legalLinks = [
  { label: 'Privacy', href: '/privacy' },
  { label: 'Terms', href: '/terms' },
  { label: 'Cookies', href: '/cookies' },
]

type FooterLink = { label: string; href?: string }

const companyLinks: FooterLink[] = [
  { label: 'My Account', href: '/account' },
  { label: 'About Us', href: '/about' },
  { label: 'For Partners', href: '/partners' },
  { label: 'Careers', href: '/careers' },
  { label: 'Get Matched', href: '/get-matched' },
  { label: 'How It Works', href: '/how-it-works' },
  { label: 'Review on Trustpilot', href: 'https://www.trustpilot.com/review/hearthaway.com' },
  { label: 'Review on Google', href: 'https://g.page/r/CQbYIORr_7-pEBM/review' },
]

const linkClass =
  'inline-flex min-h-8 items-center text-sm font-medium text-[#171717] underline-offset-4 hover:text-[#01329C] hover:underline focus-visible:underline'

function FooterLinkGroup({
  title,
  links,
}: {
  title: string
  links: FooterLink[]
}) {
  return (
    <div className="min-w-0">
      <h3 className="mb-4 text-xs font-bold uppercase tracking-widest text-[#01329C]">
        {title}
      </h3>

      <ul className="flex flex-col gap-1">
        {links.map((link) => (
          <li key={link.label}>
            {link.href ? (
              <Link href={link.href} className={linkClass}>
                {link.label}
              </Link>
            ) : (
              <span className={linkClass}>{link.label}</span>
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}

export default function Footer() {
  return (
    <footer className="font-sans [&_a:focus-visible]:outline-2 [&_a:focus-visible]:outline-offset-4 [&_a:focus-visible]:outline-current">
      {/* CTA section */}
      <section className="bg-[#01329C] text-white">
        <div className="mx-auto max-w-7xl px-6 py-8 sm:px-10 lg:px-8 lg:py-9">
          <div className="flex flex-col items-start justify-between gap-7 lg:flex-row lg:items-center">
            <div>
              <h2 className="mb-3 font-heading text-3xl font-bold leading-tight sm:text-4xl">
                Looking for a room near campus?
              </h2>

              <p className="max-w-xl text-base font-medium leading-relaxed text-white/80 sm:text-lg">
                Share your budget and move-in date. We’ll help you build a shortlist.
              </p>
            </div>

            <Link
              href="/get-matched"
              className="hover:underline motion-safe:active:scale-[.98] motion-safe:transition-transform focus-visible:outline-white! inline-flex min-h-12 w-full flex-shrink-0 items-center justify-center rounded-xl bg-[#FEBB01] px-8 py-4 text-center text-base font-bold text-[#333333] sm:w-auto"
            >
              Get Matched
            </Link>
          </div>
        </div>
      </section>

      {/* Footer navigation */}
      <section className="bg-white text-[#171717]">
        <div className="mx-auto max-w-7xl px-6 py-8 sm:px-10 sm:py-10 lg:px-8 lg:py-12">
          <nav aria-label="Footer" className="grid grid-cols-2 gap-x-5 gap-y-8 md:grid-cols-4 lg:gap-8">
            <FooterLinkGroup title="Cities & universities" links={destinationLinks} />
            <FooterLinkGroup title="Rooms & properties" links={accommodationLinks} />
            <FooterLinkGroup title="Student help" links={resourceLinks} />
            <FooterLinkGroup title="HearthAway" links={companyLinks} />
          </nav>
        </div>
        <section aria-labelledby="footer-contact" className="border-y border-[#E8E6E1] bg-[#F7F6F3]">
          <div className="mx-auto grid max-w-7xl gap-6 px-6 py-8 sm:px-10 lg:grid-cols-[1fr_2fr] lg:px-8">
            <div>
              <h2 id="footer-contact" className="mb-2 font-heading text-xl font-bold">Contact</h2>
              <div className="flex flex-col items-start">
                <a className="inline-flex min-h-8 items-center text-sm text-[#56544E] underline-offset-4 hover:underline" href={`mailto:${hearthAwayContact.email}`}>{hearthAwayContact.email}</a>
                <a className="inline-flex min-h-8 items-center text-sm text-[#56544E] underline-offset-4 hover:underline" href={hearthAwayContact.phone.href}>{hearthAwayContact.phone.label}</a>
              </div>
              <div className="mt-1 flex items-center">
                <a href="https://www.linkedin.com/company/hearthaway" target="_blank" rel="noopener noreferrer" aria-label="LinkedIn" className="inline-flex size-11 items-center justify-center rounded-lg text-[#00319D] hover:bg-white focus-visible:outline-2 focus-visible:outline-[#00319D]">
                  <svg aria-hidden="true"
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="h-5 w-5"
                  >
                    <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
                    <rect x="2" y="9" width="4" height="12" />
                    <circle cx="4" cy="4" r="2" />
                  </svg>
                </a>
                <a href="https://www.instagram.com/hearthaway_official" target="_blank" rel="noopener noreferrer" aria-label="Instagram" className="inline-flex size-11 items-center justify-center rounded-lg text-[#00319D] hover:bg-white focus-visible:outline-2 focus-visible:outline-[#00319D]">
                  <svg aria-hidden="true"
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="h-5 w-5"
                  >
                    <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
                    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                    <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
                  </svg>
                </a>
              </div>
            </div>
            <OfficeAddresses compact />
          </div>
        </section>

        {/* Bottom row */}
        <div className="mx-auto max-w-7xl px-6 sm:px-10 lg:px-8">
          <div className="grid items-center gap-3 pb-16 pt-5 sm:grid-cols-[1fr_auto_1fr] lg:pb-5">
            <Link href="/" aria-label="HearthAway home" className="inline-flex w-fit items-center">
              <Image src={brandWordmarkPath} alt="HearthAway" width={336} height={100} className="h-auto w-36 sm:w-40" />
            </Link>
            <div className="flex flex-wrap items-center justify-start gap-x-4 text-xs text-[#56544E] sm:justify-center">
              <p>© 2026 JIRAIYA EDUCATION LLP</p>
              <ul className="flex items-center gap-x-4">
                {legalLinks.map(link => (
                  <li key={link.href}>
                    <Link href={link.href} className="inline-flex min-h-11 items-center underline-offset-4 hover:underline focus-visible:underline">{link.label}</Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>
    </footer>
  )
}
