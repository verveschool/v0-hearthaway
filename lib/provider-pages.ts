export type ProviderGuide = {
  heading?: string
  pageTitle?: string
  anchor?: string
  introduction: readonly [string, string]
  checks?: string[]
  enquiry?: string
}

export const providerGuides: Partial<Record<string, ProviderGuide>> = {
  'live-comfy': {
    heading: 'Live Comfy student accommodation',
    pageTitle: 'Live Comfy student accommodation in Australia',
    introduction: [
      "Live Comfy manages shared homes where you can rent a private bedroom without taking on a whole apartment. Two rooms at the same address can have different rents and move-in dates, and you can choose between a shared bathroom, a private bathroom and an en suite where available.",
      "On HearthAway, you’ll find Live Comfy rooms in Melbourne, Sydney, Canberra, Adelaide and Perth. Melbourne has the widest selection, including homes on Sutherland Street and near the Docklands waterfront. Minimum stays vary by room, from a month to a full year.",
    ],
    checks: [
      'Confirm which bedroom is available and ask for photos of that room.',
      'Check whether the bathroom is shared, private or en suite.',
      'Confirm the minimum stay, weekly rent and which bills are included.',
    ],
  },
  'homes-for-students': {
    introduction: [
      "Homes for Students manages both purpose-built student residences and shared houses. That gives students a choice between a room in a residential neighbourhood and a building with on-site facilities and a larger student community.",
      "Its portfolio spans the UK and Ireland. HearthAway carries UK listings in cities such as Exeter, Brighton, Lancaster, Derby, Lincoln and Liverpool.",
    ],
  },
  'amber-student': {
    introduction: [
      "Amber is a booking marketplace built around student housing. It brings listings from different operators into one search, so you can compare a room in a shared flat with a studio or a room in a managed residence.",
      "Its search spans university cities in the UK, Ireland, continental Europe, Australia and North America.",
    ],
  },
  'study-inn': {
    introduction: [
      "Study Inn runs furnished student residences with a service model that includes housekeeping. Its buildings combine private rooms and studios with places to study, exercise or spend time with other residents, depending on the site.",
      "Study Inn operates in English university cities including Birmingham, Leeds and Nottingham.",
    ],
  },
  'neon-wood': {
    introduction: [
      "Neon Wood offers furnished student apartments for people who want their own space alongside common areas. The HearthAway collection also includes Tannhaus, a separate brand with furnished apartments.",
      "The collection is centred on Berlin, Germany, where the buildings are spread across different neighbourhoods.",
    ],
  },
  'the-social-hub': {
    introduction: [
      "The Social Hub puts student stays, hotel rooms and coworking under one roof. Students have their own furnished space alongside shared areas used by other residents, travellers and local members.",
      "Its hubs are in European cities including Amsterdam, Berlin, Barcelona and Florence.",
    ],
  },
  'autumn-rooms': {
    introduction: [
      "Autumn Rooms helps international students and working professionals arrange furnished housing when they move abroad. Its listings include rooms in shared homes as well as whole properties.",
      "Its rental catalogue includes homes in the UK, Ireland and Germany, with listings in places such as London, Dublin and Berlin.",
    ],
  },
  'housing-anywhere': {
    introduction: [
      "HousingAnywhere connects renters with landlords and property managers for medium and longer stays. Its mix of private bedrooms, studios and whole apartments is geared towards people arranging a move remotely.",
      "The marketplace operates internationally, with a strong presence in European cities such as Amsterdam, Berlin and Barcelona.",
    ],
  },
  'uniplaces': {
    introduction: [
      "Uniplaces is a rental marketplace built around booking a furnished home before you arrive. It brings together private rooms, studios and whole flats from different landlords, including options for students spending a semester abroad.",
      "Its European network includes Lisbon, Porto, Madrid, Barcelona and other university cities.",
    ],
  },
  'studapart': {
    introduction: [
      "Studapart connects students with landlords, residence operators and other housing providers. It also runs housing portals for partner institutions, so some students first encounter it through their school or university.",
      "Its catalogue is centred on France, with options in Paris and university cities such as Lyon and Bordeaux.",
    ],
  },
  'scraye': {
    introduction: [
      "Scraye is a private rental platform that brings together homes offered by landlords and agents. Its mix of flats and houses makes it an option for students who want an entire home or are planning to rent together as a group.",
      "The Scraye properties on HearthAway are in London and cover multiple neighbourhoods across the city.",
    ],
  },
  'iglu': {
    introduction: [
      "Iglu runs Australian student residences where furnished studios and bedrooms in shared apartments sit alongside dedicated study and social spaces. Its buildings suit students who want the independence of a private room with a student community close by.",
      "Iglu operates in Sydney, Melbourne and Brisbane, with properties in different neighbourhoods and close to transport.",
    ],
  },
  'cloud-student-homes': {
    introduction: [
      "Cloud Student Homes runs purpose-built student residences with options ranging from en-suite bedrooms in shared flats to self-contained studios. The choice is useful if you want your own bathroom and are deciding whether to share a kitchen.",
      "Its portfolio covers UK university towns and cities, including locations outside the largest student markets.",
    ],
  },
  'campus-living-villages': {
    introduction: [
      "Campus Living Villages works with universities to run student villages on or near campus. Many villages pair rooms in shared flats or private studios with communal spaces and resident activities.",
      "HearthAway carries its UK and Australian villages, from Bournemouth, London and Salford to Sydney, Melbourne and Perth.",
    ],
  },
  'nexity-studea': {
    heading: 'Nexity Studéa student accommodation in France',
    pageTitle: 'Nexity Studéa student residences in France',
    introduction: [
      "Nexity Studéa offers furnished student apartments in French university cities, including Paris, Lyon and Toulouse. Two studios in the same residence can have different floor areas, rents and move-in dates.",
      "Start with the date you need the keys. If a flat is occupied until a particular date, ask when you can move in. Compare the monthly rent and the amount you’ll need upfront for the deposit and application fee.",
    ],
    checks: [
      'Which charges does the monthly rent cover?',
      'Do the photos show the specific apartment or another flat in the residence?',
      'What documents and guarantor details do you need to apply?',
    ],
  },
  'strategic-housing-group': {
    introduction: [
      "Strategic Housing Group develops and operates residential communities, including student accommodation under The Myriad brand. Its developments bring rooms, study space and shared facilities together within the same residence.",
      "The group is based in Dubai. Its Myriad student residences include sites in Dubai, UAE, and Muscat, Oman.",
    ],
  },
  'the-myriad': {
    introduction: [
      "The Myriad runs purpose-built student residences that combine private or shared bedrooms with spaces for studying, exercising and meeting other residents. The room mix and facilities are specific to each building.",
      "The Myriad Dubai is in Dubai International Academic City in the UAE. The Myriad Muscat serves students in Muscat, Oman.",
    ],
  },
  'university-of-malta': {
    heading: 'Campus Hub at the University of Malta',
    pageTitle: 'Campus Hub student accommodation in Msida, Malta',
    introduction: [
      "Campus Hub is on the University of Malta’s Msida campus. You can choose a single room, share a twin room or have your own kitchen and bathroom in a studio.",
      "Check the dates before comparing prices. The academic year and semester rates cover fixed periods. If you arrive late or leave early, ask for a quote for your exact stay, including the booking fee and any summer supplement.",
    ],
    checks: [
      'Is the quote for one bed or the whole room?',
      'Will you share the bathroom or kitchen, and with how many people?',
      'How much is due when you book, and when is the damage deposit returned?',
    ],
  },
  'pfp-students': {
    introduction: [
      "PfP Students manages purpose-built residences and university accommodation. Its portfolio ranges from studios and en-suite rooms to university-allocated halls, where the institution can set eligibility and handle applications.",
      "Its UK residences cover Cambridge, Colchester, Egham, Glasgow, Norwich and Sheffield. The Colchester halls are applied for through the University of Essex, and All Saints Green in Norwich is reserved for Norwich University of the Arts students.",
    ],
  },
  'esaw': {
    introduction: [
      "ESAW offers furnished student accommodation with private and shared options. It also offers practical move-in support through services such as housekeeping and transport to education districts.",
      "ESAW is based at Al Khail Gate in Al Quoz, Dubai. Its transport serves Dubai Knowledge Park and Dubai International Academic City.",
    ],
  },
  'endsleigh-park': {
    introduction: [
      "Endsleigh Park is a single property that welcomes students and other guests. It offers bedrooms with shared facilities and can suit students looking for a base for a shorter period as well as those arranging a longer stay.",
      "The property is in Hull, England, close to the University of Hull.",
    ],
  },
  'eos-residence': {
    introduction: [
      "EOS Residence provides housing for students at IMU University. IMU works with EOS to help students find accommodation around their campus.",
      "Its accommodation serves students in Bukit Jalil, Kuala Lumpur, where IMU has its main campus.",
    ],
  },
  'ksk-homes': {
    introduction: [
      "KSK Homes offers furnished single and twin rooms in a purpose-built student residence. Shared study rooms, lounges, a gym and a pool give residents space beyond their bedrooms.",
      "The residence is in Dubai International Academic City, within walking distance of the University of Birmingham Dubai campus.",
    ],
  },
  'misu-housing': {
    introduction: [
      "Misu Housing offers furnished studios and apartments for students who prefer an independent rental. The homes are organised around private living space instead of a bedroom within a traditional hall.",
      "Its London portfolio includes Wembley Park in the northwest of the city.",
    ],
  },
  'lota-heights': {
    introduction: [
      "Lota Heights offers furnished student apartments for people who want a self-contained place for their studies. The setup is centred on independent living, with each apartment serving as a private base.",
      "The property is in Coventry, England, close to the city centre and Coventry University.",
    ],
  },
  'vivo-living': {
    introduction: [
      "Vivo Living offers furnished studios and en-suite rooms in shared student apartments. Some residences offer shorter contracts that can suit a term, placement or language course.",
      "Its English portfolio includes residences in Newcastle, Liverpool, Lancaster and Bradford.",
    ],
  },
  'acomodo': {
    introduction: [
      "Acomodo furnishes and manages rental homes for students and other renters. Its options include individual rooms in shared properties, with day-to-day living organised around a house or flat.",
      "Its accommodation spans Dublin and Limerick in Ireland and London in the UK.",
    ],
  },
  'michel-student-hostel': {
    introduction: [
      "Michel Student Hostel offers student accommodation in a hostel setting, with bedrooms and common facilities arranged for communal living.",
      "HearthAway has yet to confirm the locations covered by Michel Student Hostel.",
    ],
  },
  'the-haven-student-living': {
    introduction: [
      "The Haven Student Living offers furnished accommodation for students who want a base close to their university. Its student residence combines private living space with shared facilities.",
      "The Haven is in Cork, Ireland, close to University College Cork.",
    ],
  },
  stacey: {
    heading: 'STACEY coliving in Germany',
    pageTitle: 'STACEY Coliving in Germany',
    anchor: 'stacey',
    introduction: [
      "STACEY offers furnished rooms and suites in shared homes, with private bedrooms and common areas for cooking and spending time with housemates. The homes cater to different lengths of stay.",
      "Its German homes include locations in Berlin, Hamburg and Vallendar, with several neighbourhoods to choose from in Berlin and Hamburg.",
    ],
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
    introduction: [
      "Vita Student runs furnished student residences that pair private living space with an active building community. At many properties, shared study areas and gyms sit alongside services such as weekday breakfast and housekeeping.",
      "Vita Student operates in the UK and Spain, with residences in cities including Manchester, Leeds and Barcelona.",
    ],
    checks: [
      'Compare the room layout, kitchen and bathroom arrangements, and accessibility features for your preferred room.',
      'Confirm the academic year, tenancy length, total price, payment dates, deposit and cancellation terms.',
      'Check which bills, cleaning, meals and facilities are included at the property you choose.',
    ],
    enquiry: 'Ask HearthAway about a Vita Student room',
  },
  'leevin-stay': {
    introduction: [
      "Leevin Stay offers furnished student housing in shared homes. Room options vary by house and include private bedrooms and shared rooms. The wider Leevin collection also offers hostel and guest-house stays.",
      "Its student homes are in Dublin, Cork and Limerick, Ireland.",
    ],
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
