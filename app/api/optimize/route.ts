import { NextResponse } from 'next/server';
import OpenAI from 'openai';

// Define pharmaceutical origin database
interface Medication {
  name: string;
  originCountry: string;
  originCity: string;
  lat: number;
  lon: number;
  manufacturer: string;
  description: string;
}

const MEDICATIONS: Record<string, Medication> = {
  insulin: {
    name: 'Insulin',
    originCountry: 'Denmark',
    originCity: 'Copenhagen',
    lat: 55.6761,
    lon: 12.5683,
    manufacturer: 'Novo Nordisk',
    description: 'Critical cold-chain biological product for blood glucose management.'
  },
  amoxicillin: {
    name: 'Amoxicillin',
    originCountry: 'India',
    originCity: 'Hyderabad',
    lat: 17.3850,
    lon: 78.4867,
    manufacturer: 'Aurobindo Pharma',
    description: 'Essential broad-spectrum beta-lactam antibiotic.'
  },
  paracetamol: {
    name: 'Paracetamol',
    originCountry: 'India',
    originCity: 'Mumbai',
    lat: 19.0760,
    lon: 72.8777,
    manufacturer: 'Cipla',
    description: 'High-demand analgesic and antipyretic active ingredient.'
  },
  lipitor: {
    name: 'Atorvastatin (Lipitor)',
    originCountry: 'Ireland',
    originCity: 'Dublin',
    lat: 53.3498,
    lon: -6.2603,
    manufacturer: 'Pfizer Ireland',
    description: 'Blockbuster lipid-lowering cardiovascular medication.'
  },
  epinephrine: {
    name: 'Epinephrine',
    originCountry: 'Germany',
    originCity: 'Frankfurt',
    lat: 50.1109,
    lon: 8.6821,
    manufacturer: 'Sanofi',
    description: 'Emergency life-saving anaphylaxis and resuscitation hormone.'
  },
  paxlovid: {
    name: 'Paxlovid',
    originCountry: 'USA',
    originCity: 'New York',
    lat: 40.7128,
    lon: -74.0060,
    manufacturer: 'Pfizer',
    description: 'Antiviral co-packaged medication for acute COVID-19 treatment.'
  },
  vaccines: {
    name: 'mRNA Vaccines',
    originCountry: 'Belgium',
    originCity: 'Brussels',
    lat: 50.8503,
    lon: 4.3517,
    manufacturer: 'Pfizer Puurs',
    description: 'Ultra-low temperature cold-chain mRNA vaccine suspension.'
  },
  heparin: {
    name: 'Heparin',
    originCountry: 'China',
    originCity: 'Shanghai',
    lat: 31.2304,
    lon: 121.4737,
    manufacturer: 'Shenzhen Hepalink',
    description: 'Essential anticoagulant derived from biological precursors.'
  },
  albuterol: {
    name: 'Albuterol',
    originCountry: 'United Kingdom',
    originCity: 'London',
    lat: 51.5074,
    lon: -0.1278,
    manufacturer: 'GSK',
    description: 'Fast-acting bronchodilator for asthma and respiratory rescue.'
  }
};

// Global ports database for nearest fallback
interface Port {
  name: string;
  code: string;
  lat: number;
  lon: number;
  country: string;
}

const PORTS: Record<string, Port> = {
  DKCOP: { name: 'Port of Copenhagen', code: 'DKCOP', lat: 55.70, lon: 12.60, country: 'Denmark' },
  INNSA: { name: 'Port of Nhava Sheva (Mumbai)', code: 'INNSA', lat: 18.95, lon: 72.95, country: 'India' },
  INMAA: { name: 'Port of Chennai', code: 'INMAA', lat: 13.08, lon: 80.30, country: 'India' },
  IEDUB: { name: 'Port of Dublin', code: 'IEDUB', lat: 53.34, lon: -6.18, country: 'Ireland' },
  DEHAM: { name: 'Port of Hamburg', code: 'DEHAM', lat: 53.54, lon: 9.98, country: 'Germany' },
  USNYC: { name: 'Port of New York', code: 'USNYC', lat: 40.67, lon: -74.02, country: 'USA' },
  USLAX: { name: 'Port of Los Angeles', code: 'USLAX', lat: 33.74, lon: -118.26, country: 'USA' },
  BEANT: { name: 'Port of Antwerp', code: 'BEANT', lat: 51.24, lon: 4.40, country: 'Belgium' },
  CNSHA: { name: 'Port of Shanghai', code: 'CNSHA', lat: 31.22, lon: 121.50, country: 'China' },
  GBLON: { name: 'Port of London', code: 'GBLON', lat: 51.50, lon: 0.05, country: 'United Kingdom' },
  SGSIN: { name: 'Port of Singapore', code: 'SGSIN', lat: 1.26, lon: 103.84, country: 'Singapore' },
  AEJEA: { name: 'Port of Jebel Ali (Dubai)', code: 'AEJEA', lat: 25.01, lon: 55.06, country: 'UAE' },
  TYOTYO: { name: 'Port of Tokyo', code: 'TYOTYO', lat: 35.62, lon: 139.77, country: 'Japan' },
  AUSYD: { name: 'Port of Sydney', code: 'AUSYD', lat: -33.85, lon: 151.21, country: 'Australia' },
  ZACPT: { name: 'Port of Cape Town', code: 'ZACPT', lat: -33.90, lon: 18.44, country: 'South Africa' },
  NLRTM: { name: 'Port of Rotterdam', code: 'NLRTM', lat: 51.95, lon: 4.02, country: 'Netherlands' }
};

// Major destination countries geolocations
const DESTINATIONS: Record<string, { country: string; city: string; lat: number; lon: number }> = {
  usa: { country: 'USA', city: 'New York', lat: 40.7128, lon: -74.0060 },
  unitedstates: { country: 'USA', city: 'New York', lat: 40.7128, lon: -74.0060 },
  uk: { country: 'United Kingdom', city: 'London', lat: 51.5074, lon: -0.1278 },
  unitedkingdom: { country: 'United Kingdom', city: 'London', lat: 51.5074, lon: -0.1278 },
  germany: { country: 'Germany', city: 'Hamburg', lat: 53.5511, lon: 9.9937 },
  japan: { country: 'Japan', city: 'Tokyo', lat: 35.6762, lon: 139.6503 },
  australia: { country: 'Australia', city: 'Sydney', lat: -33.8688, lon: 151.2093 },
  singapore: { country: 'Singapore', city: 'Singapore', lat: 1.3521, lon: 103.8198 },
  uae: { country: 'UAE', city: 'Dubai', lat: 25.2048, lon: 55.2708 },
  brazil: { country: 'Brazil', city: 'Rio de Janeiro', lat: -22.9068, lon: -43.1729 },
  southafrica: { country: 'South Africa', city: 'Cape Town', lat: -33.9249, lon: 18.4241 },
  canada: { country: 'Canada', city: 'Vancouver', lat: 49.2827, lon: -123.1207 }
};

// Haversine formula to compute distance between coordinates in nautical miles
function getHaversineDistanceNM(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 3440.065; // Earth radius in nautical miles
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

// Find nearest port using local DB (Haversine search)
function getLocalNearestPort(lat: number, lon: number): Port {
  let closest: Port | null = null;
  let minDist = Infinity;
  for (const code in PORTS) {
    const port = PORTS[code];
    const dist = getHaversineDistanceNM(lat, lon, port.lat, port.lon);
    if (dist < minDist) {
      minDist = dist;
      closest = port;
    }
  }
  return closest || PORTS.USNYC;
}

// Global Freight API Integrator
async function getNearestPortFromAPI(lat: number, lon: number, apiKey?: string): Promise<Port> {
  if (!apiKey) {
    return getLocalNearestPort(lat, lon);
  }

  try {
    const res = await fetch(`https://api.globalfreightapi.com/v1/nearest-port?lat=${lat}&lon=${lon}`, {
      headers: {
        'Authorization': `Bearer ${apiKey}`
      },
      next: { revalidate: 3600 } // Cache for 1 hour
    });
    if (!res.ok) {
      throw new Error(`Global Freight API responded with status ${res.status}`);
    }
    const data = await res.json();
    if (data && data.nearest_port) {
      const p = data.nearest_port;
      return {
        name: p.name,
        code: p.code || 'UNKNOWN',
        lat: p.coordinates?.lat ?? p.lat ?? lat,
        lon: p.coordinates?.lon ?? p.lon ?? lon,
        country: p.country || 'Unknown'
      };
    }
    return getLocalNearestPort(lat, lon);
  } catch (err) {
    console.error('Error fetching from Global Freight API, falling back to local search:', err);
    return getLocalNearestPort(lat, lon);
  }
}

// OpenStreetMap Nominatim Geocoder fallback
async function geocodeDestination(query: string): Promise<{ country: string; city: string; lat: number; lon: number }> {
  const cleanQuery = query.trim().toLowerCase().replace(/[^a-z0-9 ]/g, '');
  if (DESTINATIONS[cleanQuery]) {
    return DESTINATIONS[cleanQuery];
  }

  // Check matching country/city names
  for (const key in DESTINATIONS) {
    if (cleanQuery.includes(key) || key.includes(cleanQuery)) {
      return DESTINATIONS[key];
    }
  }

  try {
    // Call OpenStreetMap Nominatim
    const res = await fetch(`https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(query)}&format=json&limit=1`, {
      headers: {
        'User-Agent': 'MedRoute-AI-Shipping-Optimizer-Hackathon'
      }
    });
    if (res.ok) {
      const data = await res.json();
      if (data && data.length > 0) {
        const item = data[0];
        const dispName = item.display_name || '';
        const parts = dispName.split(',');
        const country = parts[parts.length - 1]?.trim() || 'Unknown';
        const city = parts[0]?.trim() || query;
        return {
          country,
          city,
          lat: parseFloat(item.lat),
          lon: parseFloat(item.lon)
        };
      }
    }
  } catch (e) {
    console.error('Nominatim geocoder failed, falling back to default:', e);
  }

  // Fallback to USA New York if totally unknown
  return DESTINATIONS.usa;
}

// Mock maritime route path generator with intermediate waypoints to avoid crossing land
function generateInterpolatedRoute(p1: Port, p2: Port, avoidCanals = false): { lat: number; lon: number }[] {
  const points: { lat: number; lon: number }[] = [];
  points.push({ lat: p1.lat, lon: p1.lon });

  // Key global maritime checkpoints
  const SUEZ = { lat: 30.6, lon: 32.3, name: 'Suez Canal' };
  const GIBRALTAR = { lat: 35.9, lon: -5.6, name: 'Strait of Gibraltar' };
  const MALACCA = { lat: 2.2, lon: 102.2, name: 'Strait of Malacca' };
  const PANAMA = { lat: 9.1, lon: -79.9, name: 'Panama Canal' };
  const CAPE_GOOD_HOPE = { lat: -34.4, lon: 18.5, name: 'Cape of Good Hope' };
  const ENGLISH_CHANNEL = { lat: 50.3, lon: -1.5, name: 'English Channel' };

  // Rule-based routing to create realistic maritime tracks
  const isAsia = (p: Port) => p.lon > 60 && p.lon < 150 && p.lat > -10 && p.lat < 45;
  const isEurope = (p: Port) => p.lon > -15 && p.lon < 40 && p.lat > 35 && p.lat < 70;
  const isUS_East = (p: Port) => p.lon > -85 && p.lon < -60 && p.lat > 25 && p.lat < 50;
  const isUS_West = (p: Port) => p.lon > -130 && p.lon < -115 && p.lat > 25 && p.lat < 50;

  // India/China to Europe
  if (isAsia(p1) && isEurope(p2)) {
    if (avoidCanals) {
      points.push(MALACCA);
      points.push(CAPE_GOOD_HOPE);
      points.push(GIBRALTAR);
    } else {
      points.push(MALACCA);
      points.push(SUEZ);
      points.push(GIBRALTAR);
    }
  }
  // India/China to US East Coast
  else if (isAsia(p1) && isUS_East(p2)) {
    if (avoidCanals) {
      points.push(MALACCA);
      points.push(CAPE_GOOD_HOPE);
    } else {
      // Via Suez or Panama
      if (p1.code === 'CNSHA') {
        points.push(PANAMA); // Shanghai to NY via Panama
      } else {
        points.push(MALACCA);
        points.push(SUEZ);
        points.push(GIBRALTAR);
      }
    }
  }
  // Europe to US East Coast
  else if (isEurope(p1) && isUS_East(p2)) {
    points.push(ENGLISH_CHANNEL);
  }
  // US East to US West / Asia
  else if (isUS_East(p1) && isAsia(p2)) {
    if (avoidCanals) {
      points.push(CAPE_GOOD_HOPE);
      points.push(MALACCA);
    } else {
      points.push(PANAMA);
    }
  }

  points.push({ lat: p2.lat, lon: p2.lon });

  // Interpolate between checkpoints to draw smooth lines
  const path: { lat: number; lon: number }[] = [];
  for (let i = 0; i < points.length - 1; i++) {
    const start = points[i];
    const end = points[i + 1];
    
    // Add 15 sub-points per segment for curvature
    const steps = 15;
    for (let s = 0; s < steps; s++) {
      const t = s / steps;
      
      // Basic linear interpolation of coordinates
      let lat = start.lat + (end.lat - start.lat) * t;
      let lon = start.lon + (end.lon - start.lon) * t;
      
      // Wrap-around handling for meridian crossings
      if (Math.abs(end.lon - start.lon) > 180) {
        if (end.lon > start.lon) {
          lon = start.lon - (360 - (end.lon - start.lon)) * t;
        } else {
          lon = start.lon + (360 - (start.lon - end.lon)) * t;
        }
        if (lon < -180) lon += 360;
        if (lon > 180) lon -= 360;
      }
      
      path.push({ lat, lon });
    }
  }
  path.push(points[points.length - 1]);
  return path;
}

// Searoutes API Router
async function getSeaRouteFromAPI(p1: Port, p2: Port, avoidCanals = false, apiKey?: string): Promise<{ distanceNM: number; durationDays: number; path: { lat: number; lon: number }[] }> {
  if (!apiKey) {
    const path = generateInterpolatedRoute(p1, p2, avoidCanals);
    const distanceNM = getHaversineDistanceNM(p1.lat, p1.lon, p2.lat, p2.lon) * (avoidCanals ? 1.4 : 1.15);
    const durationDays = distanceNM / (15 * 24); // speed 15 knots
    return { distanceNM, durationDays, path };
  }

  try {
    // Searoutes path format: lon1,lat1;lon2,lat2
    const url = `https://api.searoutes.com/route/v2/sea/${p1.lon},${p1.lat};${p2.lon},${p2.lat}`;
    const queryParams = new URLSearchParams();
    if (avoidCanals) {
      // In Searoutes API, they support parameters like avoidSuez, avoidPanama
      queryParams.set('avoidSuez', 'true');
      queryParams.set('avoidPanama', 'true');
    }
    const fullUrl = queryParams.toString() ? `${url}?${queryParams.toString()}` : url;

    const res = await fetch(fullUrl, {
      headers: {
        'x-api-key': apiKey
      },
      next: { revalidate: 3600 }
    });

    if (!res.ok) {
      throw new Error(`Searoutes API status ${res.status}`);
    }

    const data = await res.json();
    // Verify structure
    if (data && data.features && data.features.length > 0) {
      const routeFeature = data.features[0];
      const geometry = routeFeature.geometry;
      const properties = routeFeature.properties;

      // Extract coordinates (GeoJSON is [lon, lat])
      let coords: [number, number][] = geometry.coordinates;
      // If nested MultiLineString, flatten it
      if (geometry.type === 'MultiLineString') {
        coords = coords.flat() as unknown as [number, number][];
      }

      const path = coords.map(([lon, lat]) => ({ lat, lon }));
      const distanceMeters = properties.distance || properties.length || 0;
      const distanceNM = distanceMeters / 1852; // meters to nautical miles
      const durationHours = properties.duration || (distanceNM / 15); // fallback to 15 knots
      const durationDays = durationHours / 24;

      return { distanceNM, durationDays, path };
    }

    throw new Error('Invalid GeoJSON response structure');
  } catch (err) {
    console.error('Error fetching Searoutes API, falling back to local route generator:', err);
    const path = generateInterpolatedRoute(p1, p2, avoidCanals);
    const distanceNM = getHaversineDistanceNM(p1.lat, p1.lon, p2.lat, p2.lon) * (avoidCanals ? 1.4 : 1.15);
    const durationDays = distanceNM / (15 * 24);
    return { distanceNM, durationDays, path };
  }
}

// Generate alternative fallback explanations if OpenAI is missing or fails
function getFallbackExplanation(params: {
  medication: string;
  origin: string;
  dest: string;
  best: any;
  fastest: any;
  cheapest: any;
}): string {
  const { medication, origin, dest, best, fastest, cheapest } = params;
  
  if (best.name === fastest.name && best.name === cheapest.name) {
    return `For transporting ${medication} from ${origin} to ${dest}, the ${best.name} route is highly optimized, representing the single best pathway. It matches the lowest transit duration of ${best.timeDays.toFixed(1)} days and is the most cost-efficient choice at $${best.costUSD.toLocaleString()}. Since it minimizes both transit times and security fees with a ${best.risk} risk profile, there are no structural tradeoffs required between speed and expense, making alternative corridors unnecessary.`;
  }

  let text = `Shipping ${medication} from ${origin} to ${dest} requires balancing speed, cost, and logistics safety. The Recommended Route (${best.name}) is optimal because it balances transit duration (${best.timeDays.toFixed(1)} days) with a highly secure maritime path costing $${best.costUSD.toLocaleString()}. `;

  if (best.name !== fastest.name) {
    text += `In comparison, the Fastest Route (${fastest.name}) saves ${(best.timeDays - fastest.timeDays).toFixed(1)} days, but charges a substantial speed premium ($${fastest.costUSD.toLocaleString()}) and carries a higher congestion profile. `;
  }

  if (best.name !== cheapest.name) {
    text += `The Cheapest Route (${cheapest.name}) reduces direct shipping costs to $${cheapest.costUSD.toLocaleString()}, but adds ${(cheapest.timeDays - best.timeDays).toFixed(1)} days in cargo delay, introducing pharmaceutical stability risks. `;
  }

  text += `Alternative options are deprioritized due to elevated geopolitical risks, vessel congestion, or cold-chain disruption risks in active straits.`;
  
  // Cut to under 120 words
  const words = text.split(' ');
  if (words.length > 120) {
    return words.slice(0, 118).join(' ') + '...';
  }
  return text;
}

export async function POST(req: Request) {
  try {
    const { medication: medKey, destination: destInput } = await req.json();

    if (!medKey || !destInput) {
      return NextResponse.json({ error: 'Medication and destination parameters are required' }, { status: 400 });
    }

    const medData = MEDICATIONS[medKey.toLowerCase()];
    if (!medData) {
      return NextResponse.json({ error: 'Medication not found in internal pharmaceutical database' }, { status: 404 });
    }

    // API Keys
    const SEAROUTES_KEY = process.env.SEAROUTES_API_KEY;
    const GLOBAL_FREIGHT_KEY = process.env.GLOBAL_FREIGHT_API_KEY;
    const OPENAI_KEY = process.env.OPENAI_API_KEY;

    // 1. Resolve destination coords
    const destination = await geocodeDestination(destInput);

    // 2. Resolve origin and destination ports
    const originPort = await getNearestPortFromAPI(medData.lat, medData.lon, GLOBAL_FREIGHT_KEY);
    const destPort = await getNearestPortFromAPI(destination.lat, destination.lon, GLOBAL_FREIGHT_KEY);

    // 3. Generate route options
    // Option A: Standard Route (Balanced)
    const routeStandard = await getSeaRouteFromAPI(originPort, destPort, false, SEAROUTES_KEY);
    // Option B: Long Cape Route (Cheapest)
    const routeLong = await getSeaRouteFromAPI(originPort, destPort, true, SEAROUTES_KEY);
    // Option C: Express Route (Fastest, direct, simulated high-speed vessel)
    const routeExpress = {
      ...routeStandard,
      durationDays: routeStandard.durationDays * 0.78 // Express speed (faster speed)
    };
    // Option D: Alternative Multi-stop route (Simulation of transshipment stops)
    const routeAlternative = {
      ...routeLong,
      durationDays: routeLong.durationDays * 1.15 // slower due to stopovers
    };

    // 4. Assign properties (cost, time, risk)
    // Risk Levels: low = 1, medium = 5, high = 10
    const routeCandidates = [
      {
        id: 'balanced',
        name: 'Standard Suez/Panama Route',
        distanceNM: routeStandard.distanceNM,
        timeDays: routeStandard.durationDays + 1.5, // add 1.5 days port wait
        risk: 'medium' as const,
        riskPenalty: 5,
        path: routeStandard.path,
        speedKnots: 15,
        type: 'Balanced / Reliable'
      },
      {
        id: 'cheapest',
        name: 'Cape Bypass Long-Haul Route',
        distanceNM: routeLong.distanceNM,
        timeDays: routeLong.durationDays + 2.5, // slow speed & port wait
        risk: 'low' as const,
        riskPenalty: 1,
        path: routeLong.path,
        speedKnots: 12,
        type: 'Economical / Low-Risk'
      },
      {
        id: 'fastest',
        name: 'Express Direct Ocean Lane',
        distanceNM: routeStandard.distanceNM,
        timeDays: routeExpress.durationDays + 0.8, // minimal port wait
        risk: 'medium' as const,
        riskPenalty: 5,
        path: routeStandard.path, // shares standard route path, but faster
        speedKnots: 19,
        type: 'Priority Express'
      },
      {
        id: 'alternative',
        name: 'Historical Transshipment Lane',
        distanceNM: routeAlternative.distanceNM,
        timeDays: routeAlternative.durationDays + 4.0, // many stops
        risk: 'high' as const,
        riskPenalty: 10,
        path: routeAlternative.path,
        speedKnots: 13,
        type: 'Alternative / Regional'
      }
    ];

    // Compute costs
    // cost = distance * rate_per_mile + canal_toll_fee + insurance_fee
    // insurance_fee = $500 * riskPenalty
    const calculatedRoutes = routeCandidates.map((route) => {
      let ratePerMile = 0.8;
      let canalToll = 0;

      if (route.id === 'fastest') {
        ratePerMile = 1.35; // speed premium
        canalToll = 3500; // standard canal tolls
      } else if (route.id === 'balanced') {
        ratePerMile = 0.95;
        canalToll = 3000;
      } else if (route.id === 'cheapest') {
        ratePerMile = 0.55;
        canalToll = 0; // avoids canals
      } else {
        ratePerMile = 0.85;
        canalToll = 1000; // partial canal or regional tolls
      }

      const costUSD = Math.round(route.distanceNM * ratePerMile + canalToll + route.riskPenalty * 350);

      return {
        ...route,
        costUSD
      };
    });

    // 5. Route Scoring Logic
    // score = (0.5 * normalized_cost) + (0.4 * normalized_time) + (0.1 * risk_penalty)
    const maxCost = Math.max(...calculatedRoutes.map((r) => r.costUSD));
    const maxTime = Math.max(...calculatedRoutes.map((r) => r.timeDays));

    const scoredRoutes = calculatedRoutes.map((route) => {
      const normalizedCost = route.costUSD / maxCost;
      const normalizedTime = route.timeDays / maxTime;
      const score = 0.5 * normalizedCost + 0.4 * normalizedTime + 0.1 * route.riskPenalty;
      return {
        ...route,
        score
      };
    });

    // Sort routes by score ascending (lowest score is best)
    const bestRoute = [...scoredRoutes].sort((a, b) => a.score - b.score)[0];

    // Cheapest is lowest cost
    const cheapestRoute = [...scoredRoutes].sort((a, b) => a.costUSD - b.costUSD)[0];

    // Fastest is lowest time
    const fastestRoute = [...scoredRoutes].sort((a, b) => a.timeDays - b.timeDays)[0];

    // Alternatives are routes other than the best route
    const alternativeRoutes = scoredRoutes.filter((r) => r.id !== bestRoute.id);

    // Format routes for AI prompt
    const formatRouteForPrompt = (r: any) =>
      `- Name: ${r.name} (${r.type})\n  Time: ${r.timeDays.toFixed(1)} days\n  Cost: $${r.costUSD.toLocaleString()}\n  Risk: ${r.risk} (Penalty: ${r.riskPenalty})`;

    const routesPromptText = scoredRoutes.map(formatRouteForPrompt).join('\n');
    const bestPromptText = formatRouteForPrompt(bestRoute);
    const fastestPromptText = formatRouteForPrompt(fastestRoute);
    const cheapestPromptText = formatRouteForPrompt(cheapestRoute);
    const alternativesPromptText = alternativeRoutes.map(formatRouteForPrompt).join('\n');

    let explanation = '';

    if (OPENAI_KEY) {
      try {
        const openai = new OpenAI({ apiKey: OPENAI_KEY });
        const prompt = `You are a global logistics expert specializing in medical supply chains.

A user wants to ship a medication.

Medication: ${medData.name} (${medData.description})
Destination: ${destination.city}, ${destination.country}

Available routes:
${routesPromptText}

Selected Best Route:
${bestPromptText}

Fastest Route:
${fastestPromptText}

Cheapest Route:
${cheapestPromptText}

Alternative Routes:
${alternativesPromptText}

Instructions:
- Explain why the best route is optimal
- Compare it briefly to fastest and cheapest
- Explain tradeoffs (cost vs speed vs reliability)
- Explain why alternative routes are less preferred
- Keep tone natural, human, and concise (under 120 words)

Output:
A clean paragraph explanation.`;

        const chatCompletion = await openai.chat.completions.create({
          model: 'gpt-4o-mini',
          messages: [{ role: 'user', content: prompt }],
          max_tokens: 200,
          temperature: 0.7
        });

        explanation = chatCompletion.choices[0]?.message?.content?.trim() || '';
      } catch (err) {
        console.error('OpenAI API call failed, falling back to local engine:', err);
      }
    }

    if (!explanation) {
      explanation = getFallbackExplanation({
        medication: medData.name,
        origin: `${medData.originCity}, ${medData.originCountry}`,
        dest: `${destination.city}, ${destination.country}`,
        best: bestRoute,
        fastest: fastestRoute,
        cheapest: cheapestRoute
      });
    }

    // Return results
    return NextResponse.json({
      medication: medData,
      originPort,
      destination,
      destPort,
      routes: scoredRoutes,
      bestRouteId: bestRoute.id,
      fastestRouteId: fastestRoute.id,
      cheapestRouteId: cheapestRoute.id,
      explanation
    });
  } catch (error: any) {
    console.error('Optimization API Error:', error);
    return NextResponse.json({ error: error?.message || 'An unexpected error occurred during route optimization.' }, { status: 500 });
  }
}
