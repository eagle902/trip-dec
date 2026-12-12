// Trip data. This file is PUBLIC when hosted on GitHub Pages:
// keep booking numbers, names and passport details OUT of it.
// Documents live only on the phone (IndexedDB), never in this file.

const TRIP = {
  title: "Paris",
  start: "2026-12-16",
  end: "2026-12-19",
  tz: "Europe/Paris",
  lat: 48.8566,
  lng: 2.3522,
  home: {
    name: "My Maison In Paris – Champ de Mars",
    address: "2 rue Duvivier, 75007 Paris",
    phone: "+33140706000",
    phoneLabel: "+33 1 40 70 60 00",
    email: "contact@mymaisoninparis.com",
    notes: "Check-in 16:00 · check-out by 11:00 · staff on site 9:30–18:00 · door codes emailed ~20:00 the night before",
  },
};

// Document categories. "day" links a document to a day so it shows up on Today.
const DOC_CATS = [
  { id: "visa", label: "Schengen visa", icon: "🛂" },
  { id: "passport", label: "Passports", icon: "📘" },
  { id: "flight", label: "Flights", icon: "✈️" },
  { id: "hotel", label: "Apartment booking", icon: "🏠" },
  { id: "eiffel", label: "Eiffel Tower", icon: "🗼" },
  { id: "cruise", label: "Seine cruise", icon: "⛴️" },
  { id: "louvre", label: "Louvre", icon: "🖼️" },
  { id: "arc", label: "Arc de Triomphe", icon: "🏛️" },
  { id: "notredame", label: "Notre-Dame", icon: "⛪" },
  { id: "insurance", label: "Insurance", icon: "🩺" },
  { id: "esim", label: "eSIM", icon: "📶" },
  { id: "other", label: "Other", icon: "📄" },
];

// Places: q = map search text; lat/lng when known.
const PLACES = {
  cdg: { name: "Paris CDG Airport", q: "Aéroport Paris-Charles de Gaulle", lat: 49.0097, lng: 2.5479 },
  home: { name: "Apartment", q: "2 rue Duvivier, 75007 Paris" },
  rueCler: { name: "Rue Cler", q: "Rue Cler, 75007 Paris" },
  ecoleMil: { name: "École Militaire metro", q: "Métro École Militaire, Paris" },
  melby: { name: "Melby (halal burgers)", q: "Melby, 33 Avenue de La Motte-Picquet, 75007 Paris", lat: 48.8548925, lng: 2.3068505 },
  eiffel: { name: "Eiffel Tower", q: "Tour Eiffel, Paris", lat: 48.8584, lng: 2.2945 },
  bateaux: { name: "Bateaux Parisiens – pontoon 3", q: "Bateaux Parisiens, Port de la Bourdonnais, 75007 Paris" },
  trocadero: { name: "Trocadéro", q: "Place du Trocadéro, Paris", lat: 48.8616, lng: 2.2893 },
  louvre: { name: "Louvre (Pyramid)", q: "Musée du Louvre, Paris", lat: 48.8610, lng: 2.3358 },
  tuileries: { name: "Tuileries Garden", q: "Jardin des Tuileries, Paris", lat: 48.8635, lng: 2.3275 },
  angelina: { name: "Angelina", q: "Angelina, 226 Rue de Rivoli, Paris" },
  concorde: { name: "Place de la Concorde", q: "Place de la Concorde, Paris", lat: 48.8656, lng: 2.3212 },
  champs: { name: "Champs-Élysées", q: "Avenue des Champs-Élysées, Paris", lat: 48.8698, lng: 2.3078 },
  arc: { name: "Arc de Triomphe", q: "Arc de Triomphe, Paris", lat: 48.8738, lng: 2.2950 },
  montmartre: { name: "Montmartre funicular", q: "Funiculaire de Montmartre, Paris" },
  sacrecoeur: { name: "Sacré-Cœur", q: "Basilique du Sacré-Cœur, Paris", lat: 48.8867, lng: 2.3431 },
  printemps: { name: "Printemps Haussmann", q: "Printemps Haussmann, Paris", lat: 48.8738, lng: 2.3283 },
  lafayette: { name: "Galeries Lafayette", q: "Galeries Lafayette Haussmann, Paris", lat: 48.8730, lng: 2.3320 },
  jadegenin: { name: "Jade Genin chocolate", q: "Jade Genin, 33 Avenue de l'Opéra, Paris" },
  notredame: { name: "Notre-Dame", q: "Cathédrale Notre-Dame de Paris", lat: 48.8530, lng: 2.3499 },
  poilane: { name: "Poilâne Cuisine de Bar", q: "Poilâne, 38 Rue Debelleyme, Paris" },
  patrickroger: { name: "Patrick Roger chocolate", q: "Patrick Roger, 108 Boulevard Saint-Germain, Paris" },
  luxembourg: { name: "Luxembourg Gardens", q: "Jardin du Luxembourg, Paris", lat: 48.8462, lng: 2.3372 },
  cantin: { name: "Marie-Anne Cantin (cheese)", q: "Marie-Anne Cantin, 12 Rue du Champ de Mars, Paris" },
  franprix: { name: "Franprix (supermarket)", q: "Franprix, 27 Rue Cler, Paris" },
  embassy: { name: "Saudi Embassy", q: "Ambassade d'Arabie Saoudite, 92 Rue de Courcelles, 75008 Paris" },
};

// Meal suggestions (shown when you tap a Lunch / Dinner entry).
const MEALS = {
  eiffelLunch: [
    { name: "Melby", note: "AVS-certified halal smash burgers · tiny, go at opening (11:00)", q: "Melby, 33 Avenue de La Motte-Picquet, 75007 Paris" },
    { name: "Snack&Rush", note: "Halal burgers & chicken by the tower · counter service", q: "Snack&Rush, 4 Rue Desaix, 75015 Paris" },
    { name: "BCBG Gourmet Tour Eiffel", note: "Sit-down halal burgers, kids' menus · check the certificate at the door", q: "BCBG Gourmet, 96 Boulevard de Grenelle, Paris" },
  ],
  homeDinner: [
    { name: "Melby (takeaway)", note: "Halal burgers 5 min from the apartment · open to midnight", q: "Melby, 33 Avenue de La Motte-Picquet, 75007 Paris" },
    { name: "Rue Cler", note: "Bakeries, cheese, fruit – easy picnic dinner at the apartment", q: "Rue Cler, 75007 Paris" },
    { name: "Franprix rue Cler", note: "Supermarket: smoked salmon, wholewheat bread, cheese", q: "Franprix, 27 Rue Cler, Paris" },
  ],
  louvreLunch: [
    { name: "Angelina", note: "Famous hot chocolate & pastries (sweet, no meat) · one cup for two kids", q: "Angelina, 226 Rue de Rivoli, Paris" },
    { name: "Bakery \"formule\"", note: "Sandwich + drink + dessert ~€8–12 · ask for saumon fumé or fromage", q: "boulangerie near Musée du Louvre, Paris" },
  ],
  champsDinner: [
    { name: "Bistro Bagdad", note: "Halal", q: "Bistro Bagdad, Paris" },
    { name: "Mayfair Garden", note: "Halal", q: "Mayfair Garden, Paris" },
  ],
  montmartreLunch: [
    { name: "Coquelicot", note: "Bakery-café in Montmartre · sandwiches, quiche, pastries", q: "Coquelicot, 24 Rue des Abbesses, Paris" },
    { name: "Bakery \"formule\"", note: "Fish or cheese sandwich + drink + dessert", q: "boulangerie Montmartre, Paris" },
  ],
  saintGermainLunch: [
    { name: "Poilâne Cuisine de Bar", note: "Tartines on Poilâne sourdough – smoked salmon, cheese", q: "Poilâne Cuisine de Bar, 38 Rue Debelleyme, Paris" },
    { name: "Bakery \"formule\"", note: "Quick sandwich lunch", q: "boulangerie Saint-Germain-des-Prés, Paris" },
  ],
};

// Step-by-step guides (shown when you tap the button on a plan item).
const GUIDES = {
  louvre: {
    title: "Kid-friendly route (~2.5 h)",
    steps: [
      ["Egyptian antiquities", "Mummies, sarcophagi, the Great Sphinx – do this first while the kids are fresh (Sully wing)"],
      ["Venus de Milo", "Greek sculpture, ground floor (Sully)"],
      ["Winged Victory of Samothrace", "Top of the Daru staircase – great photo spot"],
      ["Mona Lisa", "Room 711, Denon wing · crowded: quick look & photo, then move on"],
      ["Napoleon III apartments", "Gold, chandeliers, palace rooms (Richelieu, 1st floor)"],
    ],
    tips: [
      "Take a free map at the entrance – let the 12-year-old navigate",
      "Snack / toilet break halfway (cafés inside)",
      "If the 5-year-old fades, one parent can go to the Tuileries right outside",
      "No time limit inside – only the entry time matters",
    ],
  },
};

// The plan. time "HH:MM" Paris time. doc = category for a "Show ticket" button. meal = key in MEALS.
const DAYS = [
  {
    date: "2026-12-16",
    title: "Eiffel day",
    items: [
      { time: "07:00", title: "Land at CDG", place: "cdg", doc: "flight", note: "Uber Van / G7 Van for 5 + luggage" },
      { time: "09:30", title: "Drop bags at the apartment", place: "home", doc: "hotel" },
      { time: "10:00", title: "Rue Cler + 5 Navigo Easy cards", place: "ecoleMil", note: "Machine at École Militaire: €2 card each, load metro tickets (kids 4–9 reduced)" },
      { time: "11:15", title: "Lunch", meal: "eiffelLunch" },
      { time: "12:00", title: "Hotel", place: "home" },
      { time: "13:00", title: "Eiffel Tower security line", place: "eiffel" },
      { time: "13:30", title: "Eiffel Tower – summit by lift", place: "eiffel", doc: "eiffel", note: "If the top queue is > 20 min, stay on the 2nd floor" },
      { time: "15:30", title: "Head down · buy cruise tickets on phone", place: "eiffel", note: "Bateaux Parisiens, 3 adults + 2 children (4–11), crêpe option for kids" },
      { time: "16:00", title: "Seine cruise – sunset", place: "bateaux", doc: "cruise", note: "Pontoon no. 3 · next departure (~every 30–40 min) · sunset ≈16:55" },
      { time: "17:15", title: "Crêpes at the pier kiosk", place: "bateaux" },
      { time: "18:00", title: "Eiffel sparkle from Trocadéro", place: "trocadero", note: "Sparkles 5 min on the hour" },
      { time: "18:30", title: "Uber Van home", place: "home" },
      { time: "19:00", title: "Dinner", meal: "homeDinner" },
    ],
  },
  {
    date: "2026-12-17",
    title: "Louvre & Champs-Élysées",
    items: [
      { time: "09:50", title: "Leave for the Louvre", place: "louvre", note: "Metro line 8 → line 1, or Uber Van" },
      { time: "10:15", title: "Louvre security (Pyramid)", place: "louvre" },
      { time: "10:30", title: "Louvre", place: "louvre", doc: "louvre", guide: "louvre", note: "Be on time for entry (late = normal queue) · stay as long as you like · aim to leave ~13:00–13:30" },
      { time: "13:30", title: "Lunch", meal: "louvreLunch" },
      { time: "14:30", title: "Tuileries Garden → Concorde", place: "tuileries" },
      { time: "15:15", title: "Champs-Élysées", place: "champs" },
      { time: "16:30", title: "Arc de Triomphe rooftop – sunset", place: "arc", doc: "arc", note: "Sunset ≈16:54 · lift closed for works – stairs only (~280 steps) · under-18s free" },
      { time: "18:30", title: "Dinner", meal: "champsDinner" },
    ],
  },
  {
    date: "2026-12-18",
    title: "Montmartre & shopping",
    items: [
      { time: "09:30", title: "Montmartre funicular", place: "montmartre" },
      { time: "10:00", title: "Sacré-Cœur & Montmartre streets", place: "sacrecoeur" },
      { time: "12:30", title: "Lunch", meal: "montmartreLunch" },
      { time: "14:00", title: "Printemps / Galeries Lafayette + rooftop", place: "lafayette", note: "Détaxe: bring passport, ask for the tax-free form over ~€100" },
      { time: "16:30", title: "Jade Genin chocolate", place: "jadegenin" },
      { time: "17:30", title: "Home with shopping bags", place: "home", note: "Metro 8 Opéra → École Militaire, or Uber Van" },
      { time: "19:00", title: "Dinner", meal: "homeDinner" },
    ],
  },
  {
    date: "2026-12-19",
    title: "Notre-Dame & fly home",
    alt: {
      title: "Alternative: Islamic & Moroccan Paris (instead of Saint-Germain)",
      steps: [
        ["11:00", "Institut du monde arabe – \"Les secrets de l'Alhambra\"", "Andalusian / Moorish art exhibition (to 16 May 2027) · free rooftop view of Notre-Dame · 10 min walk from Notre-Dame · museum itself closed for works", "Institut du monde arabe, 1 Rue des Fossés Saint-Bernard, Paris"],
        ["12:30", "Lunch at the Grande Mosquée (halal)", "Moroccan restaurant: couscous, tagines, pastries · entrance 39 rue Geoffroy-Saint-Hilaire", "Restaurant de la Grande Mosquée de Paris, 39 Rue Geoffroy-Saint-Hilaire, Paris"],
        ["14:00", "Visit the Grande Mosquée", "Moroccan-Andalusian tiles, gardens, minaret · ~€5 adults / €3 reduced · closed Fridays & Muslim holidays · avoid 12–14", "Grande Mosquée de Paris, 2 bis Place du Puits de l'Ermite, Paris"],
        ["14:45", "Mint tea & pastries in the tea room", "~€2 a glass", "Salon de thé de la Grande Mosquée de Paris, Paris"],
        ["15:15", "Head back for the bags (Uber Van)", "", ""],
      ],
    },
    items: [
      { time: "09:30", title: "Check out · leave bags", place: "home", doc: "hotel", note: "Check-out by 11:00" },
      { time: "10:00", title: "Notre-Dame", place: "notredame", doc: "notredame", note: "Free time slot opens ~72 h before" },
      { time: "12:00", title: "Lunch", meal: "saintGermainLunch" },
      { time: "13:15", title: "Patrick Roger chocolate", place: "patrickroger" },
      { time: "13:45", title: "Luxembourg Gardens", place: "luxembourg" },
      { time: "16:00", title: "Collect bags", place: "home" },
      { time: "16:15", title: "Uber Van to CDG", place: "cdg", doc: "flight" },
      { time: "20:30", title: "Flight home ✈️", place: "cdg", doc: "flight" },
    ],
  },
];

const CHECKLIST_DEFAULT = [
  "Book Eiffel Tower summit – Wed 16, 13:30 (ticket.toureiffel.paris)",
  "Book Louvre – Thu 17, 10:30, all 5 (ticketlouvre.fr)",
  "Book Arc de Triomphe rooftop – Thu 17, ~16:30",
  "Reserve Notre-Dame slot (~72 h before Sat 19)",
  "Install Orange eSIM at home, turn off home roaming",
  "2–3 plug adapters (UK Type G → EU Type E/F)",
  "Photos of passports & visas in this app",
  "Download offline Paris map (Organic Maps / OsmAnd)",
  "Warm hats & gloves for the tower top",
  "Cash: a little € for kiosks",
];


const PHRASES = [
  ["Bonjour", "bon-ZHOOR", "Hello (always say it first!)"],
  ["Merci beaucoup", "mair-SEE boh-KOO", "Thank you very much"],
  ["S'il vous plaît", "seel voo PLAY", "Please"],
  ["L'addition, s'il vous plaît", "lah-dee-SYOHN seel voo PLAY", "The bill, please"],
  ["Une table pour cinq", "oon TAH-bluh poor SANK", "A table for five"],
  ["C'est halal ?", "say ah-LAHL", "Is it halal?"],
  ["Sans porc, sans alcool", "sahn POR, sahn zal-KOHL", "No pork, no alcohol"],
  ["Où sont les toilettes ?", "oo sohn lay twah-LET", "Where are the toilets?"],
  ["Je peux goûter ?", "zhuh puh goo-TAY", "Can I taste?"],
  ["Sous vide, s'il vous plaît", "soo VEED seel voo PLAY", "Vacuum-packed, please"],
  ["Parlez-vous anglais ?", "par-lay voo ahn-GLAY", "Do you speak English?"],
  ["Au secours !", "oh suh-KOOR", "Help!"],
];

const EMERGENCY = [
  { label: "Emergency (all services, EU)", number: "112" },
  { label: "Medical emergency (SAMU)", number: "15" },
  { label: "Police", number: "17" },
  { label: "Fire / rescue", number: "18" },
];

// Currencies for the converter (rates fetched online, cached for offline).
const CURRENCIES = [
  { code: "EUR", flag: "🇪🇺", name: "Euro" },
  { code: "SAR", flag: "🇸🇦", name: "Saudi riyal" },
  { code: "USD", flag: "🇺🇸", name: "US dollar" },
  { code: "MAD", flag: "🇲🇦", name: "Moroccan dirham" },
  { code: "TRY", flag: "🇹🇷", name: "Turkish lira" },
];
// Rough fallback per 1 EUR, used only until the first online fetch.
const FALLBACK_RATES = { EUR: 1, SAR: 4.05, USD: 1.08, MAD: 11.0, TRY: 55.3 }; // ~11 Dec 2026

// Useful apps, most useful first. Android links open the Play Store search; iPhone links open the App Store search.
const APPS = [
  { name: "Uber", why: "Rides – choose \"Van\" for 5 + luggage. (GrapheneOS: needs sandboxed Google Play)", q: "Uber" },
  { name: "G7 Taxi", why: "Official Paris taxis & G7 Van · taxis don't need child seats", q: "G7 Taxi" },
  { name: "Bonjour RATP", why: "Official metro/bus routes, live times, strikes & closures · iPhone: buy tickets too", q: "Bonjour RATP" },
  { name: "Organic Maps", why: "Offline map – download Paris before you fly · opens the 📍 Map buttons (also on F-Droid). iPhone: Apple Maps is fine", q: "Organic Maps" },
  { name: "Google Translate", why: "Download French for offline · point the camera at menus & signs", q: "Google Translate" },
  { name: "Orange Travel", why: "Manage your eSIM & data balance", q: "Orange Travel" },
];
