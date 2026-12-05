export const storefrontGroups = [
  { slug: "filters", name: "Filters", description: "Oil, fuel, air, and cabin filters." },
  { slug: "maintenance-kits", name: "Maintenance Kits", description: "Oil-change kits and filter bundles." },
  { slug: "def-aftertreatment", name: "DEF & Aftertreatment", description: "DEF dosers, pumps, headers, and lines." },
  { slug: "sensors-electronics", name: "Sensors & Electronics", description: "NOx sensors, temperature sensors, and modules." },
  { slug: "engine-parts", name: "Engine Parts", description: "Belts, tensioners, water pumps, and gaskets." },
  { slug: "truck-chassis", name: "Truck & Chassis", description: "Cab shocks, air bags, and reservoir tanks." }
] as const;

type GroupSlug = (typeof storefrontGroups)[number]["slug"];

export function getStorefrontGroup(product: { name: string; shortDescription: string }): GroupSlug | undefined {
  const name = product.name.toLowerCase();
  const detail = `${name} ${product.shortDescription.toLowerCase()}`;
  if (/\boil[ -]change\b|\bfull service\b|\bmaintenance kit\b|\boil (?:&|and|\/) fuel filter\b|\b(?:three|3)[ -]?(?:piece )?fuel filter kit\b/.test(detail)) return "maintenance-kits";
  if (/\b(?:sensor|nox|cpc[0-9]*|wiring|harness|module|pndb|powernet|electronic control)\b/.test(name) && !/\b(?:valve|pump|turbo|actuator|air dryer)\b/.test(name)) return "sensors-electronics";
  if (/\b(?:def|urea|doser|aftertreatment|dpf|scr|egr|exhaust|ammonia)\b/.test(name)) return "def-aftertreatment";
  if (/\b(?:air[ -]?bag|air spring|suspension|cab shock|reservoir|air dryer|brake valve|relay valve|tractor protection|a\/c compressor|chassis|cac hoses|purge valve|3.in.1 cable)\b/.test(detail)) return "truck-chassis";
  if (/\b(?:separator|water[ -]sep(?:t)?)\b/.test(name)) return undefined;
  if (/\bfilter\b/.test(name) && !/\b(?:housing|support tube|stand pipe)\b/.test(name)) return "filters";
  if (/\b(?:fuel|oil|water|engine|turbo|tensioner|idler|pulley|belt|gasket|seal|injector|bearing|pump|thermostat|crankshaft|camshaft|actuator|solenoid|cooler)\b/.test(detail)) return "engine-parts";
}
