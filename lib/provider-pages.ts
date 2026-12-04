export type ProviderGuide = {
  heading?: string
  pageTitle?: string
  anchor?: string
  introduction?: string
  checks?: string[]
  enquiry?: string
}

export const providerGuides: Partial<Record<string, ProviderGuide>> = {
  stacey: {
    heading: 'STACEY coliving in Germany',
    pageTitle: 'STACEY Coliving in Germany',
    anchor: 'stacey',
    introduction: 'In Berlin, start by comparing Mitte and Moabit against your campus commute. In Hamburg, check whether a short-stay location or a longer rental suits your term dates. In Vallendar, compare the address with your teaching buildings at WHU.',
    checks: [
      'Check whether the room has a private or shared bathroom and which kitchen and common areas you can use.',
      'Confirm the minimum stay, move-in date, deposit, bills and cleaning included in your quote. The terms can differ between short and long stays.',
      'Ask whether you can register your address (Anmeldung) for the specific room and agreement if you need to register in Germany.',
    ],
    enquiry: 'Ask HearthAway about your stay',
  },
  'vita-student': {
    pageTitle: 'Vita Student Accommodation',
    anchor: 'vita',
    introduction: 'Look at the room details and the complete tenancy cost together. Facilities, room layouts, contract lengths and availability can differ by property and academic year.',
    checks: [
      'Compare the room layout, kitchen and bathroom arrangements, and accessibility features for your preferred room.',
      'Confirm the academic year, tenancy length, total price, payment dates, deposit and cancellation terms.',
      'Check which bills, cleaning, meals and facilities are included at the property you choose.',
    ],
    enquiry: 'Ask HearthAway about a Vita Student room',
  },
  'leevin-stay': {
    introduction: 'Start with your city, then open a property to see its rooms. If you are comparing a shared student house with a hostel or guest house, check whether the price covers one bed or the whole room.',
    checks: [
      'Check how many people share the bedroom, bathroom and kitchen.',
      'Confirm whether the property accepts your full stay, especially if you need a room for a whole term.',
      'Ask which bills, cleaning and laundry are covered by the quoted price.',
    ],
  },
}

export const defaultBookingChecks = [
  'Compare the room layout, kitchen and bathroom arrangements, and accessibility features.',
  'Confirm the tenancy length, total price, payment dates, deposit and cancellation terms.',
  'Check which bills and facilities are included at the property you choose.',
]
