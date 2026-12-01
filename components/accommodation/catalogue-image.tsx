'use client'

import { useState, type ComponentPropsWithoutRef } from 'react'

type CatalogueImageProps = Omit<ComponentPropsWithoutRef<'img'>, 'src'> & { src: string; card?: boolean; original?: boolean }

const cardWidths = [320, 384, 480, 640, 828, 1080]
const imageWidths = [384, 640, 828, 1200]

/** Serve pre-sized local photos and resize Vita photos via their source CDN. */
export default function CatalogueImage({ src, alt, sizes = '100vw', card = false, original = false, onError, ...props }: CatalogueImageProps) {
  const [failedSource, setFailedSource] = useState<string | null>(null)
  const [broken, setBroken] = useState<string | null>(null)
  if (broken === src) return <span role="img" aria-label="Photo unavailable" className={props.className} />
  const isVita = /^https:\/\/cdn\.brandfolder\.io\/2EZAWJN8\/as\/[^?#]+$/.test(src)
  const isVitaWebsite = /^https:\/\/www\.vitastudent\.com\/wp-content\/uploads\//.test(src)
  const isScraye = !original && /^https:\/\/assets\.scraye\.com\/photos\/original-2048\//.test(src)
  const isLocalPhoto = !original && /^\/(?:accommodation|iglu|neonwood|stacey|studyinn|tannhaus)\/[^?#]+\.(?:jpe?g|png|webp)$/i.test(src)
  const optimize = (isVita || isVitaWebsite || isScraye || isLocalPhoto) && failedSource !== src
  const vitaCard = isVita && card
  const optimized = (width: number) => {
    if (isScraye) return src.replace('/photos/original-2048/', '/photos/original-1024/')
    if (isVitaWebsite) {
      const url = new URL(src)
      url.searchParams.set('w', String(width))
      url.searchParams.set('quality', '70')
      return url.toString()
    }
    if (vitaCard) return `${src.replace(/\.[^/.]+$/, '.webp')}?width=${width}`
    return `${src}?width=${width}`
  }
  const widths = card ? cardWidths : imageWidths
  const fallback = isVitaWebsite ? optimized(card ? 480 : 828) : vitaCard ? `${src}?width=384` : src
  const localVariant = `/catalogue-media/${card ? 'card' : 'detail'}${src}.webp`

  return <img {...props} alt={alt} sizes={optimize && (isVita || isVitaWebsite) ? sizes : undefined}
    src={optimize ? (isVita || isVitaWebsite || isScraye ? optimized(card ? 480 : 828) : localVariant) : fallback}
    srcSet={optimize && (isVita || isVitaWebsite) ? widths.map((width) => `${optimized(width)} ${width}w`).join(', ') : undefined}
    onError={(event) => { if (optimize) setFailedSource(src); else setBroken(src); onError?.(event) }} />
}
