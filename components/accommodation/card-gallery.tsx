import CatalogueImage from './catalogue-image'

type Props = { cover: string; gallery: string[]; labels?: Record<string, string>; name: string; sizes: string }

export default function CardGallery({ cover, gallery, labels, name, sizes }: Props) {
  const images = [...new Set([cover, ...gallery])].slice(0, 4)
  return (
    <div className="flex h-full w-full snap-x snap-mandatory overflow-x-auto">
      {images.map((url, index) => (
        <CatalogueImage key={url} card src={url} sizes={sizes}
          alt={labels?.[url] ?? `${name}, photo ${index + 1}`}
          className="h-full w-full flex-none snap-start object-cover"
          loading="lazy" decoding="async" />
      ))}
    </div>
  )
}
