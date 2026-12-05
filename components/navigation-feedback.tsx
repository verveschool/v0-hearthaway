'use client'

import { usePathname, useSearchParams } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { LoaderCircle } from 'lucide-react'

function PendingNavigation() {
  const [pending, setPending] = useState(false)
  const timeout = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    const stop = () => {
      if (timeout.current) clearTimeout(timeout.current)
      timeout.current = null
      setPending(false)
    }
    const start = () => {
      if (timeout.current) clearTimeout(timeout.current)
      setPending(true)
      // If a navigation is cancelled or fails, never leave an indicator stuck on screen.
      timeout.current = setTimeout(stop, 30000)
    }

    const onClick = (event: MouseEvent) => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.defaultPrevented) return
      const target = event.target instanceof Element ? event.target : null
      if (!target || target.closest('button, input, select, textarea, [role="button"], [contenteditable="true"]')) return
      const link = target.closest('a[href]') as HTMLAnchorElement | null
      if (!link || link.hasAttribute('download') || (link.target && link.target !== '_self')) return
      const destination = new URL(link.href, window.location.href)
      if (destination.origin !== window.location.origin || !['http:', 'https:'].includes(destination.protocol)) return
      if (destination.pathname === window.location.pathname && destination.search === window.location.search) return
      start()
    }

    const onSubmit = (event: SubmitEvent) => {
      if (event.defaultPrevented || !(event.target instanceof HTMLFormElement)) return
      const form = event.target
      if (form.method.toLowerCase() !== 'get' || (form.target && form.target !== '_self')) return
      const destination = new URL(form.action, window.location.href)
      if (destination.origin === window.location.origin) start()
    }

    document.addEventListener('click', onClick, true)
    document.addEventListener('submit', onSubmit)
    window.addEventListener('pageshow', stop)
    return () => {
      document.removeEventListener('click', onClick, true)
      document.removeEventListener('submit', onSubmit)
      window.removeEventListener('pageshow', stop)
      if (timeout.current) clearTimeout(timeout.current)
    }
  }, [])

  if (!pending) return null

  return (
    <>
      <div aria-hidden="true" className="pointer-events-none fixed inset-x-0 top-0 z-[100] h-1 bg-[#01329C]">
        <div className="h-full w-full bg-[#FEBB01] motion-safe:animate-pulse" />
      </div>
      <div role="status" aria-live="polite" className="pointer-events-none fixed left-1/2 top-20 z-[100] flex -translate-x-1/2 items-center gap-2 rounded-full border border-[#E8E6E1] bg-white px-4 py-2 text-sm font-semibold text-[#01329C] shadow-md">
        <LoaderCircle aria-hidden="true" className="size-4 motion-safe:animate-spin" />
        <span>Loading…</span>
      </div>
    </>
  )
}

export default function NavigationFeedback() {
  const pathname = usePathname()
  const searchParams = useSearchParams()

  // Remount after a completed route or query change to clear the pending state.
  return <PendingNavigation key={`${pathname}?${searchParams.toString()}`} />
}
