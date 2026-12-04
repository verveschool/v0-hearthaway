type Area = { title: string; text: string; source: string; sourceLabel: string }
type Guide = { areas: Area[]; budget: string; travel: Area }

// Sources are university or public transport resources, not accommodation competitors.
export const researchedCityGuides: Record<string, Guide> = {
  sydney: {
    areas: [
      { title: 'Camperdown and Darlington', text: 'The University of Sydney has its main campus in Camperdown and Darlington. The best transport route depends on the building you need to reach.', source: 'https://www.sydney.edu.au/about-us/campuses/getting-to-campus.html', sourceLabel: 'University of Sydney campus travel' },
      { title: 'Around Redfern station', text: 'Redfern station is within walking distance of the Camperdown and Darlington campus. Check the route from your address and the walk from the station to your teaching building.', source: 'https://www.sydney.edu.au/about-us/campuses/getting-to-campus.html', sourceLabel: 'University of Sydney campus directions' },
    ],
    travel: { title: 'Getting to Camperdown and Darlington', text: 'The university publishes routes to its main campus and a shuttle timetable. Check the stop, timetable and your walk to the teaching building.', source: 'https://www.sydney.edu.au/about-us/campuses/getting-to-campus.html', sourceLabel: 'University of Sydney travel information' },
    budget: 'Compare the full tenancy, deposit and utilities, then include travel and everyday costs in your budget.',
  },
  melbourne: {
    areas: [
      { title: 'Parkville', text: 'The University of Melbourne has a Parkville campus. Check the location of your classes and compare the journey from each address.', source: 'https://about.unimelb.edu.au/campus-locations/parkville-campus', sourceLabel: 'University of Melbourne Parkville campus' },
      { title: 'Southbank', text: 'The University of Melbourne also has a separate Southbank campus. If your course is based there, compare the route to Southbank before choosing a room near Parkville.', source: 'https://www.unimelb.edu.au/contact', sourceLabel: 'University of Melbourne campus maps' },
    ],
    travel: { title: 'Getting to campus', text: 'The University of Melbourne points students to the public transport journey planner for tram, train and bus connections to its campuses.', source: 'https://about.unimelb.edu.au/news-resources/campus-services-and-facilities/transport-and-parking', sourceLabel: 'University of Melbourne transport guide' },
    budget: 'Check the tenancy length, deposit and included utilities, and compare transport costs for the campus you will attend.',
  },
  brisbane: {
    areas: [
      { title: 'St Lucia', text: 'The University of Queensland’s St Lucia campus has bus stops and a ferry terminal. Check the complete route from the property to your teaching building.', source: 'https://about.uq.edu.au/campuses-facilities/parking-transport-and-maps/public-transport', sourceLabel: 'University of Queensland campus transport' },
      { title: 'City centre and other campuses', text: 'A central address may involve a regular journey to campus. UQ also has Herston and Dutton Park campuses, so plan for the location you will actually attend.', source: 'https://about.uq.edu.au/campuses-facilities/parking-transport-and-maps/public-transport', sourceLabel: 'University of Queensland transport options' },
    ],
    travel: { title: 'Getting to campus', text: 'St Lucia has bus stops and a ferry terminal, but no train station on campus. A train journey may need a bus connection.', source: 'https://about.uq.edu.au/campuses-facilities/parking-transport-and-maps/public-transport', sourceLabel: 'University of Queensland transport guide' },
    budget: 'Compare rent across the full agreement, deposit and bills, as well as the cost of your regular campus journey.',
  },
  birmingham: {
    areas: [
      { title: 'Selly Oak and Edgbaston', text: 'The University of Birmingham has campuses in Selly Oak and Edgbaston. Check which campus and teaching building you will use before comparing addresses.', source: 'https://www.birmingham.ac.uk/contact/app-store/campus-map', sourceLabel: 'University of Birmingham campus map' },
      { title: 'Around the University station', text: 'The University station serves the Edgbaston campus. Compare the walk to the station and the full train journey from each property.', source: 'https://intranet.birmingham.ac.uk/student/travelling-to-campus/travelling-by-train.aspx', sourceLabel: 'University of Birmingham train travel' },
    ],
    travel: { title: 'Getting to campus', text: 'University station serves the Edgbaston campus. Check whether your route requires a change and how far your teaching building is from the station.', source: 'https://intranet.birmingham.ac.uk/student/travelling-to-campus/travelling-by-train.aspx', sourceLabel: 'University of Birmingham train information' },
    budget: 'Compare the rent for the full contract with bills, deposit and travel. A room farther from campus may have a different commute and transport cost.',
  },
  leeds: {
    areas: [
      { title: 'Campus area and city centre', text: 'The University of Leeds main entrance is on Woodhouse Lane. Use its campus map to check the location of your teaching building when comparing properties.', source: 'https://www.leeds.ac.uk/about/doc/find-us', sourceLabel: 'University of Leeds campus map' },
      { title: 'City and Headingley campuses', text: 'Leeds Beckett has separate City and Headingley campuses. Check which campus you will attend and compare your journey from each address before choosing.', source: 'https://www.leedsbeckett.ac.uk/our-university/our-campuses/getting-to-our-campuses/', sourceLabel: 'Leeds Beckett campus directions' },
    ],
    travel: { title: 'Getting to campus', text: 'Compare routes to your own teaching building and check train and bus connections at your usual travel times.', source: 'https://www.leeds.ac.uk/about/doc/find-us', sourceLabel: 'University of Leeds travel directions' },
    budget: 'Compare the full tenancy cost, included utilities and deposit, then add the cost of the route to your campus.',
  },
  liverpool: {
    areas: [
      { title: 'City centre and university campus', text: 'Liverpool John Moores University has City and Mount Pleasant campuses in the city centre. Check which teaching building you will use before comparing addresses.', source: 'https://www.ljmu.ac.uk/study/visit-us/directions', sourceLabel: 'Liverpool John Moores campus directions' },
      { title: 'Knowledge Quarter', text: 'The University of Liverpool’s main campus is in the Knowledge Quarter in the city centre. Use the campus map to compare a property’s route to your teaching building.', source: 'https://www.liverpool.ac.uk/about/our-campus/campuses/', sourceLabel: 'University of Liverpool campus locations' },
    ],
    travel: { title: 'Getting to campus', text: 'Check the route to your own campus and compare bus and rail options using the local journey planner, including the walk at each end.', source: 'https://www.merseytravel.gov.uk/help-and-support/local-travel-information/', sourceLabel: 'Merseytravel journey-planning information' },
    budget: 'Compare the total rent over your tenancy, deposit and included bills, and allow for travel if you choose a property outside the centre.',
  },
}
