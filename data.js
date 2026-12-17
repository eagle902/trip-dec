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
  branly: { name: "Musée du quai Branly", q: "Musée du quai Branly, 37 Quai Jacques Chirac, 75007 Paris" },
  deyrolle: { name: "Deyrolle", q: "Deyrolle, 46 Rue du Bac, 75007 Paris" },
  jouffroy: { name: "Passage Jouffroy", q: "Passage Jouffroy, 10 Boulevard Montmartre, 75009 Paris" },
  meredefamille: { name: "À la Mère de Famille", q: "À la Mère de Famille, 35 Rue du Faubourg Montmartre, 75009 Paris" },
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
    { name: "Angelina", note: "Famous pastries (Mont-Blanc) · their hot chocolate is very thick & dark – adults try it, kids: share one or order a milder drink (see More → Surprises)", q: "Angelina, 226 Rue de Rivoli, Paris" },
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
      { time: "09:30", title: "Drop bags (no room until ~16–17h)", place: "home", doc: "hotel", note: "Ask the host to keep bags in the building's luggage room · laptop → Bounce \"Near Rue Cler\", 38 av. Bosquet (4 min, opens 10:00) – book & pay in app, padded sleeve", link: { label: "Bounce", url: "https://bounce.com/stores/paris/ZJJv5p" } },
      { time: "10:00", title: "Rue Cler + 5 Navigo Easy cards + umbrellas", place: "ecoleMil", note: "Machine at École Militaire: €2 card each, load metro tickets (kids 4–9 reduced) · umbrellas: Monop' 102 rue Saint-Dominique or Monoprix 34 av. de La Motte-Picquet (~€8–15) · warm café on rue Cler for hot chocolate (ask \"au lait\" – milky, not dark)" },
      { time: "10:45", title: "Musée du quai Branly – warm & rest (optional)", place: "branly", note: "Indoor, warm, toilets, café · masks, totems & canoes kids like · under-18 free, adults €14 · opens 10:30 · 8 min walk to the Eiffel Tower" },
      { time: "12:00", title: "Lunch", meal: "eiffelLunch" },
      { time: "13:00", title: "Eiffel Tower security line", place: "eiffel" },
      { time: "13:30", title: "Eiffel Tower – summit by lift", place: "eiffel", doc: "eiffel", note: "If the top queue is > 20 min, stay on the 2nd floor" },
      { time: "15:30", title: "Head down · buy cruise tickets on phone", place: "eiffel", note: "Bateaux Parisiens, 3 adults + 2 children (4–11), crêpe option for kids", link: { label: "Buy cruise", url: "https://www.bateauxparisiens.com/" } },
      { time: "16:00", title: "Seine cruise – Bateaux Parisiens", place: "bateaux", doc: "cruise", note: "Pontoon no. 3 · ticket valid any departure that day · next boat (~every 30–40 min) · sunset ≈16:55", link: { label: "Bateaux Parisiens", url: "https://www.bateauxparisiens.com/" } },
      { time: "17:15", title: "Crêpes at the pier kiosk", place: "bateaux" },
      { time: "17:30", title: "Check in & rest at the apartment", place: "home", doc: "hotel", note: "Uber 5 min from the pier (or 15–20 min walk) · warm up, showers, nap" },
      { time: "19:00", title: "Eiffel sparkle from Champ de Mars", place: "eiffel", note: "5 min walk from the apartment · sparkles 5 min on the hour after dark (also 20:00, 21:00…)" },
      { time: "19:15", title: "Dinner", meal: "homeDinner" },
    ],
  },
  {
    date: "2026-12-17",
    title: "Louvre & Champs-Élysées",
    items: [
      { time: "09:15", title: "Leave for the Louvre", place: "louvre", note: "Walk to La Tour-Maubourg (5 min) · line 8 → Concorde (2 stops) · line 1 → Palais Royal–Musée du Louvre (2 stops) · 1 tap each, the change is free · or Uber Van" },
      { time: "09:45", title: "Louvre security (Carrousel)", place: "louvre", note: "From the metro follow \"Musée du Louvre\" underground to the Carrousel entrance – warm, usually shorter than the Pyramid" },
      { time: "10:00", title: "Louvre (booked)", place: "louvre", doc: "louvre", guide: "louvre", note: "Be on time for entry (late = normal queue) · stay as long as you like · aim to leave ~12:30–13:00" },
      { time: "13:00", title: "Lunch", meal: "louvreLunch" },
      { time: "13:50", title: "Deyrolle – free 'animal museum' shop", place: "deyrolle", note: "10 min walk from the Louvre over Pont Royal · free to look, no need to buy (just look, don't touch) · stuffed lion, bear, butterflies upstairs · ~40 min" },
      { time: "14:45", title: "Tuileries Christmas fair (Magie de Noël)", place: "tuileries", note: "Walk back over Pont Royal (10 min) · free entry, rides paid: Ferris wheel, carousels, ice rink · waffles, crêpes, hot chocolate (skip sausages / tartiflette – pork)" },
      { time: "16:00", title: "Champs-Élysées Christmas market → lights", place: "champs", note: "Market from Concorde up to the Rond-Point (back after 10 years, Mon–Thu 10–22) · avenue lights come on ~17:00 – walk up towards the Arc" },
      { time: "17:30", title: "Arc de Triomphe rooftop – optional", place: "arc", doc: "arc", note: "Best moment: lit avenue below + Eiffel sparkle at 18:00 · decide on the day · lift closed for works – stairs only (~280 steps), hard for the 5-year-old · under-18s free, adults €16 · otherwise just see it from the Champs-Élysées at sunset ≈16:54" },
      { time: "18:30", title: "Dinner", meal: "champsDinner", note: "On the way home: cheese at Franprix 27 rue Cler (till 21:00) – Leerdammer, Chaumes, Bresse Bleu, Babybel" },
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
      { time: "15:15", title: "Passage Jouffroy – Pain d'épices toy shop", place: "jouffroy", note: "10 min walk from Galeries Lafayette · dollhouses & miniatures, old-fashioned candy shop · cross the boulevard into Passage des Panoramas" },
      { time: "15:50", title: "À la Mère de Famille (since 1761)", place: "meredefamille", note: "2 min from Passage Jouffroy · oldest sweet shop in Paris – caramels, nougat, milk chocolates the kids will like · open till 20:00" },
      { time: "16:30", title: "Jade Genin chocolate", place: "jadegenin", note: "15 min walk back towards Opéra – optional if tired" },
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
      { time: "10:00", title: "Notre-Dame", place: "notredame", doc: "notredame", note: "Free · booking opens 1–2 days before (max 4 per booking → make 2) · resa.notredamedeparis.fr" },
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
  "Book Louvre – Thu 17, 10:00, all 5 (ticketlouvre.fr) ✔",
  "Arc de Triomphe – optional, decide on the day (stairs only)",
  "Notre-Dame: book Thu 17 eve / Fri 18 morning – 2 bookings (max 4 each), resa.notredamedeparis.fr",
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

// Shopping near the apartment
const SHOPS = [
  { name: "Franprix – 27 rue Cler", note: "Supermarket · 2 min · closed Monday, Tue–Fri ~8:30–21:00", q: "Franprix, 27 Rue Cler, 75007 Paris" },
  { name: "Franprix – 11 rue du Champ de Mars", note: "Supermarket · next to the cheese shop", q: "Franprix, 11 Rue du Champ de Mars, 75007 Paris" },
  { name: "Monop' – 102 rue Saint-Dominique", note: "Small Monoprix · cheap chocolate gifts · umbrellas", q: "Monop', 102 Rue Saint-Dominique, 75007 Paris" },
  { name: "Poilâne – 49 bd de Grenelle", note: "Famous sourdough · Tue–Sun 7:15–20:00, closed Mon", q: "Poilâne, 49 Boulevard de Grenelle, 75015 Paris" },
  { name: "Mère de Famille + Stohrer – 35 rue Cler", note: "Chocolate (since 1761) & pastries: mille-feuille, éclairs", q: "À la Mère de Famille, 35 Rue Cler, 75007 Paris" },
];

// Health – pharmacies & hospitals (in an emergency call 15 or 112 first)
const HEALTH = [
  { name: "Pharmacie Cotinat", note: "151 rue de Grenelle · 3 min · Mon–Fri 8:30–19:30, Sat 9–19:30", tel: "+33142730025", q: "Pharmacie Cotinat, 151 Rue de Grenelle, 75007 Paris" },
  { name: "Pharmacie Guillaume Hsu", note: "23 av. de La Motte-Picquet · 4 min · Mon–Fri 8:30–20, Sat 9–20", tel: "+33147054061", q: "Pharmacie Guillaume Hsu, 23 Avenue de la Motte-Picquet, 75007 Paris" },
  { name: "Pharmacie Saint Dominique", note: "88 rue Saint-Dominique · 4 min · Mon–Sat 9–21 (latest nearby)", tel: "+33147055854", q: "Pharmacie Saint Dominique, 88 Rue Saint-Dominique, 75007 Paris" },
  { name: "Pharmacie Anglaise (Champs-Élysées)", note: "62 av. des Champs-Élysées · open every day 9:00–midnight", tel: "+33143592252", q: "Pharmacie Anglaise, 62 Avenue des Champs-Élysées, 75008 Paris" },
  { name: "🧒 Hôpital Necker – Enfants malades", note: "Children's hospital · 24 h paediatric emergency · 149 rue de Sèvres (15e) · ~10 min by car", tel: "+33144494000", q: "Hôpital Necker-Enfants malades, 149 Rue de Sèvres, 75015 Paris" },
  { name: "Urgencemed (inside Necker)", note: "Walk-in clinic, adults & children, no appointment · daily 9:00–22:00 · stitches, casts, GP", tel: "+33155730008", q: "Urgencemed Paris 15 Necker, 149 Rue de Sèvres, 75015 Paris" },
  { name: "Hôpital Européen Georges-Pompidou", note: "Large adult hospital with 24 h emergency · 20 rue Leblanc (15e)", tel: "", q: "Hôpital Européen Georges-Pompidou, 20 Rue Leblanc, 75015 Paris" },
];

// Surprises & hidden gems (free or cheap, close to the plan)
const GEMS = [
  { name: "Maison Deyrolle", note: "FREE · kids love it – real stuffed bear, lion, zebra, butterflies upstairs (look, don't touch; tell little ones it's an animal museum) · 46 rue du Bac (7e), 15–20 min · Tue–Sat 10–19, Mon 10–13 & 14–19", q: "Deyrolle, 46 Rue du Bac, 75007 Paris" },
  { name: "Odette – choux with a view", note: "Cream puffs ~€2 each · sit upstairs for the view of Notre-Dame (Sat) · oldest tree in Paris in the little park next door", q: "Odette, 77 Rue Galande, 75005 Paris" },
  { name: "Passage Jouffroy", note: "19th-century covered arcade – Pain d'épices toy & dollhouse shop · near Galeries Lafayette (Fri)", q: "Passage Jouffroy, 75009 Paris" },
  { name: "Historic Mère de Famille", note: "Oldest chocolate shop in Paris (1761), listed monument · 35 rue du Faubourg-Montmartre (Fri)", q: "À la Mère de Famille, 35 Rue du Faubourg Montmartre, 75009 Paris" },
  { name: "Christmas windows", note: "Animated windows at Galeries Lafayette & Printemps – free, kids love them (Fri)", q: "Galeries Lafayette Haussmann, Paris" },
];
const SKINCARE = [
  { name: "Pharmacie Monge – Eiffel Commerce", note: "Big discount pharmacy · 13–17 rue du Commerce (15e), ~10–15 min walk · tax-free over €100 (passport)", q: "Pharmacie Monge, 13 Rue du Commerce, 75015 Paris" },
  { name: "Pharmacie Monge – Place Monge", note: "Main shop · 1 Place Monge (5e) · Mon–Sat 8–20, Sun 8–19 · fits the Saturday Islamic-Paris option", q: "Pharmacie Monge, 1 Place Monge, 75005 Paris" },
  { name: "Citypharma", note: "Cheapest in Paris, very crowded – go with a list · 26 rue du Four (6e), bus 87 from the 7e", q: "Citypharma, 26 Rue du Four, 75006 Paris" },
];
const COCOA_TIPS = [
  "Angelina / \"chocolat africain\" = very thick & dark – many kids find it too strong",
  "Milder: \"un chocolat chaud au lait, pas trop fort\" (milk hot chocolate, not too strong)",
  "\"Chocolat viennois\" = hot chocolate with whipped cream – sweeter, kids love it",
  "Ordinary cafés make a light, milky hot chocolate – usually the kids' favourite",
  "Chocolate shops: kids usually prefer \"chocolat au lait\" (milk) over \"noir\" (dark); pralines & caramels are safe bets",
];

// Toy shops (Friday is the easy day: all near Galeries Lafayette / Grands Boulevards)
const TOYS = [
  { name: "Pain d'épices – Passage Jouffroy", note: "Old-fashioned toys, dollhouses & miniatures on 2 floors · in a 19th-century covered arcade · Fri", q: "Pain d'épices, 33 Passage Jouffroy, 75009 Paris" },
  { name: "Passage des Princes – Village JouéClub", note: "Largest toy store in Paris: Playmobil, Lego, everything · 5 bd des Italiens · 10 min from Galeries Lafayette · Fri", q: "Passage des Princes, 5 Boulevard des Italiens, 75002 Paris" },
  { name: "Galeries Lafayette & Printemps", note: "Big Christmas toy floors + animated windows · Fri", q: "Galeries Lafayette Haussmann, Paris" },
  { name: "Clair de Rêve – Île Saint-Louis", note: "Only-in-Paris: string puppets, automata & music boxes in a 17th-c. building · 35 rue Saint-Louis-en-l'Île · 10 min walk from Notre-Dame → Sat", q: "Clair de Rêve, 35 Rue Saint-Louis en l'Île, 75004 Paris" },
  { name: "Si Tu Veux – Galerie Vivienne", note: "Small vintage-style shop, wooden & Montessori toys, French brands · covered arcade near Palais-Royal", q: "Si Tu Veux, Galerie Vivienne, 75002 Paris" },
  { name: "Mayette Magie Moderne", note: "Historic magic-trick shop – great for the 9 & 12-year-olds · Latin Quarter, 10 min from Notre-Dame → Sat", q: "Mayette Magie Moderne, Paris" },
  { name: "Au Nain Bleu", note: "Historic premium toy shop since 1836 – teddies, wooden toys · 8e, out of the way", q: "Au Nain Bleu, Paris" },
];

// German-style construction & French-only brands
const TOY_TIPS = [
  "Playmobil (German) – JouéClub Village & Galeries Lafayette toy floor. Same price as anywhere in Europe, nothing Paris-only.",
  "Fischertechnik (German engineering kits, motors/pneumatics, 7+) – rarely in Paris shops; cheaper to order online at home.",
  "Lego Store – Les Halles (1 passage de la Canopée), Paris-exclusive minifigures/keyrings sometimes.",
  "Buy-in-France brands (cheaper here): Djeco (art & games), Janod & Vilac (wooden), Moulin Roty (soft toys), Smoby.",
];
// Souvenirs – typical prices so you don't overpay
const SOUVENIRS = [
  { name: "Monnaie de Paris medal machine", note: "Gold-coloured Eiffel Tower coin, €3.50 – machines ON the tower (each floor/summit has its own design) → Wed. Bring coins/card", q: "" },
  { name: "Eiffel Tower official shops", note: "On the 1st floor, 2nd floor & summit – good-quality official souvenirs (models, snow globes, coins) · pricier but genuine → Wed", q: "" },
  { name: "Montmartre – rue de Steinkerque & Place du Tertre", note: "Street of souvenir shops below Sacré-Cœur: cheapest magnets, keychains, mini towers, T-shirts · compare a few shops · Au Singe qui lit (Place du Tertre) for nicer illustrated gifts → Fri", q: "Rue de Steinkerque, 75018 Paris" },
  { name: "Paris La Boutique – Hôtel de Ville", note: "City of Paris official shop: nicer made-in-Paris gifts · 29 rue de Rivoli, 10 min from Notre-Dame → Sat", q: "Paris Rendez-Vous, 29 Rue de Rivoli, 75004 Paris" },
  { name: "Galeries Lafayette souvenir floor", note: "Better-quality magnets/Eiffel items, fixed prices, + free rooftop view → Fri", q: "Galeries Lafayette Haussmann, Paris" },
  { name: "Monoprix", note: "Cheapest edible gifts: biscuits, salted-butter caramels, Eiffel tote bags (~€3–5)", q: "Monoprix, Paris" },
  { name: "Rue de Rivoli / Saint-Michel shops", note: "Bulk keychains & mini towers – compare prices; avoid street sellers at the tower", q: "" },
];
const SOUVENIR_PRICES = [
  ["Keychain", "€1–3 (bulk 5 for €5)"],
  ["Magnet", "€2–5"],
  ["Mini Eiffel 5–10 cm", "€2–6"],
  ["Snow globe", "€5–10"],
  ["Eiffel medal (coin)", "€3.50"],
  ["T-shirt (tourist shop)", "€10–15"],
  ["Box of macarons (6)", "€12–18"],
];
