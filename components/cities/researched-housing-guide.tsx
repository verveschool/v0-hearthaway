import { researchedCityGuides } from '@/lib/researched-city-guides'

export default function ResearchedHousingGuide({ slug, city }: { slug: string; city: string }) {
  const guide = researchedCityGuides[slug]
  if (!guide) return null
  return <>
    <section aria-labelledby="researched-areas" className="rounded-2xl border border-[#E8E6E1] bg-white p-6 sm:p-8 lg:p-10">
      <h2 id="researched-areas" className="font-heading text-2xl font-bold text-[#1A1A1A]">Where to live near your {city} campus</h2>
      <p className="mt-3 leading-relaxed text-[#4C4A45]">Start with your teaching building, then compare each address and the journey at the times you expect to travel.</p>
      <ul className="mt-6 grid gap-4 sm:grid-cols-2">{guide.areas.map((area) => <li key={area.title} className="rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] p-5">
        <h3 className="font-heading text-lg font-bold text-[#1A1A1A]">{area.title}</h3>
        <p className="mt-3 text-sm leading-relaxed text-[#4C4A45]">{area.text}</p>
        <a href={area.source} target="_blank" rel="noopener noreferrer" className="mt-3 inline-block text-sm font-semibold text-[#00319D] underline underline-offset-4">{area.sourceLabel}</a>
      </li>)}</ul>
    </section>
    <section className="rounded-2xl border border-[#E8E6E1] bg-white p-6 sm:p-8 lg:p-10">
      <h2 className="font-heading text-2xl font-bold text-[#1A1A1A]">{guide.travel.title}</h2>
      <p className="mt-3 leading-relaxed text-[#4C4A45]">{guide.travel.text}</p>
      <a href={guide.travel.source} target="_blank" rel="noopener noreferrer" className="mt-4 inline-block text-sm font-semibold text-[#00319D] underline underline-offset-4">{guide.travel.sourceLabel}</a>
    </section>
    <section className="rounded-2xl border border-[#E8E6E1] bg-[#F7F6F3] p-6 sm:p-8 lg:p-10">
      <h2 className="font-heading text-2xl font-bold text-[#1A1A1A]">Compare the full cost of your room</h2>
      <p className="mt-3 leading-relaxed text-[#4C4A45]">{guide.budget}</p>
    </section>
  </>
}
