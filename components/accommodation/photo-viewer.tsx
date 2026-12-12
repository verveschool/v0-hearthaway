'use client'

import { createContext, useContext, useEffectEvent, useLayoutEffect, useRef, useState, type ComponentProps, type ReactNode } from 'react'
import { ChevronLeft, ChevronRight, X, ZoomIn, ZoomOut } from 'lucide-react'
import CatalogueImage from './catalogue-image'
import Link from 'next/link'

export type Photo = { src: string; label?: string; notice?: string | null; listing?: PhotoListingContext }
export type PhotoListingContext = {
  kind: 'property' | 'room' | 'home'
  propertyName: string
  roomName?: string
  location?: string
  priceLabel?: string
  href?: string
  linkLabel?: string
}

function ListingContextPanel({ listing, close }: { listing: PhotoListingContext; close: () => void }) {
  return <div className="rounded-2xl border border-[#E8E6E1] bg-white p-4 sm:p-5">
    <p className="text-xs font-semibold text-[#6B6860]">
      {listing.kind === 'property' ? 'Property' : listing.kind === 'home' ? 'Home' : 'Room type'}
    </p>
    <h2 className="mt-1 font-heading text-lg font-extrabold leading-snug text-[#1A1A1A]">
      {listing.roomName || listing.propertyName}
    </h2>
    {listing.roomName && <p className="mt-1 text-sm text-[#6B6860]">{listing.propertyName}</p>}
    {listing.location && <p className="mt-2 text-sm text-[#6B6860]">{listing.location}</p>}
    {listing.priceLabel && <div className="mt-3 border-t border-[#E8E6E1] pt-3">
      <p className="font-heading text-lg font-extrabold text-[#01329C]">{listing.priceLabel}</p>
      <p className="mt-1 text-xs text-[#6B6860]">Prices and availability may change.</p>
    </div>}
    {listing.href && <Link href={listing.href} onClick={close}
      className="mt-4 inline-flex min-h-11 items-center justify-center rounded-lg bg-[#01329C] px-5 py-2 text-sm font-bold text-white hover:bg-[#00277D] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FEBB01]">
      {listing.linkLabel || (listing.kind === 'property' ? 'View property' : 'View room details')}
    </Link>}
  </div>
}
const edge = 'absolute top-1/2 -translate-y-1/2 grid h-12 w-8 place-items-center rounded-sm bg-white/85 text-black hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-[#01329C] disabled:invisible'

export function PhotoArrows({ index, count, select }: { index: number; count: number; select: (index: number) => void }) {
  if (count < 2) return null
  return <>
    <button type="button" aria-label="Previous photo" className={edge + ' left-0'} disabled={index === 0} onClick={() => select(index - 1)}><ChevronLeft size={18} /></button>
    <button type="button" aria-label="Next photo" className={edge + ' right-0'} disabled={index === count - 1} onClick={() => select(index + 1)}><ChevronRight size={18} /></button>
  </>
}

const DetailGallery = createContext<{ open: (src: string) => void } | null>(null)

export function DetailPhotos({ photos, name, listing, children }: { photos: Photo[]; name: string; listing?: PhotoListingContext; children: ReactNode }) {
  const [index, setIndex] = useState<number | null>(null)
  return <DetailGallery.Provider value={{ open: src => setIndex(photos.findIndex(photo => photo.src === src)) }}>
    {children}
    {index !== null && index >= 0 && <PhotoViewer photos={photos} name={name} listing={listing} includePageSidebar index={index} select={setIndex} close={() => setIndex(null)} />}
  </DetailGallery.Provider>
}

export function DetailImage(props: ComponentProps<typeof CatalogueImage>) {
  const gallery = useContext(DetailGallery)
  return <button type="button" className="block w-full cursor-zoom-in rounded-[inherit] focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-[#FEBB01]" aria-label={`Open ${props.alt}`} onClick={event => { event.currentTarget.focus({ preventScroll: true }); gallery?.open(props.src) }}>
    <CatalogueImage {...props} className={`mx-auto ${props.className ?? ''}`} />
  </button>
}

export function OpenPhotoCollection({ count, src, className = '' }: { count: number; src: string; className?: string }) {
  const gallery = useContext(DetailGallery)
  if (count < 2) return null
  return <button type="button" aria-label={'View all ' + count + ' photos'}
    className={'z-10 rounded-lg bg-white/95 px-4 py-2 text-sm font-bold text-[#01329C] shadow-sm hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FEBB01] ' + className}
    onClick={event => { event.currentTarget.focus({ preventScroll: true }); gallery?.open(src) }}>
    View all {count} photos
  </button>
}

export function PhotoViewer({ photos, name, index, select, close, listing, includePageSidebar = false }: {
  photos: Photo[]; name: string; index: number; select: (index: number) => void; close: () => void; listing?: PhotoListingContext; includePageSidebar?: boolean
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const start = useRef<{ x: number; y: number } | null>(null)
  const [zoom, setZoom] = useState(false)
  const detail = includePageSidebar
  const photo = photos[index]
  const activeListing = photo.listing ?? listing
  const change = (next: number) => {
    if (next < 0 || next >= photos.length || next === index) return
    setZoom(false)
    select(next)
  }
  const followSectionLink = useEffectEvent((event: MouseEvent) => {
    if (event.target instanceof Element && event.target.closest('a[href^="#"]')) close()
  })
  useLayoutEffect(() => {
    const modal = dialog.current!
    const opener = document.activeElement
    const overflow = document.documentElement.style.overflow
    document.documentElement.style.overflow = 'hidden'
    // Keep the actual form and its React state alive while it is in the dialog.
    const sidebar = detail ? document.getElementById('gallery-detail-sidebar') : null
    const parent = sidebar && sidebar.parentNode
    const sibling = sidebar && sidebar.nextSibling
    if (sidebar && panel.current) panel.current.appendChild(sidebar)
    const onSidebarClick = (event: MouseEvent) => followSectionLink(event)
    sidebar?.addEventListener('click', onSidebarClick)
    modal.showModal()
    return () => {
      sidebar?.removeEventListener('click', onSidebarClick)
      modal.close()
      if (sidebar && parent) parent.insertBefore(sidebar, sibling)
      document.documentElement.style.overflow = overflow
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus({ preventScroll: true })
    }
  }, [detail])

  return <dialog ref={dialog} aria-label={`${name} photo viewer`} onCancel={e => { e.preventDefault(); close() }}
    onKeyDown={e => {
      if (panel.current?.contains(e.target as Node)) return
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault()
        change(index + (e.key === 'ArrowRight' ? 1 : -1))
      }
    }}
    onClick={e => { if (e.target === e.currentTarget) close() }}
    className="fixed inset-0 m-auto max-h-[100dvh] w-full max-w-[100vw] overflow-auto overscroll-contain bg-transparent p-2 text-white backdrop:bg-black/90 sm:p-5">
    <div className={`mx-auto grid max-w-[110rem] gap-4 ${detail || activeListing ? 'lg:grid-cols-[minmax(0,1fr)_minmax(18rem,25%)]' : ''}`}>
      <section className="grid h-[64dvh] min-h-[18rem] min-w-0 grid-rows-[auto_minmax(0,1fr)_auto] sm:h-[calc(100dvh-2.5rem)]">
        <header className="flex items-center gap-2 px-2 text-sm">
          <strong className="mr-auto truncate">{name}</strong>
          {photos.length > 1 && <span className="whitespace-nowrap tabular-nums" aria-live="polite">{index + 1} / {photos.length}</span>}
          <button type="button" className="grid size-11 place-items-center" aria-label={zoom ? 'Zoom out' : 'Zoom in'} onClick={() => setZoom(!zoom)}>{zoom ? <ZoomOut size={19} /> : <ZoomIn size={19} />}</button>
          <button type="button" autoFocus className="grid size-11 place-items-center" aria-label="Close photo viewer" onClick={close}><X size={21} /></button>
        </header>
        <div className="relative min-h-0"
          onTouchStart={e => { const t = e.touches[0]; start.current = e.touches.length === 1 && !zoom ? { x: t.clientX, y: t.clientY } : null }}
          onTouchCancel={() => { start.current = null }}
          onTouchEnd={e => {
            const origin = start.current
            start.current = null
            if (!origin || window.visualViewport && window.visualViewport.scale > 1) return
            const dx = e.changedTouches[0].clientX - origin.x
            if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(e.changedTouches[0].clientY - origin.y)) change(index + (dx < 0 ? 1 : -1))
          }}>
          <div key={photo.src} className="h-full overflow-auto overscroll-contain">
            <CatalogueImage original src={photo.src} alt={photo.label || `${name}, photo ${index + 1}`} sizes={zoom ? '200vw' : '100vw'}
              className={`block max-w-none object-contain motion-safe:animate-in motion-safe:fade-in ${zoom ? 'h-[200%] w-[200%]' : 'h-full w-full'}`} />
          </div>
          <PhotoArrows index={index} count={photos.length} select={change} />
        </div>
        <footer className="px-2 py-2 text-center text-sm">{photo.label}{photo.notice && <p className="text-xs">{photo.notice}</p>}</footer>
      </section>
      {(detail || activeListing) && <aside className="min-w-0 space-y-3 text-black lg:max-h-[calc(100dvh-2.5rem)] lg:overflow-auto">
        {activeListing && <ListingContextPanel listing={activeListing} close={close} />}
        {detail && <div ref={panel} className="min-w-0 lg:[&>aside]:static" />}
      </aside>}
    </div>
  </dialog>
}
