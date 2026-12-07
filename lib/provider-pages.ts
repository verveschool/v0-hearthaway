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
    introduction: 'On HearthAway you can explore Atlas House in Exeter, Hollingbury House in Brighton and St Leonard’s House in Lancaster, alongside individual rooms from UK Student Houses. For a studio, compare the layout and tenancy dates. For a room in a shared house, check how many people share the kitchen and bathroom and whether the weekly rent includes bills.',
  },
  'amber-student': {
    introduction: 'Two rooms in the same city can come from different operators. Check who manages each building and compare the full cost for the dates you need.',
  },
  'study-inn': {
    introduction: 'If housekeeping matters to you, check how often your room is cleaned and whether the kitchen is included. Look at the floor plan to see which spaces you would share.',
  },
  'neon-wood': {
    introduction: 'Look at the building name as well as the city when comparing Neon Wood and Tannhaus. Check the apartment layout, what furniture comes with it and the route to your teaching campus.',
  },
  'the-social-hub': {
    introduction: 'For a semester stay, compare the dates and total cost of the student arrangement. Check which shared spaces you can use for cooking, studying and laundry during your stay.',
  },
  'autumn-rooms': {
    introduction: 'If you are moving for a course or placement, start with its end date. Check that the minimum rental period fits and ask who else shares the home.',
  },
  'housing-anywhere': {
    introduction: 'Decide whether you need a private bedroom or a whole apartment. Compare the amount due before moving in, including any deposit or fees, alongside the monthly rent.',
  },
  'uniplaces': {
    introduction: 'For a shared home, check which photos show your bedroom and which show communal areas. For an entire apartment, confirm how many people the agreement covers.',
  },
  'studapart': {
    introduction: 'If you are searching through a university housing portal, check which documents the landlord or residence needs. Ask whether a guarantor is required before choosing a move-in date.',
  },
  'scraye': {
    introduction: 'In London, compare the journey from the front door to your teaching campus at the time of your first class. When looking at flats with several bedrooms, check whether the quoted rent covers the whole flat.',
  },
  'iglu': {
    introduction: 'A room in a shared apartment and a studio can offer quite different day-to-day routines. Compare kitchen access, bathroom arrangements and how many flatmates you would live with.',
  },
  'cloud-student-homes': {
    introduction: 'An en-suite bedroom gives you a private bathroom, but the kitchen may be shared. If you want your own cooking space too, check the studio floor plan before choosing a tenancy.',
  },
  'campus-living-villages': {
    introduction: 'Match the village address to the campus where your course is taught. If you teach or study through the summer, check whether the agreement covers the weeks after exams.',
  },
  'nexity-studea': {
    introduction: 'For a furnished apartment, ask what is already in the kitchenette and what bedding you need to bring. Check which utilities are included when comparing monthly costs.',
  },
  'strategic-housing-group': {
    introduction: 'Start with the individual residence and its address. The room agreement is where to check who manages the building, what facilities residents can use and which charges are included.',
  },
  'the-myriad': {
    introduction: 'In Dubai, compare your route to campus with your class timetable. If you plan to share a bedroom, check how much storage each resident gets and whether the quoted price is per person.',
  },
  'university-of-malta': {
    introduction: 'Use the building where your classes meet as the destination when comparing journeys. For a placement or a single semester, check that the rental dates cover your first and last teaching days.',
  },
  'pfp-students': {
    introduction: 'Start with the campus you attend, then compare residences in that city. Look at the shared kitchen and laundry arrangements as well as the bedroom when weighing up two rooms.',
  },
  'esaw': {
    introduction: 'If you expect to use a shuttle, ask whether it serves your campus and when the last return runs. Include transport in your budget when comparing the residence with a room closer to class.',
  },
  'endsleigh-park': {
    introduction: 'For a stay near the University of Hull, compare the cost for your exact dates. If you plan to cook regularly, check which kitchen facilities come with the room.',
  },
  'eos-residence': {
    introduction: 'If you are studying at IMU, check the journey to the campus or placement site you will attend. Ask which furnishings are in the bedroom and which facilities are shared.',
  },
  'ksk-homes': {
    introduction: 'Compare the bedroom occupancy and desk space first. For a shared room, confirm whether you reserve one bed or the entire room and how the price is quoted.',
  },
  'misu-housing': {
    introduction: 'For a Wembley Park flat, check the door-to-door journey to your university, including the walk to the station. If you are moving with friends, confirm the total flat rent and permitted occupancy.',
  },
  'lota-heights': {
    introduction: 'For an apartment in Coventry, compare the walk to your teaching building with the route to the city centre. Check the furniture inventory before deciding what to bring.',
  },
  'vivo-living': {
    introduction: 'Check what proof of enrolment the residence accepts, especially if you are still waiting for final course documents. Match the tenancy dates to your course calendar.',
  },
  'acomodo': {
    introduction: 'When comparing furnished homes, check what is provided in the kitchen as well as the bedroom. If you are moving with a friend, ask whether both rooms can be reserved for the same dates.',
  },
  'michel-student-hostel': {
    introduction: 'For a hostel stay, ask whether a reservation is for one bed or a whole bedroom. Check access to cooking and laundry facilities if you plan to stay for a full term.',
  },
  'the-haven-student-living': {
    introduction: 'For classes at University College Cork, compare the route to your department. Check whether the tenancy covers exam weeks and any time you plan to spend in Cork over the summer.',
  },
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
