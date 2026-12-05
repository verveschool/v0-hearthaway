const offices = [
  {
    name: 'Central London',
    lines: ['4th Floor, Silverstream House', '45 Fitzroy Street, Fitzrovia', 'London W1T 6EB, United Kingdom'],
  },
  {
    name: 'Noida',
    lines: ['Plot No. 20, Block H-1/A, Sector 63', 'Noida, Gautam Buddha Nagar', 'Uttar Pradesh 201301, India'],
  },
]

export function OfficeAddresses({ compact = false }: { compact?: boolean }) {
  return (
    <div className={compact ? 'grid gap-5 sm:grid-cols-2' : 'mt-7 grid gap-4 sm:grid-cols-2'}>
      {offices.map(({ name, lines }) => (
        <div key={name} className={compact ? '' : 'rounded-2xl bg-[#F7F6F3] p-6 lg:p-8'}>
          <h3 className={compact ? 'mb-2 font-heading text-xl font-bold' : 'font-heading text-2xl font-bold'}>{name}</h3>
          <address className={'not-italic text-[#56544E] ' + (compact ? 'text-sm leading-8' : 'mt-3 leading-relaxed')}>
            {lines.map(line => <span className="block" key={line}>{line}</span>)}
          </address>
          {!compact && (
            <a className="mt-2 inline-flex min-h-11 items-center text-sm font-semibold text-[#00319D] underline underline-offset-4 hover:decoration-2"
              href={'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(lines.join(', '))}
              aria-label={'Get directions to the ' + name + ' office'}>
              Get directions <span aria-hidden="true" className="ml-2">↗</span>
            </a>
          )}
        </div>
      ))}
    </div>
  )
}
