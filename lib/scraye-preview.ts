export const scrayePreviewEnabled = process.env.NEXT_PUBLIC_SCRAYE_PREVIEW !== 'false'
export const scrayePreviewLinks = scrayePreviewEnabled
  ? [{ label: 'Scraye', href: '/accommodation/scraye-preview' }]
  : []
