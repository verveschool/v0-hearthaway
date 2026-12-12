'use client'

import { useRef, useState } from 'react'
import CatalogueImage from './catalogue-image'
import { PhotoArrows, PhotoViewer, type PhotoListingContext } from './photo-viewer'

type Props = { cover: string; gallery: string[]; labels?: Record<string, string>; notices?: Record<string, string>; notice?: string | null; name: string; sizes: string; listing?: PhotoListingContext; photoListings?: Record<string, PhotoListingContext> }

export default function CardGallery({ cover, gallery, labels, notices, notice, name, sizes, listing, photoListings }: Props) {
  const images = [...new Set([cover, ...gallery].filter(Boolean))]
  const [index, setIndex] = useState(0)
  const [open, setOpen] = useState(false)
  const strip = useRef<HTMLDivElement>(null)
  const drag = useRef<{ x: number; left: number } | null>(null)
  const dragged = useRef(false)
  const select = (next: number) => {
    setIndex(next)
    if (strip.current) strip.current.scrollLeft = next * strip.current.clientWidth
  }
  const finishDrag = () => {
    if (drag.current && strip.current && dragged.current) {
      strip.current.style.scrollSnapType = ''
      select(Math.max(0, Math.min(images.length - 1, Math.round(strip.current.scrollLeft / strip.current.clientWidth))))
    }
    drag.current = null
  }
  return <div className="relative h-full w-full">
    <div ref={strip} className="flex h-full w-full snap-x snap-mandatory overflow-x-auto overscroll-x-contain [scrollbar-width:none]"
      onScroll={e => { if (!drag.current) setIndex(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth)) }}
      onPointerDown={e => {
        dragged.current = false
        if (e.pointerType === 'mouse' && e.button === 0) drag.current = { x: e.clientX, left: e.currentTarget.scrollLeft }
      }}
      onPointerMove={e => {
        if (!drag.current) return
        const delta = e.clientX - drag.current.x
        if (!dragged.current && Math.abs(delta) < 5) return
        dragged.current = true
        e.currentTarget.setPointerCapture(e.pointerId)
        e.currentTarget.style.scrollSnapType = 'none'
        e.currentTarget.scrollLeft = drag.current.left - delta
      }}
      onPointerLeave={() => { if (!dragged.current) drag.current = null }}
      onPointerUp={finishDrag} onPointerCancel={finishDrag}>
      {images.map((src, i) => <button key={src} type="button" tabIndex={index === i ? 0 : -1} aria-label={`Open ${name}, photo ${i + 1}`}
        className="h-full w-full flex-none cursor-zoom-in snap-start select-none focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-[#FEBB01]"
        onClick={e => { if (!dragged.current || e.detail === 0) { select(i); e.currentTarget.focus({ preventScroll: true }); setOpen(true) } }}>
        {Math.abs(i - index) <= 1 && <CatalogueImage card draggable={false} src={src} sizes={sizes} alt={labels?.[src] ?? `${name}, photo ${i + 1}`} className="h-full w-full object-cover" loading="lazy" decoding="async" />}
      </button>)}
    </div>
    <PhotoArrows index={index} count={images.length} select={select} />
    {images.length > 1 && <span className="pointer-events-none absolute bottom-2 right-2 rounded bg-black/70 px-2 py-1 text-xs tabular-nums text-white">{index + 1} / {images.length}</span>}
    {open && <PhotoViewer name={name} listing={listing} photos={images.map(src => ({ src, label: labels?.[src], notice: notices?.[src] ?? notice, listing: photoListings?.[src] }))} index={index} select={select} close={() => setOpen(false)} />}
  </div>
}
