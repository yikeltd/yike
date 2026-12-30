/**
 * Exactly 45 sample listings — 15 property, 15 vehicle, 15 electronics.
 * Tagged is_sample / seed_namespace for idempotent upsert + purge.
 */

export const MARKETPLACE_45_NAMESPACE = "yike-marketplace-45-v1";

const unsplash = (id: string) =>
  `https://images.unsplash.com/${id}?auto=format&fit=crop&w=1200&q=80`;

export const PHOTO = {
  property: [
    unsplash("photo-1600596542815-ffad4c1539a9"),
    unsplash("photo-1560448204-e02f11c3d0e2"),
    unsplash("photo-1600585154340-be6161a56a0c"),
    unsplash("photo-1570129477492-45c003edd2be"),
  ],
  vehicle: [
    unsplash("photo-1492144534655-ae79c964c9d7"),
    unsplash("photo-1552519507-da3b142c6e3d"),
    unsplash("photo-1503376780353-7e6692767b70"),
  ],
  electronics: [
    unsplash("photo-1511707171634-5f897ff02aa9"),
    unsplash("photo-1496181133206-80ce9b88a853"),
    unsplash("photo-1593642632823-8f785ba67e45"),
    unsplash("photo-1580910051074-3eb694886fb6"),
  ],
};

export type Seed45Seller = {
  id: string;
  email: string;
  full_name: string;
  phone: string;
  account_type: "individual" | "dealer" | "agency";
  agent_type: "independent" | "agency" | "landlord" | null;
};

export const SEED_45_SELLERS: Seed45Seller[] = [
  {
    id: "d1000001-0000-4000-8000-000000000002",
    email: "demo.verified@yike.demo",
    full_name: "Demo Verified Seller",
    phone: "08031110002",
    account_type: "individual",
    agent_type: "independent",
  },
  {
    id: "d1000001-0000-4000-8000-000000000003",
    email: "demo.dealer@yike.demo",
    full_name: "Demo Auto Dealer NG",
    phone: "08031110003",
    account_type: "dealer",
    agent_type: "agency",
  },
  {
    id: "d1000001-0000-4000-8000-000000000004",
    email: "demo.agency@yike.demo",
    full_name: "Demo Homes Agency",
    phone: "08031110004",
    account_type: "agency",
    agent_type: "agency",
  },
  {
    id: "a4500005-0000-4000-8000-000000000001",
    email: "demo.gadgets@yike.demo",
    full_name: "Demo Tech Seller NG",
    phone: "08031110005",
    account_type: "individual",
    agent_type: "independent",
  },
];

type Loc = { state: string; city: string; area: string; lat: number; lng: number };

const LOCS: Loc[] = [
  { state: "Lagos", city: "Lagos", area: "Lekki", lat: 6.4474, lng: 3.5562 },
  { state: "Lagos", city: "Lagos", area: "Ikeja", lat: 6.6018, lng: 3.3515 },
  { state: "FCT", city: "Abuja", area: "Garki", lat: 9.04, lng: 7.49 },
  { state: "FCT", city: "Abuja", area: "Wuse", lat: 9.0765, lng: 7.4898 },
  { state: "Rivers", city: "Port Harcourt", area: "GRA", lat: 4.8156, lng: 7.0498 },
  { state: "Enugu", city: "Enugu", area: "New Haven", lat: 6.4413, lng: 7.4985 },
  { state: "Imo", city: "Owerri", area: "New Owerri", lat: 5.49, lng: 7.04 },
  { state: "Akwa Ibom", city: "Uyo", area: "Ewet Housing", lat: 5.0379, lng: 7.9225 },
  { state: "Abia", city: "Aba", area: "Osisioma", lat: 5.1066, lng: 7.3509 },
  { state: "Lagos", city: "Lagos", area: "Yaba", lat: 6.5095, lng: 3.3711 },
  { state: "Lagos", city: "Lagos", area: "Surulere", lat: 6.4969, lng: 3.3534 },
  { state: "Enugu", city: "Enugu", area: "Independence Layout", lat: 6.4413, lng: 7.4985 },
  { state: "Rivers", city: "Port Harcourt", area: "Rumuokoro", lat: 4.87, lng: 6.99 },
  { state: "Imo", city: "Owerri", area: "Aladinma", lat: 5.48, lng: 7.02 },
  { state: "FCT", city: "Abuja", area: "Maitama", lat: 9.08, lng: 7.49 },
];

function slugify(title: string, n: number): string {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 48);
  return `${base}-${n}`;
}

function uuid45(kind: "p" | "v" | "e", index: number): string {
  const n = String(index).padStart(12, "0");
  const prefix =
    kind === "p" ? "a4500001" : kind === "v" ? "a4510001" : "a4520001";
  return `${prefix}-0000-4000-8000-${n}`;
}

export type Seed45Property = {
  id: string;
  slug: string;
  sellerId: string;
  title: string;
  description: string;
  listing_type: "rent" | "sale" | "lease";
  property_type: string;
  bedrooms: number;
  bathrooms: number;
  price: number;
  payment_period: "yearly" | "monthly" | "total";
  loc: Loc;
  boosted: boolean;
  images: string[];
};

export type Seed45Vehicle = {
  id: string;
  slug: string;
  sellerId: string;
  title: string;
  description: string;
  price: number;
  loc: Loc;
  make: string;
  model: string;
  year: number;
  auto_category: "car" | "suv" | "truck";
  vehicle_condition: string;
  mileage: number;
  transmission: string;
  fuel_type: string;
  boosted: boolean;
  images: string[];
};

export type Seed45Electronics = {
  id: string;
  slug: string;
  sellerId: string;
  title: string;
  description: string;
  price: number;
  loc: Loc;
  product_category: string;
  brand: string;
  model: string;
  item_condition: string;
  warranty: string;
  boosted: boolean;
  images: string[];
};

const PROPERTY_SPECS: Array<{
  title: string;
  property_type: string;
  listing_type: "rent" | "sale" | "lease";
  beds: number;
  price: number;
  period: "yearly" | "total";
  desc: string;
}> = [
  { title: "3-bed flat in Lekki Phase 1", property_type: "flat_3", listing_type: "rent", beds: 3, price: 3_200_000, period: "yearly", desc: "Serviced flat with generator, parking, and 24hr security near Admiralty Way." },
  { title: "2-bed apartment — Ikeja GRA", property_type: "flat_2", listing_type: "rent", beds: 2, price: 1_800_000, period: "yearly", desc: "Quiet GRA apartment with pop ceiling, fitted kitchen, and borehole water." },
  { title: "4-bed detached duplex — Abuja Maitama", property_type: "detached_duplex", listing_type: "sale", beds: 4, price: 285_000_000, period: "total", desc: "Spacious duplex with boys quarters, CCTV, and smart home wiring." },
  { title: "Shop space — Port Harcourt GRA", property_type: "shop", listing_type: "lease", beds: 0, price: 2_400_000, period: "yearly", desc: "Street-facing shop ideal for retail or pharmacy with good frontage." },
  { title: "Mini flat — New Haven Enugu", property_type: "mini_flat", listing_type: "rent", beds: 1, price: 650_000, period: "yearly", desc: "Compact mini flat near UNN corridor, ideal for a young professional." },
  { title: "Terrace duplex — Owerri", property_type: "terrace_duplex", listing_type: "sale", beds: 4, price: 78_000_000, period: "total", desc: "Modern terrace in a gated estate with tarred roads and constant power." },
  { title: "2-bed flat — Uyo Ewet", property_type: "flat_2", listing_type: "rent", beds: 2, price: 900_000, period: "yearly", desc: "Bright flat with balcony, prepaid meter, and secured parking." },
  { title: "Bungalow — Aba Osisioma", property_type: "bungalow", listing_type: "sale", beds: 3, price: 42_000_000, period: "total", desc: "Corner-piece bungalow on tarred road with ample compound space." },
  { title: "Office suite — Victoria Island", property_type: "office", listing_type: "lease", beds: 0, price: 6_500_000, period: "yearly", desc: "Open-plan office with reception area and dedicated restroom." },
  { title: "Land — Lagos Yaba", property_type: "land_residential", listing_type: "sale", beds: 0, price: 95_000_000, period: "total", desc: "Fenced residential plot with survey and governor's consent in progress." },
  { title: "3-bed terrace — Surulere", property_type: "terrace_duplex", listing_type: "rent", beds: 3, price: 2_100_000, period: "yearly", desc: "Family terrace near National Stadium with modern finishes." },
  { title: "Self-cont — Independence Layout", property_type: "self_contain", listing_type: "rent", beds: 1, price: 480_000, period: "yearly", desc: "Self-cont with kitchenette and tiled floors, walkable to Polo Park." },
  { title: "5-bed mansion — Abuja Asokoro", property_type: "mansion", listing_type: "sale", beds: 5, price: 520_000_000, period: "total", desc: "Executive mansion with pool, cinema room, and staff quarters." },
  { title: "Warehouse — PH Rumuokoro", property_type: "warehouse", listing_type: "lease", beds: 0, price: 4_800_000, period: "yearly", desc: "Industrial warehouse with high ceiling and truck access." },
  { title: "2-bed flat — Enugu Trans Ekulu", property_type: "flat_2", listing_type: "rent", beds: 2, price: 1_100_000, period: "yearly", desc: "Renovated flat with water heater and standby inverter wiring." },
];

const VEHICLE_SPECS: Array<{
  title: string;
  make: string;
  model: string;
  year: number;
  category: "car" | "suv" | "truck";
  price: number;
  mileage: number;
  desc: string;
}> = [
  { title: "Toyota Corolla 2017", make: "Toyota", model: "Corolla", year: 2017, category: "car", price: 9_800_000, mileage: 92_000, desc: "Clean Nigerian-used Corolla with full AC and sound system. Registered in Lagos." },
  { title: "Honda Accord 2016", make: "Honda", model: "Accord", year: 2016, category: "car", price: 8_900_000, mileage: 105_000, desc: "Well maintained Accord, leather interior, accident-free." },
  { title: "Toyota Highlander 2018", make: "Toyota", model: "Highlander", year: 2018, category: "suv", price: 19_500_000, mileage: 71_000, desc: "7-seater SUV ideal for family trips; reverse camera and keyless entry." },
  { title: "Lexus RX 350 2015", make: "Lexus", model: "RX 350", year: 2015, category: "suv", price: 22_000_000, mileage: 88_000, desc: "Foreign-used RX with panoramic roof and navigation." },
  { title: "Mercedes-Benz C300 2014", make: "Mercedes-Benz", model: "C300", year: 2014, category: "car", price: 12_500_000, mileage: 96_000, desc: "Executive sedan with AMG package and clean customs papers." },
  { title: "Hyundai Elantra 2019", make: "Hyundai", model: "Elantra", year: 2019, category: "car", price: 11_200_000, mileage: 54_000, desc: "Fuel-efficient sedan with touchscreen and Bluetooth." },
  { title: "Toyota Hilux 2016", make: "Toyota", model: "Hilux", year: 2016, category: "truck", price: 17_800_000, mileage: 120_000, desc: "Double-cab pickup for business or adventure; strong AC." },
  { title: "Ford Explorer 2017", make: "Ford", model: "Explorer", year: 2017, category: "suv", price: 18_900_000, mileage: 83_000, desc: "Spacious American SUV with third-row seating." },
  { title: "Kia Rio 2018", make: "Kia", model: "Rio", year: 2018, category: "car", price: 6_900_000, mileage: 78_000, desc: "Budget-friendly city car with low fuel consumption." },
  { title: "Nissan Altima 2015", make: "Nissan", model: "Altima", year: 2015, category: "car", price: 7_400_000, mileage: 110_000, desc: "Comfortable sedan with spacious trunk for ride-hailing or family use." },
  { title: "Toyota RAV4 2020", make: "Toyota", model: "RAV4", year: 2020, category: "suv", price: 24_500_000, mileage: 42_000, desc: "Compact SUV with safety assist and immaculate interior." },
  { title: "Honda Pilot 2016", make: "Honda", model: "Pilot", year: 2016, category: "suv", price: 16_800_000, mileage: 97_000, desc: "Large family SUV with captain seats in second row." },
  { title: "Toyota Camry 2019", make: "Toyota", model: "Camry", year: 2019, category: "car", price: 15_600_000, mileage: 58_000, desc: "Top-spec Camry with leather and adaptive cruise." },
  { title: "Mitsubishi Pajero 2014", make: "Mitsubishi", model: "Pajero", year: 2014, category: "suv", price: 13_900_000, mileage: 130_000, desc: "Rugged 4x4 suitable for inter-state travel." },
  { title: "Peugeot 301 2017", make: "Peugeot", model: "301", year: 2017, category: "car", price: 5_800_000, mileage: 88_000, desc: "Economical sedan popular with corporate fleet buyers." },
];

const ELECTRONICS_SPECS: Array<{
  title: string;
  brand: string;
  model: string;
  category: string;
  condition: string;
  price: number;
  warranty: string;
  desc: string;
}> = [
  { title: "iPhone 13 128GB", brand: "Apple", model: "iPhone 13", category: "phone", condition: "used", price: 485_000, warranty: "seller_7d", desc: "UK-used iPhone 13 with 88% battery health, Face ID OK, no cracks." },
  { title: "Samsung Galaxy A54 5G", brand: "Samsung", model: "Galaxy A54", category: "phone", condition: "brand_new", price: 395_000, warranty: "manufacturer", desc: "Brand new sealed A54 with official warranty card." },
  { title: "MacBook Air M1 256GB", brand: "Apple", model: "MacBook Air M1", category: "laptop", condition: "used", price: 720_000, warranty: "none", desc: "Clean MacBook Air for students and remote work; cycle count under 300." },
  { title: "HP Pavilion 15 — Core i5", brand: "HP", model: "Pavilion 15", category: "laptop", condition: "used", price: 410_000, warranty: "seller_30d", desc: "16GB RAM, 512GB SSD, Windows 11, ideal for office tasks." },
  { title: "Sony Bravia 55\" 4K TV", brand: "Sony", model: "Bravia XR55", category: "tv_audio", condition: "used", price: 580_000, warranty: "none", desc: "Wall-mountable smart TV with Google TV and remote included." },
  { title: "LG 310L Refrigerator", brand: "LG", model: "GN-B312", category: "appliance", condition: "used", price: 265_000, warranty: "none", desc: "Double-door fridge, frost-free, works perfectly in Abuja home." },
  { title: "PlayStation 5 Disc Edition", brand: "Sony", model: "PS5", category: "gaming", condition: "brand_new", price: 690_000, warranty: "manufacturer", desc: "New PS5 with one controller; receipt available." },
  { title: "JBL Flip 6 Speaker", brand: "JBL", model: "Flip 6", category: "tv_audio", condition: "brand_new", price: 95_000, warranty: "manufacturer", desc: "Portable Bluetooth speaker, sealed box." },
  { title: "iPad 9th Gen 64GB Wi‑Fi", brand: "Apple", model: "iPad 9", category: "phone", condition: "used", price: 320_000, warranty: "none", desc: "Light cosmetic wear; screen and touch flawless." },
  { title: "Dell Latitude 5420", brand: "Dell", model: "Latitude 5420", category: "laptop", condition: "refurbished", price: 380_000, warranty: "seller_30d", desc: "Refurbished business laptop with fingerprint reader." },
  { title: "Hisense 43\" Smart TV", brand: "Hisense", model: "43A6", category: "tv_audio", condition: "brand_new", price: 248_000, warranty: "manufacturer", desc: "Entry smart TV for bedroom or small office." },
  { title: "Samsung 1.8HP Inverter AC", brand: "Samsung", model: "AR18", category: "appliance", condition: "used", price: 310_000, warranty: "none", desc: "Installed inverter AC unit, buyer arranges uninstall transport." },
  { title: "Xbox Series S", brand: "Microsoft", model: "Series S", category: "gaming", condition: "used", price: 340_000, warranty: "none", desc: "Digital edition console with two games on account cleared." },
  { title: "Anker 65W USB-C Charger", brand: "Anker", model: "PowerPort", category: "accessory", condition: "brand_new", price: 28_000, warranty: "manufacturer", desc: "GaN charger for laptop and phone fast charging." },
  { title: "Tecno Spark 20 Pro", brand: "Tecno", model: "Spark 20 Pro", category: "phone", condition: "brand_new", price: 185_000, warranty: "manufacturer", desc: "Budget smartphone with 256GB storage, Nigerian warranty." },
];

export function buildMarketplace45Catalog(): {
  properties: Seed45Property[];
  vehicles: Seed45Vehicle[];
  electronics: Seed45Electronics[];
} {
  const agency = SEED_45_SELLERS[2].id;
  const dealer = SEED_45_SELLERS[1].id;
  const verified = SEED_45_SELLERS[0].id;
  const tech = SEED_45_SELLERS[3].id;

  const properties = PROPERTY_SPECS.map((spec, i) => {
    const idx = i + 1;
    const loc = LOCS[i]!;
    const sellerId = i % 3 === 0 ? agency : i % 2 === 0 ? verified : agency;
    return {
      id: uuid45("p", idx),
      slug: slugify(spec.title, idx),
      sellerId,
      title: spec.title,
      description: `${spec.desc} Sample listing for marketplace QA — not a completed customer transaction.`,
      listing_type: spec.listing_type,
      property_type: spec.property_type,
      bedrooms: spec.beds,
      bathrooms: Math.max(1, Math.min(spec.beds, 3)),
      price: spec.price,
      payment_period: spec.period,
      loc,
      boosted: i < 4,
      images: [
        PHOTO.property[i % PHOTO.property.length]!,
        PHOTO.property[(i + 1) % PHOTO.property.length]!,
      ],
    };
  });

  const vehicles = VEHICLE_SPECS.map((spec, i) => {
    const idx = i + 1;
    const loc = LOCS[i]!;
    return {
      id: uuid45("v", idx),
      slug: slugify(`${spec.make}-${spec.model}-${spec.year}`, idx),
      sellerId: dealer,
      title: spec.title,
      description: `${spec.desc} Sample vehicle listing for QA — verify papers in person before payment.`,
      price: spec.price,
      loc,
      make: spec.make,
      model: spec.model,
      year: spec.year,
      auto_category: spec.category,
      vehicle_condition: "foreign_used",
      mileage: spec.mileage,
      transmission: "automatic",
      fuel_type: "petrol",
      boosted: i < 4,
      images: [
        PHOTO.vehicle[i % PHOTO.vehicle.length]!,
        PHOTO.vehicle[(i + 1) % PHOTO.vehicle.length]!,
      ],
    };
  });

  const electronics = ELECTRONICS_SPECS.map((spec, i) => {
    const idx = i + 1;
    const loc = LOCS[i]!;
    return {
      id: uuid45("e", idx),
      slug: slugify(`${spec.brand}-${spec.model}`, idx),
      sellerId: tech,
      title: spec.title,
      description: `${spec.desc} Sample electronics listing — inspect item before paying.`,
      price: spec.price,
      loc,
      product_category: spec.category,
      brand: spec.brand,
      model: spec.model,
      item_condition: spec.condition,
      warranty: spec.warranty,
      boosted: i < 3,
      images: [
        PHOTO.electronics[i % PHOTO.electronics.length]!,
        PHOTO.electronics[(i + 1) % PHOTO.electronics.length]!,
      ],
    };
  });

  return { properties, vehicles, electronics };
}

export function catalogCounts() {
  const { properties, vehicles, electronics } = buildMarketplace45Catalog();
  return {
    properties: properties.length,
    vehicles: vehicles.length,
    electronics: electronics.length,
    total: properties.length + vehicles.length + electronics.length,
  };
}