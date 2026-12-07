
'use client'

import { accommodationPartners } from '@/app/accommodation/partner-directory'
import { scrayePreviewEnabled } from '@/lib/scraye-preview'
import { countries } from '@/lib/country-data'
import Image from 'next/image'
import Link from 'next/link'
import { useState, useEffect, useCallback, useRef } from 'react'
import { Menu, X, ChevronDown, UserRound } from 'lucide-react'

const brandIconPath = '/brand-optimized/icon-light.png'
const brandWordmarkPath = '/brand-optimized/wordmark.png'

type NavSubLink = {
  label: string
  href?: string
  dividerAfter?: boolean
}

type NavLink = {
  label: string
  href: string
  dropdown?: NavSubLink[]
}

const destinationGroups = [
  { title: 'Cities', links: [
    { name: 'London', href: '/cities/london' }, { name: 'Dubai', href: '/cities/dubai' },
    { name: 'Dublin', href: '/cities/dublin' }, { name: 'All cities', href: '/cities' },
  ] },
  { title: 'Universities', links: [
    { name: 'Middlesex University Dubai', href: '/universities/middlesex-dubai' },
    { name: 'All universities', href: '/universities' },
  ] },
  { title: 'Countries', links: [...countries].sort((a,b) => a.name.localeCompare(b.name, 'en')).map(c => ({ name: c.name, href: '/' + c.slug })) },
]

function DestinationMenu({ mobile, close }: { mobile?: boolean; close: () => void }) {
  return <div className="grid gap-3 lg:grid-cols-2">
    {destinationGroups.map(({ title, links }) => {
      const items = <ul className={title === 'Countries' ? 'lg:columns-2' : ''}>{links.map(({ name, href }) =>
        <li key={href} className="break-inside-avoid"><Link href={href} onClick={close} className="flex min-h-11 items-center rounded px-2 text-sm hover:bg-[#F7F6F3] focus-visible:ring-2">{name}</Link></li>
      )}</ul>
      return mobile ? <details key={title}><summary className="cursor-pointer px-2 py-3 font-bold">{title}</summary>{items}</details> :
        <section key={title} className={title === 'Countries' ? 'col-start-2 row-start-1 row-span-2' : 'col-start-1'}>
          <h3 className="px-2 text-sm font-bold">{title}</h3>{items}
        </section>
    })}
  </div>
}

const navLinks: NavLink[] = [
{
  label: 'Destinations',
  href: '/cities',
  dropdown: [],
},
  {
    label: 'Accommodation',
    href: '/accommodation',
    dropdown: [
      { label: 'All Providers', href: '/providers' },
      { label: 'All Properties', href: '/accommodation' },
      { label: 'All Rooms', href: '/accommodation/rooms', dividerAfter: true },
    ],
  },
  {
    label: 'Resources',
    href: '/all-resources',
    dropdown: [
      { label: 'All Resources', href: '/all-resources', dividerAfter: true },
      {
        label: 'Pre-Arrival Checklist',
        href: '/moving-abroad/pre-arrival-checklist',
      },
      { label: 'Student Visa', href: '/moving-abroad/student-visa' },
      {
        label: 'Accommodation Guide',
        href: '/moving-abroad/choose-accommodation',
      },
      { label: 'Budget Planning', href: '/moving-abroad/real-cost-abroad' },
      { label: 'Avoid Housing Scams', href: '/moving-abroad/avoid-scams' },
      { label: 'Tenancy Agreements', href: '/moving-abroad/tenancy-agreement' },
      { label: 'How It Works', href: '/how-it-works' },
      { label: 'About Us', href: '/about' },
    ],
  },
]

const sortedProviders = accommodationPartners
  .filter((provider) => provider.slug !== 'scraye' || scrayePreviewEnabled)
  .sort((a, b) => a.name.localeCompare(b.name, 'en'))

function ProviderBrowser({ onNavigate, mobile = false }: { onNavigate: () => void; mobile?: boolean }) {
  const [query, setQuery] = useState('')
  const [listed, setListed] = useState<string[] | null>(null)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    const controller = new AbortController()
    fetch('/api/listed-providers', { signal: controller.signal }).then(async response => {
      if (!response.ok) throw new Error('Provider list unavailable')
      setListed(await response.json())
    }).catch(() => { if (!controller.signal.aborted) setFailed(true) })
    return () => controller.abort()
  }, [])
  const matchingProviders = sortedProviders.filter((provider) =>
    listed?.includes(provider.catalogueKey ?? provider.slug) &&
    provider.name.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase())
  )

  return (
    <div className={mobile ? 'border-t border-[#E8E6E1] px-3 pt-4' : 'border-l border-[#E8E6E1] pl-5'}>
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-sm font-bold text-[#1A1A1A]">Browse providers</h3>
        <Link href="/providers" onClick={onNavigate} className="rounded text-sm font-semibold text-[#01329C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#01329C]">
          View all
        </Link>
      </div>
      <label className="mt-3 block">
        <span className="sr-only">Search providers</span>
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search providers"
          className="min-h-11 w-full rounded-lg border border-[#E8E6E1] bg-[#F7F6F3] px-3 text-sm text-[#1A1A1A] placeholder:text-[#6B6860] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#01329C]"
        />
      </label>
      {matchingProviders.length ? (
        <ul className={mobile ? 'mt-2 grid grid-cols-1 gap-0.5' : 'mt-2 grid grid-cols-2 gap-x-4 gap-y-0.5 xl:grid-cols-3'}>
          {matchingProviders.map((provider) => (
            <li key={provider.slug}>
              <Link
                href={`/providers/${provider.slug}`}
                onClick={onNavigate}
                className="flex min-h-11 items-center rounded-lg px-2 py-2 text-sm font-medium text-[#1A1A1A] hover:bg-[#F7F6F3] hover:text-[#01329C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#01329C]"
              >
                {provider.name}
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="py-4 text-sm text-[#6B6860]">{failed ? 'Open View all to browse providers.' : listed ? 'No providers found. Try another name.' : 'Loading providers…'}</p>
      )}
    </div>
  )
}

export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false)
  const [activeDropdown, setActiveDropdown] = useState<number | null>(null)
  const [openMobileDropdown, setOpenMobileDropdown] = useState<number | null>(null)

  const menuButtonRef = useRef<HTMLButtonElement>(null)

  const closeMobileDrawer = useCallback(() => {
    setIsOpen(false)
    setOpenMobileDropdown(null)
  }, [])

  useEffect(() => {
    const desktopNavigation = window.matchMedia(
      '(min-width: 1024px)'
    )

    const closeDrawerOnDesktop = () => {
      if (desktopNavigation.matches) {
        closeMobileDrawer()
        setActiveDropdown(null)
      }
    }

    desktopNavigation.addEventListener('change', closeDrawerOnDesktop)
    closeDrawerOnDesktop()

    return () => {
      desktopNavigation.removeEventListener('change', closeDrawerOnDesktop)
    }
  }, [closeMobileDrawer])

  return (
    <nav className="sticky top-0 z-50 border-b border-[#E8E6E1] bg-white text-[#01329C] shadow-[0_1px_0_rgba(1,50,156,0.03)]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="relative flex h-[4.5rem] items-center justify-between sm:h-20">

          {/* Brand */}
          <div className="flex-shrink-0">
            <Link
              href="/"
              aria-label="HearthAway home"
              className="inline-flex shrink-0 items-center"
            >
              {/* Symbol-only logo for mobile and tablet */}
              <Image
                src={brandIconPath}
                alt=""
                width={128}
                height={128}
                className="size-12 sm:size-14 lg:hidden"
                priority
              />

              {/* Full wordmark for desktop */}
              <Image
                src={brandWordmarkPath}
                alt="HearthAway"
                width={336}
                height={100}
                className="hidden h-auto w-44 translate-y-1 lg:block xl:w-[13rem] 2xl:w-[15rem]"
                priority
              />
            </Link>
          </div>

          {/* Desktop navigation */}
          <div className="nav-desktop-layout hidden min-w-0 flex-1 items-center justify-center gap-1.5 lg:flex 2xl:gap-2">
            {navLinks.map((link, idx) => (
              <div
                key={`desktop-main-${link.label}`}
                className="group relative py-2"
                onMouseEnter={() => {
                  if (link.dropdown && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
                    setActiveDropdown(idx)
                  }
                }}
                onMouseLeave={(event) => {
                  if (!event.currentTarget.contains(document.activeElement)) {
                    setActiveDropdown(null)
                  }
                }}
                onBlur={(event) => {
                  const nextTarget = event.relatedTarget

                  if (
                    !(nextTarget instanceof Node) ||
                    !event.currentTarget.contains(nextTarget)
                  ) {
                    setActiveDropdown(null)
                  }
                }}
                onKeyDown={(event) => {
                  if (event.key === 'Escape') {
                    event.preventDefault()
                    setActiveDropdown(null)

                    event.currentTarget
                      .querySelector<HTMLButtonElement>('button')
                      ?.focus()
                  }
                }}
              >
                {link.dropdown ? (
                  <>
                    <div className="nav-link flex items-center rounded-lg text-sm font-bold text-[#01329C]">
                      <Link
                        href={link.href}
                        onClick={() => {
                          setActiveDropdown(null)
                        }}
                        className="rounded-lg py-2 pl-2.5 pr-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#01329C]"
                      >
                        {link.label}
                      </Link>
                      <button
                        id={`desktop-button-${idx}`}
                        type="button"
                        onClick={() =>
                          setActiveDropdown(activeDropdown === idx ? null : idx)
                        }
                        className="rounded-lg p-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#01329C]"
                        aria-label={`Toggle ${link.label} menu`}
                        aria-expanded={activeDropdown === idx}
                        aria-controls={`desktop-dropdown-${idx}`}
                      >
                        <ChevronDown
                          className={`h-4 w-4 transition-transform duration-200 ${
                            activeDropdown === idx ? 'rotate-180' : ''
                          }`}
                          aria-hidden="true"
                        />
                      </button>
                    </div>

                    <div
                      id={`desktop-dropdown-${idx}`}
                      aria-labelledby={`desktop-button-${idx}`}
                      aria-hidden={activeDropdown !== idx}
                      inert={activeDropdown !== idx}
                      data-open={activeDropdown === idx}
                      className={`nav-dropdown absolute top-full z-50 pt-2 ${link.label !== 'Resources' ? 'left-1/2 -ml-[24rem] w-[48rem]' : 'left-0 w-60'}`}
                    >
                      <div className="max-h-[70vh] overflow-y-auto rounded-2xl border border-[#E8E6E1] bg-white p-4 shadow-[0_18px_50px_rgba(15,23,42,0.14)]">
                        <div className={link.label === 'Accommodation' ? 'grid grid-cols-[12rem_1fr] gap-4' : ''}>
                        <div>{link.label === 'Destinations' && <DestinationMenu close={() => setActiveDropdown(null)} />}{link.dropdown.map((subLink) =>
                          subLink.href ? (
                            <Link
                              key={subLink.label}
                              href={subLink.href}
                              className={`flex min-h-11 items-center rounded-lg px-3 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-[#F7F6F3] hover:text-[#01329C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#01329C] ${
                                subLink.dividerAfter ? 'mb-2 border-b border-[#E8E6E1] pb-3' : ''
                              }`}
                            >
                              {subLink.label}
                            </Link>
                          ) : (
                            <span key={subLink.label} className="flex min-h-11 items-center px-3 py-2 text-sm font-medium text-slate-700">
                              {subLink.label}
                            </span>
                          )
                        )}</div>
                        {link.label === 'Accommodation' && activeDropdown === idx && <ProviderBrowser onNavigate={() => setActiveDropdown(null)} />}
                        </div>
                      </div>
                    </div>
                  </>
                ) : (
                  <Link
                    href={link.href}
                    className="nav-link rounded-lg px-2.5 py-2 text-sm font-bold text-[#01329C]"
                  >
                    {link.label}
                  </Link>
                )}
              </div>
            ))}
          </div>

          {/* Desktop actions */}
          <div className="nav-desktop-layout hidden items-center gap-2 lg:flex">
            <Link
              href="/account"
              className="secondary-cta inline-flex min-h-11 items-center gap-2 px-4 py-2.5 text-sm font-bold"
            >
              <UserRound className="h-4 w-4" aria-hidden="true" />
              <span>My Account</span>
            </Link>

            <Link
              href="/get-matched"
              className="brand-cta inline-flex min-h-11 items-center justify-center rounded-lg bg-[#FEBB01] px-5 py-2.5 text-sm font-bold text-[#333333]"
            >
              Get Matched
            </Link>
          </div>

          {/* Mobile actions */}
          <div className="nav-mobile-layout flex items-center gap-2 lg:hidden">
            <Link
              href="/account"
              className="secondary-cta inline-flex min-h-11 items-center gap-2 px-4 py-2.5 text-sm font-bold"
            >
              <UserRound className="h-4 w-4" aria-hidden="true" />
              <span>My Account</span>
            </Link>

            <button
              ref={menuButtonRef}
              type="button"
              onClick={() => {
                setIsOpen((currentIsOpen) => {
                  if (currentIsOpen) setOpenMobileDropdown(null)
                  return !currentIsOpen
                })
              }}
              onKeyDown={(event) => {
                if (event.key === 'Escape') {
                  closeMobileDrawer()
                  menuButtonRef.current?.focus()
                }
              }}
              aria-label={
                isOpen ? 'Close navigation menu' : 'Open navigation menu'
              }
              aria-controls="mobile-navigation-panel"
              aria-expanded={isOpen}
              className="inline-flex size-11 items-center justify-center rounded-xl text-[#01329C]/80 transition-all hover:bg-[#01329C]/5 hover:text-[#01329C] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#01329C]"
            >
              {isOpen ? (
                <X className="h-6 w-6" aria-hidden="true" />
              ) : (
                <Menu className="h-6 w-6" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile navigation drawer */}
      <div
        id="mobile-navigation-panel"
        hidden={!isOpen}
        aria-hidden={!isOpen}
        inert={!isOpen}
        data-open={isOpen}
        className="nav-mobile-panel overscroll-contain border-t border-[#E8E6E1] bg-white px-4 pb-6 pt-2 shadow-[0_18px_40px_rgba(15,23,42,0.08)] lg:hidden"
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            closeMobileDrawer()
            menuButtonRef.current?.focus()
          }
        }}
      >
        <div className="max-h-[calc(100dvh-5rem)] overflow-y-auto">
          {navLinks.map((link, idx) => (
            <div
              key={`mobile-group-${link.label}`}
              className="flex flex-col gap-1"
            >
              {link.dropdown ? (
                <div>
                  <div className="flex items-center">
                    <Link
                      href={link.href}
                      onClick={closeMobileDrawer}
                      className="nav-link flex min-h-11 min-w-0 flex-1 items-center rounded-lg px-3 py-2 text-sm font-bold text-[#01329C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#01329C]"
                    >
                      {link.label}
                    </Link>
                    <button
                      type="button"
                      onClick={() =>
                        setOpenMobileDropdown(
                          openMobileDropdown === idx ? null : idx
                        )
                      }
                      aria-label={`Toggle ${link.label} menu`}
                      aria-expanded={openMobileDropdown === idx}
                      aria-controls={`mobile-dropdown-${idx}`}
                      className="nav-link inline-flex size-11 shrink-0 items-center justify-center rounded-lg text-[#01329C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#01329C]"
                    >
                      <ChevronDown
                        className={`h-4 w-4 transition-transform ${
                          openMobileDropdown === idx ? 'rotate-180' : ''
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                  </div>

                  <div
                    id={`mobile-dropdown-${idx}`}
                    aria-hidden={openMobileDropdown !== idx}
                    inert={openMobileDropdown !== idx}
                    data-open={openMobileDropdown === idx}
                    className="nav-mobile-submenu flex flex-col gap-1 pl-4"
                    style={link.label !== 'Resources' && openMobileDropdown === idx ? { maxHeight: 'none', overflow: 'visible' } : undefined}
                  >
                    {link.label === 'Destinations' && <DestinationMenu mobile close={closeMobileDrawer} />}
                    {link.dropdown.map((subLink) =>
                      subLink.href ? (
                        <Link
                          key={subLink.label}
                          href={subLink.href}
                          onClick={closeMobileDrawer}
                          className={`nav-link flex min-h-11 items-center rounded-lg px-3 py-2 text-base font-medium text-[#01329C]/75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#01329C] ${
                            subLink.dividerAfter ? 'mb-2 border-b border-[#E8E6E1] pb-3' : ''
                          }`}
                        >
                          {subLink.label}
                        </Link>
                      ) : (
                        <span key={subLink.label} className="flex min-h-11 items-center px-3 py-2 text-base font-medium text-[#01329C]/75">
                          {subLink.label}
                        </span>
                      )
                    )}
                    {link.label === 'Accommodation' && openMobileDropdown === idx && <ProviderBrowser mobile onNavigate={closeMobileDrawer} />}
                  </div>
                </div>
              ) : (
                <Link
                  href={link.href}
                  onClick={closeMobileDrawer}
                  className="nav-link flex min-h-11 items-center rounded-lg px-3 py-2 text-base font-medium text-[#01329C]/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#01329C]"
                >
                  {link.label}
                </Link>
              )}
            </div>
          ))}

          {/* Mobile CTA actions */}
          <div className="flex flex-col gap-3 px-3 pt-4">
            <Link
              href="/account"
              onClick={closeMobileDrawer}
              className="secondary-cta flex min-h-11 w-full items-center justify-center px-4 py-2.5 text-center text-sm font-bold"
            >
              My Account
            </Link>

            <Link
              href="/get-matched"
              onClick={closeMobileDrawer}
              className="brand-cta flex min-h-12 w-full items-center justify-center rounded-xl bg-[#FEBB01] px-4 py-3 text-center font-bold text-[#333333]"
            >
              Get Matched
            </Link>
          </div>
        </div>
      </div>
    </nav>
  )
}
