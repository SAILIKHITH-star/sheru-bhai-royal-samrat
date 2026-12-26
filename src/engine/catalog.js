export const PAINT_SWATCHES = [
  { id: 'white_gold', label: 'White Gold', primary: 0xf7f5ef, accent: 0xd9a83a, metalness: 0.72, roughness: 0.2 },
  { id: 'obsidian', label: 'Obsidian Black', primary: 0x16181e, accent: 0xe3b444, metalness: 0.85, roughness: 0.16 },
  { id: 'diamond', label: 'Diamond Pearl', primary: 0xdceeff, accent: 0xffffff, metalness: 0.92, roughness: 0.08 },
  { id: 'crimson', label: 'Royal Crimson', primary: 0x8f1122, accent: 0xf0c14b, metalness: 0.78, roughness: 0.22 },
  { id: 'emerald', label: 'Royal Emerald', primary: 0x0d5c3f, accent: 0xe5b94c, metalness: 0.8, roughness: 0.18 },
  { id: 'sapphire', label: 'Midnight Blue', primary: 0x12326b, accent: 0xdcb44a, metalness: 0.82, roughness: 0.18 },
];

export const VEHICLES = [
  { id: 'lion_hypercar', name: 'Lion Hypercar', category: 'car', topSpeed: 76, accel: 38, handling: 2.35, defaultPaint: 'white_gold', unlockedByDefault: true, code: null, tag: 'Flagship V12' },
  { id: 'diamond_supercar', name: 'Diamond Supercar', category: 'car', topSpeed: 72, accel: 36, handling: 2.5, defaultPaint: 'diamond', unlockedByDefault: true, code: '888', tag: 'Mirror Finish' },
  { id: 'f1_racer', name: 'Formula Samrat F1', category: 'car', topSpeed: 88, accel: 48, handling: 2.85, defaultPaint: 'crimson', unlockedByDefault: true, code: '999', tag: 'Track Spec' },
  { id: 'royal_suv', name: 'Royal G-SUV', category: 'car', topSpeed: 54, accel: 26, handling: 1.9, defaultPaint: 'obsidian', unlockedByDefault: true, code: '444', tag: 'Convoy Beast' },
  { id: 'diamond_crown_hyper', name: 'Crown Hypercar X', category: 'car', topSpeed: 92, accel: 50, handling: 2.75, defaultPaint: 'diamond', unlockedByDefault: false, auctionLotId: 'lot_crown_hyper', tag: 'Auction Rare' },
  { id: 'gold_bullion_f1', name: 'Gold Bullion F1', category: 'car', topSpeed: 95, accel: 54, handling: 2.95, defaultPaint: 'white_gold', unlockedByDefault: false, auctionLotId: 'lot_gold_f1', tag: 'Auction 1 of 1' },
  { id: 'superbike', name: 'Hayabusa Royal 1000', category: 'bike', topSpeed: 78, accel: 46, handling: 2.9, defaultPaint: 'white_gold', unlockedByDefault: true, code: '111', tag: 'Wheelie Nitro' },
  { id: 'classic_cruiser', name: 'Desi Bullet 500', category: 'bike', topSpeed: 54, accel: 30, handling: 2.4, defaultPaint: 'obsidian', unlockedByDefault: true, code: '222', tag: 'Chrome Thump' },
  { id: 'royal_horse', name: 'Toofan White Stallion', category: 'horse', topSpeed: 36, accel: 24, handling: 2.6, defaultPaint: 'white_gold', unlockedByDefault: true, code: '555', tag: 'Derby Champion' },
  { id: 'prop_plane', name: 'Coastal Stunt Prop', category: 'plane', topSpeed: 74, accel: 26, handling: 1.9, defaultPaint: 'crimson', unlockedByDefault: true, code: '666', tag: 'Sky Acrobat' },
  { id: 'fighter_jet', name: 'Samrat Typhoon Jet', category: 'jet', topSpeed: 128, accel: 56, handling: 2.15, defaultPaint: 'white_gold', unlockedByDefault: true, code: '777', tag: 'Afterburner' },
  { id: 'emerald_royal_jet', name: 'Emerald Stealth Jet', category: 'jet', topSpeed: 138, accel: 62, handling: 2.3, defaultPaint: 'emerald', unlockedByDefault: false, auctionLotId: 'lot_emerald_jet', tag: 'Auction Supersonic' },
  { id: 'royal_heli', name: 'Royal Gold Chopper', category: 'heli', topSpeed: 56, accel: 24, handling: 2.1, defaultPaint: 'white_gold', unlockedByDefault: true, code: '333', tag: 'VTOL Hover' },
];

export const VEHICLE_MAP = Object.fromEntries(VEHICLES.map((v) => [v.id, v]));

export const CHEAT_CODES = {
  '999': { type: 'spawn', vehicleId: 'f1_racer', label: 'Formula Samrat F1 summoned!' },
  '888': { type: 'spawn', vehicleId: 'diamond_supercar', label: 'Diamond Supercar summoned!' },
  '777': { type: 'spawn', vehicleId: 'fighter_jet', label: 'Samrat Typhoon Jet summoned!' },
  '666': { type: 'spawn', vehicleId: 'prop_plane', label: 'Coastal Stunt Prop summoned!' },
  '555': { type: 'spawn', vehicleId: 'royal_horse', label: 'Toofan White Stallion summoned!' },
  '444': { type: 'spawn', vehicleId: 'royal_suv', label: 'Royal G-SUV summoned!' },
  '333': { type: 'spawn', vehicleId: 'royal_heli', label: 'Royal Gold Chopper summoned!' },
  '222': { type: 'spawn', vehicleId: 'classic_cruiser', label: 'Desi Bullet 500 summoned!' },
  '111': { type: 'spawn', vehicleId: 'superbike', label: 'Hayabusa Royal 1000 summoned!' },
  '100': { type: 'money_rain', label: 'MEGA MONEY RAIN! +$1T Flex!' },
  '000': { type: 'clear_wanted', label: 'Police Escort Dismissed!' },
  '500': { type: 'spawn', vehicleId: 'diamond_crown_hyper', label: 'VIP Preview: Crown Hypercar X!' },
};

export const WARDROBE = {
  suits: [
    { id: 'sheru_white', label: 'Sheru White 3-Piece', jacket: 0xfbfaf6, trim: 0xe2dbd0, pants: 0xf4f1ea, shirt: 0xece6d9 },
    { id: 'white_gold', label: 'White Gold', jacket: 0xfaf7f0, trim: 0xd9a83a, pants: 0xf3eee2, shirt: 0xffffff },
    { id: 'white_classic', label: 'White Classic', jacket: 0xf2f4f8, trim: 0x2a2e38, pants: 0xe6eaf0, shirt: 0xd8b45c },
    { id: 'black_premium', label: 'Black Premium', jacket: 0x16181f, trim: 0xe2b144, pants: 0x12141a, shirt: 0xfaf7f0 },
    { id: 'diamond_royal', label: 'Diamond Royal', jacket: 0xd8ebff, trim: 0xffffff, pants: 0xc2daf2, shirt: 0x1f2836 },
    { id: 'crimson_maharaja', label: 'Crimson Don', jacket: 0x7d0f20, trim: 0xf0c250, pants: 0x1c181b, shirt: 0xfaf7f0 },
  ],
  specs: [
    { id: 'gold_aviators', label: 'Gold Aviators', frame: 0xe2b144, lens: 0x2d1f0a },
    { id: 'black_shades', label: 'Boss Black', frame: 0x1a1a1f, lens: 0x050508 },
    { id: 'diamond_specs', label: 'Diamond Rim', frame: 0xeef7ff, lens: 0x1d3f5e },
    { id: 'none', label: 'No Shades', frame: null, lens: null },
  ],
  headwear: [
    { id: 'gold_crown', label: 'Gold Crown', color: 0xe5b742 },
    { id: 'diamond_crown', label: 'Diamond Crown', color: 0xe6f4ff },
    { id: 'white_cap', label: 'White Cap', color: 0xf5f5f5 },
    { id: 'black_cap', label: 'Black Cap', color: 0x181a20 },
    { id: 'none', label: 'Royal Mane', color: null },
  ],
};

export const PROPERTIES = [
  { id: 'prop_showroom', name: 'Marine Drive Showroom', incomePerTick: 2.5, desc: 'Flagship luxury dealership' },
  { id: 'prop_boutique', name: 'Raj Mahal Boutique', incomePerTick: 1.8, desc: 'Gold & diamond couture house' },
  { id: 'prop_beach_club', name: 'Royal Beach Club', incomePerTick: 2.2, desc: 'Sunset yacht & villa lounge' },
  { id: 'prop_airport', name: 'Samrat Private Terminal', incomePerTick: 4.0, desc: 'Private jet & fighter hangar' },
];

export const AUCTION_LOTS = [
  {
    id: 'lot_crown_hyper',
    title: 'Crown Hypercar X (1 of 1)',
    kind: 'vehicle',
    vehicleId: 'diamond_crown_hyper',
    startingBid: 20,
    maxRivalBid: 80,
    subtitle: 'Faceted diamond chassis with twin gold turbos',
  },
  {
    id: 'lot_gold_f1',
    title: 'Gold Bullion F1',
    kind: 'vehicle',
    vehicleId: 'gold_bullion_f1',
    startingBid: 30,
    maxRivalBid: 110,
    subtitle: 'Pure solid-gold aero championship spec',
  },
  {
    id: 'lot_emerald_jet',
    title: 'Emerald Stealth Jet',
    kind: 'vehicle',
    vehicleId: 'emerald_royal_jet',
    startingBid: 45,
    maxRivalBid: 150,
    subtitle: 'Mach-2 royal green interceptor',
  },
  {
    id: 'lot_showroom',
    title: 'Marine Drive Showroom',
    kind: 'property',
    propertyId: 'prop_showroom',
    startingBid: 25,
    maxRivalBid: 75,
    subtitle: '+$2.5T passive flex every cycle',
  },
  {
    id: 'lot_boutique',
    title: 'Raj Mahal Boutique',
    kind: 'property',
    propertyId: 'prop_boutique',
    startingBid: 18,
    maxRivalBid: 60,
    subtitle: '+$1.8T passive flex every cycle',
  },
  {
    id: 'lot_beach_club',
    title: 'Royal Beach Club',
    kind: 'property',
    propertyId: 'prop_beach_club',
    startingBid: 22,
    maxRivalBid: 70,
    subtitle: '+$2.2T passive flex every cycle',
  },
  {
    id: 'lot_airport',
    title: 'Samrat Private Terminal',
    kind: 'property',
    propertyId: 'prop_airport',
    startingBid: 40,
    maxRivalBid: 135,
    subtitle: '+$4.0T passive flex every cycle',
  },
];

export const RACES = [
  {
    id: 'car_race',
    name: 'Coastal Grand Prix',
    category: 'car',
    vehicleId: 'lion_hypercar',
    laps: 2,
    rivals: 3,
    prizeT: 5,
    desc: 'High-speed supercar circuit along Marine Drive',
  },
  {
    id: 'bike_race',
    name: 'Highway Superbike Sprint',
    category: 'bike',
    vehicleId: 'superbike',
    laps: 2,
    rivals: 3,
    prizeT: 4,
    desc: 'Lean through curves and wheelie past rivals',
  },
  {
    id: 'horse_race',
    name: 'Royal Derby Turf Cup',
    category: 'horse',
    vehicleId: 'royal_horse',
    laps: 2,
    rivals: 3,
    prizeT: 4,
    desc: 'Manage gallop stamina & clear hurdles to win',
  },
  {
    id: 'plane_race',
    name: 'Bay Stunt Air Course',
    category: 'plane',
    vehicleId: 'prop_plane',
    laps: 1,
    rings: 10,
    rivals: 2,
    prizeT: 5,
    desc: 'Thread 10 coastal sky rings in your stunt prop',
  },
  {
    id: 'jet_race',
    name: 'Supersonic Sky Corridor',
    category: 'jet',
    vehicleId: 'fighter_jet',
    laps: 1,
    rings: 12,
    rivals: 2,
    prizeT: 8,
    desc: 'Hit afterburner through 12 high-altitude gates',
  },
];

export const RACE_MAP = Object.fromEntries(RACES.map((r) => [r.id, r]));

export const WEATHERS = [
  { id: 'sunny', label: 'Sunny' },
  { id: 'sunset', label: 'Sunset' },
  { id: 'rain', label: 'Rain' },
  { id: 'night', label: 'Night' },
];
