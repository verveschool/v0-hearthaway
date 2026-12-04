import { londonCampusAreas } from '@/lib/london-housing'

const sourceLink = 'font-semibold text-[#00319D] underline underline-offset-4'

export default function LondonHousingGuide() {
  return (
    <>
      <section aria-labelledby="london-campus" className="rounded-2xl border border-[#E8E6E1] bg-white p-6 sm:p-8 lg:p-10">
        <h2 id="london-campus" className="font-heading text-2xl font-bold text-[#1A1A1A]">Where to live near your London campus</h2>
        <p className="mt-3 leading-relaxed text-[#4C4A45]">
          Use the campus or teaching building on your course timetable as your starting point. Compare the full door-to-door journey at the time you normally travel, including walking, changes and the journey home after evening classes.
        </p>
        <ul className="mt-6 grid gap-4 sm:grid-cols-2">
          {londonCampusAreas.map(({ area, campus, detail, source, sourceLabel }) => (
            <li key={area} className="rounded-xl border border-[#E8E6E1] bg-[#F7F6F3] p-5">
              <h3 className="font-heading text-lg font-bold text-[#1A1A1A]">{area}</h3>
              <p className="mt-1 text-sm font-semibold text-[#00319D]">{campus}</p>
              <p className="mt-3 text-sm leading-relaxed text-[#4C4A45]">{detail}</p>
              <a href={source} target="_blank" rel="noopener noreferrer" className={`mt-3 inline-block text-sm ${sourceLink}`}>{sourceLabel}</a>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="london-budget" className="rounded-2xl border border-[#E8E6E1] bg-[#F7F6F3] p-6 sm:p-8 lg:p-10">
        <h2 id="london-budget" className="font-heading text-2xl font-bold text-[#1A1A1A]">Compare rent and travel together</h2>
        <p className="mt-3 leading-relaxed text-[#4C4A45]">
          Put each room on the same footing by comparing rent, bills and travel for a typical month. A room at £250 a week is about £1,083 a month on an annualised basis. Multiply the weekly rate by the number of weeks in the tenancy to see what you will actually pay in rent, then check the deposit and payment dates separately.
        </p>
        <p className="mt-3 leading-relaxed text-[#4C4A45]">
          Use TfL’s journey planner from the property address to your campus at your usual class times. Compare pay as you go with a pass if you commute often, and check eligibility for an 18+ Student Oyster photocard.
        </p>
        <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm">
          <a target="_blank" rel="noopener noreferrer" href="https://tfl.gov.uk/plan-a-journey/" className={sourceLink}>Plan your commute with TfL</a>
          <a target="_blank" rel="noopener noreferrer" href="https://tfl.gov.uk/how-to-pay/discounts-and-photocards/18-plus-student-oyster-photocard" className={sourceLink}>Check student travel discounts</a>
        </div>
      </section>
    </>
  )
}
