const areas = [
  {
    name: 'Oxford Road and the city centre',
    text: 'Start here if you want to compare rooms close to the University of Manchester or Manchester Metropolitan University. Check the walk to your teaching building and compare the total cost with a room farther along your route.',
    href: 'https://www.manchester.ac.uk/about/maps/',
    label: 'University of Manchester campus maps',
  },
  {
    name: 'Victoria Park and Rusholme',
    text: 'These neighbourhoods sit between central Manchester and Fallowfield. Compare the journey to your own campus by bus, bike or on foot, including the walk to the nearest stop.',
    href: 'https://www.mmu.ac.uk/about-us/our-campus/travel',
    label: 'Manchester Met campus travel',
  },
  {
    name: 'Fallowfield',
    text: 'Fallowfield is a student area south of the university. It can be worth comparing with central rooms if you are comfortable with a regular commute. Check the route at the times you will travel.',
    href: 'https://tfgm.com/travelling-to-university',
    label: 'Greater Manchester student travel',
  },
]

export default function ManchesterHousingGuide() {
  return (
    <>
      <section aria-labelledby="manchester-areas" className="rounded-2xl border border-[#E8E6E1] bg-white p-6 sm:p-8 lg:p-10">
        <h2 id="manchester-areas" className="font-heading text-2xl font-bold text-[#1A1A1A]">Where to live near your Manchester campus</h2>
        <p className="mt-3 leading-relaxed text-[#4C4A45]">Start with the teaching building on your timetable, then compare the full journey from each property. Bus, tram, train and walking options vary by address.</p>
        <ul className="mt-6 grid gap-4 sm:grid-cols-2">
          {areas.map((area) => <li key={area.name} className="rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] p-5">
            <h3 className="font-heading text-lg font-bold text-[#1A1A1A]">{area.name}</h3>
            <p className="mt-3 text-sm leading-relaxed text-[#4C4A45]">{area.text}</p>
            <a href={area.href} target="_blank" rel="noopener noreferrer" className="mt-3 inline-block text-sm font-semibold text-[#00319D] underline underline-offset-4">{area.label}</a>
          </li>)}
        </ul>
      </section>
      <section aria-labelledby="manchester-budget" className="rounded-2xl border border-[#E8E6E1] bg-[#F7F6F3] p-6 sm:p-8 lg:p-10">
        <h2 id="manchester-budget" className="font-heading text-2xl font-bold text-[#1A1A1A]">Compare the full cost of your room</h2>
        <p className="mt-3 leading-relaxed text-[#4C4A45]">Compare rent over the full tenancy, the deposit, included bills and the cost of travelling to campus. For example, £200 a week is about £867 a month averaged across a year. Check the actual number of weeks and payment dates in each agreement.</p>
        <p className="mt-3 leading-relaxed text-[#4C4A45]">Plan the journey from the property to your teaching building at your usual travel times, then compare ticket options for your route.</p>
        <a href="https://tfgm.com/travelling-to-university" target="_blank" rel="noopener noreferrer" className="mt-4 inline-block text-sm font-semibold text-[#00319D] underline underline-offset-4">Explore student travel with the Bee Network</a>
      </section>
    </>
  )
}
