'use client'

import Image from 'next/image'
import { useRef, useState } from 'react'
import { Minus, Plus, X } from 'lucide-react'

export function TeamPortrait({ name, photo }: { name: string; photo: string }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const openButton = useRef<HTMLButtonElement>(null)
  const [zoom, setZoom] = useState(1)

  return (
    <>
      <button ref={openButton} type="button" onClick={() => dialog.current?.showModal()}
        aria-label={`Open photo of ${name}`} aria-haspopup="dialog"
        className="relative size-14 shrink-0 cursor-zoom-in overflow-hidden rounded-full bg-[#E8E6E1] hover:ring-2 hover:ring-[#00319D] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00319D]">
        <Image src={photo} alt="" fill sizes="56px" className="object-cover" />
      </button>
      <dialog ref={dialog} aria-label={`Photo of ${name}`}
        onClose={() => { setZoom(1); openButton.current?.focus() }}
        className="fixed inset-0 m-auto w-[calc(100%-2rem)] max-w-2xl overflow-hidden rounded-2xl bg-white text-[#1A1A1A] backdrop:bg-black/75">
        <div className="flex flex-wrap items-center justify-between gap-1 px-3 py-2 sm:px-5">
          <strong>{name}</strong>
          <div className="flex items-center gap-1">
            <button type="button" aria-label="Zoom out" disabled={zoom === 1} onClick={() => setZoom(zoom - .5)} className="grid size-11 place-items-center rounded-full hover:bg-[#F7F6F3] disabled:opacity-40"><Minus size={18} aria-hidden="true" /></button>
            <span aria-live="polite" className="w-[4ch] text-center text-sm">{zoom * 100}%</span>
            <button type="button" aria-label="Zoom in" disabled={zoom === 2} onClick={() => setZoom(zoom + .5)} className="grid size-11 place-items-center rounded-full hover:bg-[#F7F6F3] disabled:opacity-40"><Plus size={18} aria-hidden="true" /></button>
            <button type="button" aria-label="Close photo" onClick={() => dialog.current?.close()} className="grid size-11 place-items-center rounded-full hover:bg-[#F7F6F3]"><X size={20} aria-hidden="true" /></button>
          </div>
        </div>
        <div role="region" aria-label="Scrollable photo" tabIndex={zoom > 1 ? 0 : -1} className="max-h-[65dvh] overflow-auto bg-[#F7F6F3]">
          <div className="relative mx-auto aspect-square" style={{ width: `min(${zoom * 100}%, ${zoom * 65}dvh)` }}>
            <Image src={photo} alt={name} fill sizes="(min-width: 768px) 672px, 100vw" className="object-contain" />
          </div>
        </div>
      </dialog>
    </>
  )
}
