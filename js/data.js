export const TRIP_META = {
  title: 'Spain Road Trip 2027',
  subtitle: 'Sydney ⇄ Barcelona · Coast, Andalusia & High-Speed Rail',
  departureDate: '2027-09-01',
  returnDate: '2027-09-30',
  groundNights: 28,
  originAirport: 'SYD',
  destinationAirport: 'BCN',
  flightTargetAud: 1800,
  flightMaxBudgetAud: 2000,
  eurPerAud: 0.601, // ~1 EUR = 1.6639 AUD
  audPerEur: 1.6639,
  rentalDays: 15,
  rentalPickup: '2027-09-04',
  rentalDropoff: '2027-09-19',
  googleSheetUrl: 'https://docs.google.com/spreadsheets/d/1AMnTbYpZkblPZC9fKxHY_-bv4TWY6igIG9-FlE0HOCo/edit',
  alhambraUrl: 'https://tickets.alhambra-patronato.es/en/'
};

export const STOPS = [
  {
    id: 'bcn-1',
    order: 1,
    name: 'Barcelona',
    shortName: 'Barcelona (Start)',
    region: 'Catalonia',
    dates: 'Sept 2–4',
    checkIn: '2027-09-02',
    checkOut: '2027-09-04',
    nights: 2,
    leg: 'arrival',
    transportLabel: 'Flight from Sydney',
    travelTime: 'Land Sept 2 morning',
    distanceKm: 0,
    coords: [41.3874, 2.1686],
    isFamily: true,
    familyNote: 'Staying with brother & niece',
    estCostAud: 0,
    parking: 'none',
    parkingNote: 'No car yet — pick up rental morning of Sept 4.',
    highlights: [
      'Recover from Sydney flight & catch up with brother and niece',
      'Easy neighborhood walks & tapas before hitting the coast',
      'Pick up 15-day compact rental car morning of Sept 4'
    ],
    detours: [],
    festival: null
  },
  {
    id: 'peniscola',
    order: 2,
    name: 'Peñíscola',
    shortName: 'Peñíscola',
    region: 'Valencian Community',
    dates: 'Sept 4–5',
    checkIn: '2027-09-04',
    checkOut: '2027-09-05',
    nights: 1,
    leg: 'road',
    transportLabel: 'Car Day 1 · Coastal drive',
    travelTime: '~2h 45m driving (+ stops)',
    distanceKm: 225,
    coords: [40.3586, 0.4067],
    isFamily: false,
    estCostAud: 185,
    parking: 'recommended',
    parkingNote: 'Keep luggage completely hidden in boot during Sitges & Tarragona stops.',
    highlights: [
      'Castillo de Peñíscola (Templar castle & Game of Thrones Meereen)',
      'Whitewashed walled old town perched over the Mediterranean',
      'Evening stroll along Playa Norte'
    ],
    detours: [
      { name: 'Sitges', coords: [41.2372, 1.8059], note: 'Quick coastal coffee stop south of Barcelona' },
      { name: 'Tarragona', coords: [41.1147, 1.2587], note: 'Seaside Roman Amphitheater (Amfiteatre de Tarragona)' }
    ],
    festival: null
  },
  {
    id: 'alicante',
    order: 3,
    name: 'Alicante',
    shortName: 'Alicante',
    region: 'Costa Blanca',
    dates: 'Sept 5–9',
    checkIn: '2027-09-05',
    checkOut: '2027-09-09',
    nights: 4,
    leg: 'road',
    transportLabel: 'Car Days 2–5 · Costa Blanca',
    travelTime: '~3h 15m via coast',
    distanceKm: 280,
    coords: [38.3452, -0.481],
    isFamily: true,
    familyNote: 'Staying with grandad & uncle',
    estCostAud: 0,
    parking: 'easy',
    parkingNote: 'Easy access; Castell de Santa Bàrbara also has straightforward parking.',
    highlights: [
      '4 relaxed nights with grandad and uncle',
      'Explanada de España & Castell de Santa Bàrbara',
      '45-min trip to Villena for Moros y Cristianos festival'
    ],
    detours: [
      { name: 'Altea', coords: [38.5989, -0.0514], note: 'Blue-domed whitewashed hillside town' },
      { name: 'Villajoyosa', coords: [38.5077, -0.2335], note: 'Colorful painted fisherman houses along the beach' }
    ],
    festival: {
      name: 'Moros y Cristianos (Villena)',
      dates: 'Sept 4–9, 2027',
      note: '45 min inland from Alicante — massive parades, music & fireworks.'
    }
  },
  {
    id: 'sanjose',
    order: 4,
    name: 'San José (Cabo de Gata)',
    shortName: 'Cabo de Gata',
    region: 'Almería',
    dates: 'Sept 9–11',
    checkIn: '2027-09-09',
    checkOut: '2027-09-11',
    nights: 2,
    leg: 'road',
    transportLabel: 'Car Days 6–7 · Volcanic Coast',
    travelTime: '~3h 10m',
    distanceKm: 295,
    coords: [36.7604, -2.1095],
    isFamily: false,
    estCostAud: 390,
    parking: 'needed',
    parkingNote: 'Book hotel with parking; small coastal village with limited street spaces.',
    highlights: [
      'Playa de los Genoveses & Playa de Mónsul (volcanic dunes, Indiana Jones filming spot)',
      'Arrecife de las Sirenas (Mermaid Reef) & Cabo de Gata lighthouse',
      'Warm ~24°C September water with post-summer quiet'
    ],
    detours: [
      { name: 'Playa de los Muertos', coords: [36.9539, -1.8989], note: 'Dramatic cliffside cove near Carboneras on the drive down' }
    ],
    festival: null
  },
  {
    id: 'granada',
    order: 5,
    name: 'Granada',
    shortName: 'Granada',
    region: 'Andalusia',
    dates: 'Sept 11–14',
    checkIn: '2027-09-11',
    checkOut: '2027-09-14',
    nights: 3,
    leg: 'road',
    transportLabel: 'Car Days 8–10 · Desert to Sierra',
    travelTime: '~2h 30m (+ detours)',
    distanceKm: 195,
    coords: [37.1773, -3.5986],
    isFamily: false,
    estCostAud: 630,
    parking: 'essential',
    parkingNote: 'ESSENTIAL: Historic center has strict camera-enforced Low Emission & resident zones. Book hotel with garage.',
    highlights: [
      'Full day at the Alhambra & Generalife (Alhambra General €22.27, pre-book 9:30–10:30 AM Nasrid slot, bring passport)',
      'Albaicín winding lanes, Sacromonte & Mirador de San Nicolás sunset',
      'Granada complimentary tapas culture & Cathedral quarter'
    ],
    detours: [
      { name: 'Tabernas Desert', coords: [37.0226, -2.4446], note: 'Europe’s only desert — classic spaghetti western landscape' },
      { name: 'Guadix', coords: [37.3016, -3.1367], note: 'Troglodyte cave dwellings & Cueva Museo' }
    ],
    festival: null
  },
  {
    id: 'malaga',
    order: 6,
    name: 'Málaga',
    shortName: 'Málaga',
    region: 'Costa del Sol',
    dates: 'Sept 14–16',
    checkIn: '2027-09-14',
    checkOut: '2027-09-16',
    nights: 2,
    leg: 'road',
    transportLabel: 'Car Days 11–12 · Coast via Nerja',
    travelTime: '~1h 55m total via Nerja',
    distanceKm: 150,
    coords: [36.7213, -4.4214],
    isFamily: false,
    estCostAud: 490,
    parking: 'essential',
    parkingNote: 'ESSENTIAL: Active Low Emission Zone (ZBE). Park once in hotel garage and enjoy Sept 15 car-free.',
    highlights: [
      'Car-free full day (Sept 15): Alcazaba fortress & Roman Theatre',
      'Castillo de Gibralfaro sunset views & Picasso Museum',
      'Evening tapas crawl & coastal promenade (55 km closer to Gibraltar than Nerja)'
    ],
    detours: [
      { name: 'Nerja', coords: [36.7469, -3.8758], note: 'Nerja Caves & Balcón de Europa (~1h 10m from Granada)' },
      { name: 'Frigiliana', coords: [36.7913, -3.8953], note: 'Optional 15-min hillside white-village detour above Nerja' }
    ],
    festival: null
  },
  {
    id: 'cadiz',
    order: 7,
    name: 'Cádiz',
    shortName: 'Cádiz',
    region: 'Costa de la Luz',
    dates: 'Sept 16–18',
    checkIn: '2027-09-16',
    checkOut: '2027-09-18',
    nights: 2,
    leg: 'road',
    transportLabel: 'Car Days 13–14 · Via Gibraltar',
    travelTime: '~3h 15m split around Gibraltar',
    distanceKm: 255,
    coords: [36.5271, -6.2886],
    isFamily: false,
    estCostAud: 475,
    parking: 'essential',
    parkingNote: 'ESSENTIAL: Narrow walled peninsula with LEZ. Reserve hotel/garage parking near edge of old town.',
    highlights: [
      'Gibraltar pedestrian day trip (4–6 hrs): park in La Línea (Parking Santa Bárbara), walk across runway — carry passport',
      'Ancient Atlantic walled old town & La Caleta beach',
      'Fresh fried seafood & sherry bars around Plaza de las Flores'
    ],
    detours: [
      { name: 'Gibraltar (park in La Línea)', coords: [36.156, -5.349], note: 'Do NOT drive Spanish rental across border; walk in from La Línea' },
      { name: 'Tarifa', coords: [36.0143, -5.6044], note: 'Optional brief stop where the Med meets the Atlantic' }
    ],
    festival: null
  },
  {
    id: 'ronda',
    order: 8,
    name: 'Ronda',
    shortName: 'Ronda',
    region: 'Serranía de Ronda',
    dates: 'Sept 18–19',
    checkIn: '2027-09-18',
    checkOut: '2027-09-19',
    nights: 1,
    leg: 'road',
    transportLabel: 'Car Day 15 · Pueblos Blancos',
    travelTime: '~2h 15m (+ scenic villages)',
    distanceKm: 155,
    coords: [36.7462, -5.1612],
    isFamily: false,
    estCostAud: 250,
    parking: 'needed',
    parkingNote: 'Book hotel with parking; historic clifftop center has tight alleys.',
    highlights: [
      'Iconic Puente Nuevo & El Tajo gorge at golden hour',
      'Quiet morning walk before day-tripper tour buses roll in',
      'Scenic mountain drive through Sierra de Grazalema'
    ],
    detours: [
      { name: 'Arcos de la Frontera', coords: [36.7507, -5.8069], note: 'Dramatic clifftop pueblo blanco en route' },
      { name: 'Zahara de la Sierra', coords: [36.8406, -5.3908], note: 'Turquoise reservoir & hillside castle in Grazalema' }
    ],
    festival: null
  },
  {
    id: 'seville',
    order: 9,
    name: 'Seville',
    shortName: 'Seville (Drop Car)',
    region: 'Andalusia',
    dates: 'Sept 19–22',
    checkIn: '2027-09-19',
    checkOut: '2027-09-22',
    nights: 3,
    leg: 'road',
    transportLabel: 'Car Return Sept 19 → On Foot',
    travelTime: '~2h (+ Setenil & Olvera)',
    distanceKm: 145,
    coords: [37.3891, -5.9845],
    isFamily: false,
    estCostAud: 720,
    parking: 'none',
    parkingNote: 'Drop rental car immediately on arrival Sept 19 (15 days complete, full-to-full petrol).',
    highlights: [
      'Real Alcázar palace & gardens + Seville Cathedral / Giralda',
      'Plaza de España & Barrio Santa Cruz',
      'Triana tapas, local football bars & sunset along the Guadalquivir'
    ],
    detours: [
      { name: 'Setenil de las Bodegas', coords: [36.8639, -5.1811], note: 'Houses built directly beneath overhanging rock cliffs' },
      { name: 'Olvera', coords: [36.9355, -5.2683], note: 'White hill town crowned by church & castle' }
    ],
    festival: null
  },
  {
    id: 'cordoba',
    order: 10,
    name: 'Córdoba',
    shortName: 'Córdoba',
    region: 'Andalusia',
    dates: 'Sept 22–24',
    checkIn: '2027-09-22',
    checkOut: '2027-09-24',
    nights: 2,
    leg: 'rail',
    transportLabel: 'High-Speed Train · 45 min',
    travelTime: '45 min AVE / iryo',
    distanceKm: 140,
    coords: [37.8882, -4.7794],
    isFamily: false,
    estCostAud: 380,
    parking: 'none',
    parkingNote: 'Car-free rail leg — station is a short taxi/walk to historic center.',
    highlights: [
      'Mezquita-Catedral (Mosque-Cathedral of Córdoba)',
      'Judería (Jewish Quarter), Roman Bridge & flower-filled patios',
      'Salmorejo & relaxed evening plazas'
    ],
    detours: [],
    festival: null
  },
  {
    id: 'toledo',
    order: 11,
    name: 'Toledo',
    shortName: 'Toledo',
    region: 'Castilla-La Mancha',
    dates: 'Sept 24–25',
    checkIn: '2027-09-24',
    checkOut: '2027-09-25',
    nights: 1,
    leg: 'rail',
    transportLabel: 'Train via Madrid Atocha',
    travelTime: '~1h 45m + 34m shuttle',
    distanceKm: 335,
    coords: [39.8628, -4.0273],
    isFamily: false,
    estCostAud: 240,
    parking: 'none',
    parkingNote: 'Transfer at Madrid Puerta de Atocha (skipping Madrid stay).',
    highlights: [
      'Medieval walled hilltop city encircled by the Tagus River',
      'Toledo Cathedral, Alcázar & Mirador del Valle views',
      'Magical quiet illuminated streets after day-trippers leave'
    ],
    detours: [],
    festival: null
  },
  {
    id: 'zaragoza',
    order: 12,
    name: 'Zaragoza',
    shortName: 'Zaragoza',
    region: 'Aragon',
    dates: 'Sept 25–27',
    checkIn: '2027-09-25',
    checkOut: '2027-09-27',
    nights: 2,
    leg: 'rail',
    transportLabel: 'Train via Madrid Atocha',
    travelTime: '34m + ~1h 15m AVE',
    distanceKm: 380,
    coords: [41.6488, -0.8891],
    isFamily: false,
    estCostAud: 400,
    parking: 'none',
    parkingNote: 'Direct AVE connection onward to Barcelona Sants.',
    highlights: [
      'Basílica de Nuestra Señora del Pilar along the Ebro',
      'Aljafería Palace (Moorish palace) & Roman Theatre',
      'El Tubo alleyways for legendary Zaragoza tapas'
    ],
    detours: [],
    festival: null
  },
  {
    id: 'bcn-2',
    order: 13,
    name: 'Barcelona',
    shortName: 'Barcelona (Finish)',
    region: 'Catalonia',
    dates: 'Sept 27–30',
    checkIn: '2027-09-27',
    checkOut: '2027-09-30',
    nights: 3,
    leg: 'rail',
    transportLabel: 'AVE Train · 1h 20m → Fly Home',
    travelTime: '1h 20m AVE to BCN Sants',
    distanceKm: 310,
    coords: [41.3874, 2.1686],
    isFamily: true,
    familyNote: 'Staying with brother & niece · Fly home Sept 30',
    estCostAud: 0,
    parking: 'none',
    parkingNote: 'Catch early train Sept 27 to make La Mercè closing night.',
    highlights: [
      'La Mercè closing night Piromusical fireworks (Sept 27)',
      'Final family dinners, souvenir packing & wind-down',
      'Fly home BCN → SYD on Sept 30, 2027'
    ],
    detours: [],
    festival: {
      name: 'La Mercè (Closing Night Piromusical)',
      dates: 'Sept 23–27, 2027',
      note: 'Arrive Sept 27 to catch Barcelona’s flagship closing-night fireworks & music show.'
    }
  }
];

export const MILESTONES = [
  {
    id: 'flights-window',
    title: 'Flight Booking Sweet Spot',
    date: '2027-02-01',
    badge: 'Phase 1',
    detail: 'Jan–Mar 2027: Saver fares release for Sept 2027 SYD ⇄ BCN (target ≤ A$1,800–2,000, ideally direct with Qatar).'
  },
  {
    id: 'stays-car-window',
    title: 'Book 10 Stays + 15-Day Car',
    date: '2027-03-15',
    badge: 'Phase 2',
    detail: 'Once flights are locked, book free-cancellation hotels (parking in Granada, Málaga, Cádiz) & compact petrol/hybrid car.'
  },
  {
    id: 'alhambra-trains',
    title: 'Alhambra & AVE Trains Open',
    date: '2027-06-01',
    badge: 'Phase 3',
    detail: '~90 days out: book Alhambra General (€22.27, 9:30–10:30 AM Nasrid slot) + 4 high-speed train tickets.'
  },
  {
    id: 'departure',
    title: 'Fly Out of Sydney (SYD → BCN)',
    date: '2027-09-01',
    badge: 'Departure',
    detail: '30-day Spain trip begins! Bring physical credit card (rental hold) & passport (Alhambra + Gibraltar).'
  }
];

export const DEFAULT_BOOKINGS = [
  // Flights & Essentials
  {
    id: 'bk-flights',
    category: 'Flights & Insurance',
    title: 'Return Flights SYD ⇄ BCN',
    dates: 'Sept 1 – Sept 30, 2027',
    startDate: '2027-09-01',
    endDate: '2027-09-02',
    location: 'Sydney Airport (SYD) → Barcelona-El Prat (BCN)',
    keywords: ['flight', 'qatar', 'etihad', 'singapore', 'turkish', 'emirates', 'virgin', 'webjet', 'syd', 'bcn', 'airline'],
    estAud: 1800,
    priority: 'Phase 1 (Jan–Mar 2027)',
    note: 'Target ≤ A$2,000 (1-stop). Prefer booking direct with Qatar Airways (~25kg checked bag included) over codeshare.',
    parkingRequired: false
  },
  {
    id: 'bk-insurance',
    category: 'Flights & Insurance',
    title: 'Comprehensive Travel Insurance',
    dates: 'Sept 1 – Oct 2, 2027',
    startDate: '2027-09-01',
    endDate: '2027-09-02',
    location: 'Spain Trip Coverage',
    keywords: ['insurance', 'policy', 'allianz', 'covermore', 'southern cross', 'nib', 'freely'],
    estAud: 0,
    priority: 'Book with flights',
    note: 'Ensure coverage includes Middle East/flight schedule disruptions + rental car excess waiver.',
    parkingRequired: false
  },
  // Rental Car
  {
    id: 'bk-car',
    category: 'Car Rental',
    title: '15-Day One-Way Car (BCN → Seville)',
    dates: 'Sept 4 – Sept 19, 2027',
    startDate: '2027-09-04',
    endDate: '2027-09-19',
    location: 'Barcelona Pickup → Seville Drop-off, Spain',
    keywords: ['car', 'rental', 'sixt', 'hertz', 'europcar', 'enterprise', 'avis', 'budget', 'alamo', 'discovercars', 'rentalcars'],
    estAud: 1298,
    priority: 'Phase 2 (Feb–Apr 2027)',
    note: 'Compact petrol or hybrid (VW Golf / Seat Leon / Peugeot 308 / Mini Countryman — boot must hide suitcase). Verify one-way fee, automatic, full-to-full & physical credit card for ~€750 hold.',
    parkingRequired: false
  },
  // 10 Paid Stays
  {
    id: 'bk-peniscola',
    category: 'Accommodations',
    title: 'Peñíscola (1 night)',
    dates: 'Sept 4–5',
    startDate: '2027-09-04',
    endDate: '2027-09-05',
    location: 'Peñíscola, Spain',
    keywords: ['peñíscola', 'peniscola'],
    estAud: 185,
    priority: 'Phase 2',
    note: 'Near old town / Playa Norte with easy parking.',
    parkingRequired: true
  },
  {
    id: 'bk-sanjose',
    category: 'Accommodations',
    title: 'San José, Cabo de Gata (2 nights)',
    dates: 'Sept 9–11',
    startDate: '2027-09-09',
    endDate: '2027-09-11',
    location: 'San José, Cabo de Gata, Almería, Spain',
    keywords: ['san josé', 'san jose', 'cabo de gata', 'almería', 'almeria'],
    estAud: 390,
    priority: 'Phase 2',
    note: 'Free cancellation + dedicated parking.',
    parkingRequired: true
  },
  {
    id: 'bk-granada',
    category: 'Accommodations',
    title: 'Granada (3 nights)',
    dates: 'Sept 11–14',
    startDate: '2027-09-11',
    endDate: '2027-09-14',
    location: 'Granada, Spain',
    keywords: ['granada', 'albaicin', 'albaicín'],
    estAud: 630,
    priority: 'Phase 2 · Parking Essential',
    note: 'MUST have hotel garage / LEZ access guidance.',
    parkingRequired: true
  },
  {
    id: 'bk-malaga',
    category: 'Accommodations',
    title: 'Málaga (2 nights)',
    dates: 'Sept 14–16',
    startDate: '2027-09-14',
    endDate: '2027-09-16',
    location: 'Málaga, Spain',
    keywords: ['málaga', 'malaga'],
    estAud: 490,
    priority: 'Phase 2 · Parking Essential',
    note: 'MUST have dedicated parking (active Low Emission Zone).',
    parkingRequired: true
  },
  {
    id: 'bk-cadiz',
    category: 'Accommodations',
    title: 'Cádiz (2 nights)',
    dates: 'Sept 16–18',
    startDate: '2027-09-16',
    endDate: '2027-09-18',
    location: 'Cádiz, Spain',
    keywords: ['cádiz', 'cadiz'],
    estAud: 475,
    priority: 'Phase 2 · Parking Essential',
    note: 'Dedicated garage near edge of old town (LEZ).',
    parkingRequired: true
  },
  {
    id: 'bk-ronda',
    category: 'Accommodations',
    title: 'Ronda (1 night)',
    dates: 'Sept 18–19',
    startDate: '2027-09-18',
    endDate: '2027-09-19',
    location: 'Ronda, Spain',
    keywords: ['ronda'],
    estAud: 250,
    priority: 'Phase 2',
    note: 'Walkable to Puente Nuevo with hotel parking.',
    parkingRequired: true
  },
  {
    id: 'bk-seville',
    category: 'Accommodations',
    title: 'Seville (3 nights)',
    dates: 'Sept 19–22',
    startDate: '2027-09-19',
    endDate: '2027-09-22',
    location: 'Seville, Spain',
    keywords: ['seville', 'sevilla'],
    estAud: 720,
    priority: 'Phase 2',
    note: 'No parking needed — drop car on arrival Sept 19.',
    parkingRequired: false
  },
  {
    id: 'bk-cordoba',
    category: 'Accommodations',
    title: 'Córdoba (2 nights)',
    dates: 'Sept 22–24',
    startDate: '2027-09-22',
    endDate: '2027-09-24',
    location: 'Córdoba, Spain',
    keywords: ['córdoba', 'cordoba'],
    estAud: 380,
    priority: 'Phase 2',
    note: 'Near Mezquita / Judería.',
    parkingRequired: false
  },
  {
    id: 'bk-toledo',
    category: 'Accommodations',
    title: 'Toledo (1 night)',
    dates: 'Sept 24–25',
    startDate: '2027-09-24',
    endDate: '2027-09-25',
    location: 'Toledo, Spain',
    keywords: ['toledo'],
    estAud: 240,
    priority: 'Phase 2',
    note: 'Inside historic walled city for evening atmosphere.',
    parkingRequired: false
  },
  {
    id: 'bk-zaragoza',
    category: 'Accommodations',
    title: 'Zaragoza (2 nights)',
    dates: 'Sept 25–27',
    startDate: '2027-09-25',
    endDate: '2027-09-27',
    location: 'Zaragoza, Spain',
    keywords: ['zaragoza'],
    estAud: 400,
    priority: 'Phase 2',
    note: 'Central near Basílica del Pilar & El Tubo.',
    parkingRequired: false
  },
  // Tickets & Trains
  {
    id: 'bk-alhambra',
    category: 'Tickets & Trains',
    title: 'Alhambra General Ticket (Official)',
    dates: 'Sept 12 or 13',
    startDate: '2027-09-12',
    endDate: '2027-09-13',
    location: 'Alhambra, Granada, Spain',
    keywords: ['alhambra', 'patronato', 'nasrid', 'generalife'],
    estAud: 38,
    priority: 'Phase 3 (June 2027)',
    note: 'Official site only (~€22.27). Pick 9:30–10:30 AM Nasrid slot. Non-refundable, ID-locked (bring passport).',
    parkingRequired: false
  },
  {
    id: 'bk-train-1',
    category: 'Tickets & Trains',
    title: 'Train: Seville → Córdoba',
    dates: 'Sept 22',
    startDate: '2027-09-22',
    endDate: '2027-09-23',
    location: 'Sevilla Santa Justa → Córdoba Station',
    keywords: ['seville to cordoba', 'sevilla to cordoba', 'santa justa'],
    estAud: 50,
    priority: 'Phase 3 (June 2027)',
    note: '45 min direct AVE / iryo.',
    parkingRequired: false
  },
  {
    id: 'bk-train-2',
    category: 'Tickets & Trains',
    title: 'Train: Córdoba → Toledo (via Madrid Atocha)',
    dates: 'Sept 24',
    startDate: '2027-09-24',
    endDate: '2027-09-25',
    location: 'Córdoba → Madrid Atocha → Toledo',
    keywords: ['cordoba to toledo', 'córdoba to toledo', 'atocha to toledo'],
    estAud: 95,
    priority: 'Phase 3 (June 2027)',
    note: 'AVE to Atocha (~1h 45m) + Avant shuttle to Toledo (34m).',
    parkingRequired: false
  },
  {
    id: 'bk-train-3',
    category: 'Tickets & Trains',
    title: 'Train: Toledo → Zaragoza (via Madrid Atocha)',
    dates: 'Sept 25',
    startDate: '2027-09-25',
    endDate: '2027-09-26',
    location: 'Toledo → Madrid Atocha → Zaragoza Delicias',
    keywords: ['toledo to zaragoza', 'atocha to zaragoza', 'delicias'],
    estAud: 106,
    priority: 'Phase 3 (June 2027)',
    note: 'Avant shuttle to Atocha (34m) + AVE to Zaragoza (~1h 15m).',
    parkingRequired: false
  },
  {
    id: 'bk-train-4',
    category: 'Tickets & Trains',
    title: 'Train: Zaragoza → Barcelona Sants',
    dates: 'Sept 27',
    startDate: '2027-09-27',
    endDate: '2027-09-28',
    location: 'Zaragoza Delicias → Barcelona Sants',
    keywords: ['zaragoza to barcelona', 'barcelona sants'],
    estAud: 90,
    priority: 'Phase 3 (June 2027)',
    note: 'Morning AVE (~1h 20m) to catch La Mercè closing night.',
    parkingRequired: false
  }
];

export const DEFAULT_BUDGET_CONFIG = {
  monthlyWiseAud: 750,
  monthsToSave: 9, // Dec 2026 -> Sept 2027
  startingWiseAud: 0,
  eurPerAud: 0.601,
  roadFuelTollsEur: 430, // ~€200 petrol + ~€230 tolls/parking across 15 days
  dailySpendTargetEur: 120
};
