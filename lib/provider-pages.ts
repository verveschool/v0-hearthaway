export type ProviderGuide = {
  heading?: string
  pageTitle?: string
  anchor?: string
  introduction?: string
  checks?: string[]
  enquiry?: string
}

export const providerGuides: Partial<Record<string, ProviderGuide>> = {
  'homes-for-students': {
    introduction: "The range covers different ways of living, from studios and en-suite rooms to rooms in shared houses. Explore the individual properties to compare their location, room options and facilities.",
  },
  'amber-student': {
    introduction: "Each property is managed by its own operator, so the room types, facilities and tenancy terms vary. Explore individual listings to compare the options for your city.",
  },
  'study-inn': {
    introduction: "The brand is known for a service-led approach that includes housekeeping and furnished accommodation. Room layouts and the facilities available can differ by residence, so explore the individual property to see what fits your routine.",
  },
  'neon-wood': {
    introduction: "On HearthAway, the Neon Wood collection also includes Tannhaus properties. Explore each building to compare its location, apartment layout and facilities for your time in Germany.",
  },
  'the-social-hub': {
    introduction: "Student residents can live in a furnished space while making use of the wider community around the building. Facilities and student stay arrangements differ by location, so look at the individual property for its details.",
  },
  'autumn-rooms': {
    introduction: "The homes and living arrangements can differ from one listing to another. Explore the available properties to understand the location, room setup and length of stay that suits your plans.",
  },
  'housing-anywhere': {
    introduction: "The platform brings together homes from different advertisers rather than operating one uniform style of residence. Each listing has its own location, rental terms and living arrangements.",
  },
  'uniplaces': {
    introduction: "Homes on the platform come from different landlords and providers, so their layouts and tenancy arrangements vary. Explore individual listings to find a place that suits your university, budget and dates.",
  },
  'studapart': {
    introduction: "Depending on the listing, students may find a room in a shared home, a residence or a more independent apartment. Each home has its own location, application requirements and rental terms.",
  },
  'scraye': {
    introduction: "Scraye offers a way to explore the wider private rental market alongside dedicated student residences. Properties differ in size and layout, from individual homes to flats that may suit a group sharing together.",
  },
  'iglu': {
    introduction: "Iglu combines furnished rooms with communal spaces where residents can study, relax and meet one another. Each building has its own mix of rooms and facilities, so explore the locations that work for your campus.",
  },
  'cloud-student-homes': {
    introduction: "The residences bring private study space together with shared areas for day-to-day student life. Room types and facilities differ by building, giving students a choice of arrangements to compare.",
  },
  'campus-living-villages': {
    introduction: "Accommodation ranges from rooms in shared apartments to private studios, with communal spaces and student activities at many villages. Each village has its own room types, facilities and connection to campus, so explore the properties for your university.",
  },
  'nexity-studea': {
    introduction: "The accommodation centres on private living spaces, with services and shared facilities that vary by residence. Explore each property to understand the apartment, location and facilities available.",
  },
  'strategic-housing-group': {
    introduction: "The group is associated with student living brands including The Myriad. Individual residences have their own identity, location and room choices, so explore the relevant property for the details of your stay.",
  },
  'the-myriad': {
    introduction: "The Myriad Dubai is in Dubai International Academic City, while The Myriad Muscat serves students in Oman. Each residence has its own room arrangements, facilities and eligibility requirements.",
  },
  'university-of-malta': {
    introduction: "Accommodation needs depend on where your course is taught and how you plan to travel. Explore the homes listed on HearthAway to find a location and living arrangement that works for your studies.",
  },
  'pfp-students': {
    introduction: "Its residences offer different room styles and shared facilities depending on the property. Explore each building to see how its location and accommodation fit your university life.",
  },
  'esaw': {
    introduction: "The provider focuses on supported student living, with services such as housekeeping and transport offered for its Dubai accommodation. Facilities, room arrangements and services can vary, so check the details of the specific listing.",
  },
  'endsleigh-park': {
    introduction: "The property combines bedrooms with shared facilities and offers different lengths of stay. Explore its room options to find the arrangement that fits your time in Hull.",
  },
  'eos-residence': {
    introduction: "The residence provides a student-focused setting for people studying in the area. Explore the individual accommodation details to understand the room layout, facilities and location.",
  },
  'ksk-homes': {
    introduction: "The residence brings student rooms together with shared spaces for daily life and socialising. Room occupancy and facilities differ by option, so explore the property to find the right arrangement.",
  },
  'misu-housing': {
    introduction: "The accommodation provides a more independent alternative to a traditional student hall. Each home has its own layout, location and terms, making it useful to compare the individual options.",
  },
  'lota-heights': {
    introduction: "The property offers private living space alongside facilities for everyday student life. Explore the available apartments to compare their layout and the journey to your campus.",
  },
  'vivo-living': {
    introduction: "The accommodation and facilities vary between locations. Explore the individual residences to compare their rooms, shared spaces and connections to your university.",
  },
  'acomodo': {
    introduction: "The homes vary in size and living arrangements, from individual rooms to shared properties. Explore the listings for each city to see the accommodation and furnishings available.",
  },
  'michel-student-hostel': {
    introduction: "Hostel arrangements can include shared bedrooms and common spaces, with the exact setup depending on the property. Explore the individual listing for the room and facilities offered.",
  },
  'the-haven-student-living': {
    introduction: "The accommodation is designed around student life, with furnished living space and shared facilities. Explore the property to compare its rooms and find a location that suits your course.",
  },
  stacey: {
    heading: 'STACEY coliving in Germany',
    pageTitle: 'STACEY Coliving in Germany',
    anchor: 'stacey',
    introduction: "The homes cater to different lengths of stay and offer a way to live alongside other residents. Each location has its own room layouts and facilities, so explore the homes that suit your city and plans.",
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
    introduction: "The Vita Student experience focuses on services and community as well as the room itself. The accommodation and facilities vary between buildings, from studios to shared apartments, so explore the property that suits your city and course.",
    checks: [
      'Compare the room layout, kitchen and bathroom arrangements, and accessibility features for your preferred room.',
      'Confirm the academic year, tenancy length, total price, payment dates, deposit and cancellation terms.',
      'Check which bills, cleaning, meals and facilities are included at the property you choose.',
    ],
    enquiry: 'Ask HearthAway about a Vita Student room',
  },
  'leevin-stay': {
    introduction: "Its student houses bring residents together in shared homes, while room arrangements vary by property. Explore each location to compare private and shared options and find a place that fits your stay.",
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
