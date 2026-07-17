'use client';

import { useState, useEffect } from 'react';
import dynamic from 'next/dynamic';
import { 
  Truck, 
  Clock, 
  DollarSign, 
  Globe, 
  Shield, 
  AlertTriangle, 
  MapPin, 
  Layers, 
  Search, 
  Cpu, 
  Activity, 
  ThermometerSnowflake, 
  ArrowRight,
  RefreshCw,
  Compass
} from 'lucide-react';

// Dynamically import LeafletMap with SSR disabled
const LeafletMap = dynamic(() => import('@/components/LeafletMap'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full min-h-[350px] md:min-h-[480px] rounded-2xl border border-slate-800 bg-slate-950 flex flex-col items-center justify-center text-slate-400 gap-3 shadow-inner">
      <RefreshCw className="w-8 h-8 animate-spin text-emerald-500" />
      <span className="text-sm font-medium tracking-wide">Initializing interactive maritime chart...</span>
    </div>
  )
});

interface Medication {
  name: string;
  originCountry: string;
  originCity: string;
  lat: number;
  lon: number;
  manufacturer: string;
  description: string;
}

interface Port {
  name: string;
  code: string;
  lat: number;
  lon: number;
  country: string;
}

interface Route {
  id: string;
  name: string;
  distanceNM: number;
  timeDays: number;
  risk: 'low' | 'medium' | 'high';
  riskPenalty: number;
  path: { lat: number; lon: number }[];
  speedKnots: number;
  type: string;
  costUSD: number;
  score: number;
}

interface OptimizationResult {
  medication: Medication;
  originPort: Port;
  destination: { country: string; city: string; lat: number; lon: number };
  destPort: Port;
  routes: Route[];
  bestRouteId: string;
  fastestRouteId: string;
  cheapestRouteId: string;
  explanation: string;
}

// Preset list of medications for quick selection
const MED_OPTIONS = [
  { key: 'insulin', name: 'Insulin (Copenhagen, Denmark)' },
  { key: 'vaccines', name: 'mRNA Vaccines (Brussels, Belgium)' },
  { key: 'amoxicillin', name: 'Amoxicillin (Hyderabad, India)' },
  { key: 'epinephrine', name: 'Epinephrine (Frankfurt, Germany)' },
  { key: 'paxlovid', name: 'Paxlovid (New York, USA)' },
  { key: 'lipitor', name: 'Atorvastatin / Lipitor (Dublin, Ireland)' },
  { key: 'heparin', name: 'Heparin (Shanghai, China)' },
  { key: 'albuterol', name: 'Albuterol (London, UK)' },
  { key: 'paracetamol', name: 'Paracetamol (Mumbai, India)' }
];

export default function Home() {
  const [medication, setMedication] = useState('insulin');
  const [destination, setDestination] = useState('USA');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<OptimizationResult | null>(null);
  const [selectedRouteId, setSelectedRouteId] = useState<string>('');
  const [customDestination, setCustomDestination] = useState('');
  const [showAlternative, setShowAlternative] = useState(false);

  // Trigger optimization
  const handleOptimize = async (selectedMed = medication, selectedDest = destination) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/optimize', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          medication: selectedMed,
          destination: selectedDest
        })
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.error || 'Optimization request failed.');
      }

      const data: OptimizationResult = await res.json();
      setResult(data);
      setSelectedRouteId(data.bestRouteId);
    } catch (err: any) {
      console.error(err);
      setError(err?.message || 'Failed to calculate optimal shipping paths.');
    } finally {
      setLoading(false);
    }
  };

  // Run on mount with default values
  useEffect(() => {
    handleOptimize('insulin', 'USA');
  }, []);

  const getRouteColor = (id: string, isBest: boolean, isFastest: boolean, isCheapest: boolean) => {
    if (isBest) return '#10b981'; // emerald green
    if (isFastest) return '#0ea5e9'; // sky blue
    if (isCheapest) return '#f59e0b'; // amber yellow
    return '#64748b'; // slate grey
  };

  const getRouteBadgeColor = (id: string, isBest: boolean, isFastest: boolean, isCheapest: boolean) => {
    if (isBest) return 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30';
    if (isFastest) return 'bg-sky-500/15 text-sky-400 border border-sky-500/30';
    if (isCheapest) return 'bg-amber-500/15 text-amber-400 border border-amber-500/30';
    return 'bg-slate-500/15 text-slate-400 border border-slate-500/30';
  };

  // Check if a medication requires cold chain
  const requiresColdChain = (name: string) => {
    const n = name.toLowerCase();
    return n.includes('insulin') || n.includes('vaccine');
  };

  // Map route data for Leaflet Map component
  const mapRoutes = result
    ? result.routes.map((r) => ({
        id: r.id,
        name: r.name,
        path: r.path,
        color: getRouteColor(
          r.id,
          r.id === result.bestRouteId,
          r.id === result.fastestRouteId,
          r.id === result.cheapestRouteId
        )
      }))
    : [];

  const activeRoute = result?.routes.find((r) => r.id === selectedRouteId);

  const bestRoute = result?.routes.find((r) => r.id === result.bestRouteId);
  const fastestRoute = result?.routes.find((r) => r.id === result.fastestRouteId);
  const cheapestRoute = result?.routes.find((r) => r.id === result.cheapestRouteId);
  const alternativeRoutes = result?.routes.filter((r) => r.id !== result.bestRouteId) || [];

  return (
    <div className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col gap-8">
      {/* Header Section */}
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-6 border-b border-slate-800/60">
        <div>
          <div className="flex items-center gap-3">
            <div className="bg-emerald-500/10 p-2 rounded-xl border border-emerald-500/20 shadow-lg shadow-emerald-500/5">
              <Compass className="w-8 h-8 text-emerald-400" />
            </div>
            <div>
              <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl bg-gradient-to-r from-emerald-400 via-teal-300 to-sky-400 bg-clip-text text-transparent">
                MedRoute AI
              </h1>
              <p className="text-slate-400 text-sm font-medium mt-0.5">
                Find the smartest way to move critical medicine
              </p>
            </div>
          </div>
        </div>
        
        {/* Environment status indicator */}
        <div className="flex items-center gap-4 text-xs font-semibold px-4 py-2.5 rounded-xl bg-slate-900/65 border border-slate-800/80 shadow-md">
          <div className="flex items-center gap-1.5 text-emerald-400">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>Active Router</span>
          </div>
          <span className="w-px h-4 bg-slate-800" />
          <div className="text-slate-400 flex items-center gap-1">
            <Cpu className="w-3.5 h-3.5" />
            <span>API Key Status:</span>
            <span className={process.env.NEXT_PUBLIC_SEAROUTES_API_KEY || result?.explanation.includes('Novo Nordisk') ? 'text-teal-400' : 'text-amber-400/80 font-normal'}>
              {process.env.NEXT_PUBLIC_SEAROUTES_API_KEY ? 'Live Logistics' : 'Optimized Fallback'}
            </span>
          </div>
        </div>
      </header>

      {/* Input controls panel */}
      <section className="glass-panel rounded-2xl p-6 shadow-2xl">
        <h2 className="text-lg font-bold text-slate-100 flex items-center gap-2 mb-5">
          <Layers className="w-5 h-5 text-emerald-400" />
          Shipment Specifications
        </h2>
        
        <form onSubmit={(e) => { e.preventDefault(); handleOptimize(medication, destination); }} className="grid grid-cols-1 md:grid-cols-3 gap-6 items-end">
          {/* Medication Input */}
          <div className="flex flex-col gap-2">
            <label htmlFor="medication" className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Select Medication
            </label>
            <div className="relative">
              <select
                id="medication"
                value={medication}
                onChange={(e) => setMedication(e.target.value)}
                className="w-full bg-slate-950/80 text-slate-100 text-sm py-3 px-4 rounded-xl border border-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500 appearance-none cursor-pointer font-medium"
              >
                {MED_OPTIONS.map((opt) => (
                  <option key={opt.key} value={opt.key}>
                    {opt.name}
                  </option>
                ))}
              </select>
              <span className="absolute inset-y-0 right-4 flex items-center pointer-events-none text-slate-400">
                ▼
              </span>
            </div>
          </div>

          {/* Destination Input */}
          <div className="flex flex-col gap-2">
            <label htmlFor="destination" className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Destination Country or Port City
            </label>
            <div className="relative">
              <input
                id="destination"
                type="text"
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
                placeholder="e.g. USA, Germany, Japan..."
                className="w-full bg-slate-950/80 text-slate-100 placeholder-slate-500 text-sm py-3 pl-11 pr-4 rounded-xl border border-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500 font-medium"
              />
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
            </div>
          </div>

          {/* Action button */}
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 active:from-emerald-600 active:to-teal-600 disabled:from-slate-800 disabled:to-slate-800 text-slate-950 font-bold py-3.5 px-6 rounded-xl shadow-lg shadow-emerald-500/10 hover:shadow-emerald-500/20 active:shadow-inner transition-all flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed group text-sm"
          >
            {loading ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin text-slate-950" />
                Calculating optimal vectors...
              </>
            ) : (
              <>
                <Truck className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                Optimize Shipping Route
              </>
            )}
          </button>
        </form>

        {/* Suggestion tags */}
        <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-slate-400">
          <span className="font-semibold">Quick Demos:</span>
          {[
            { label: 'Vaccines to Japan', med: 'vaccines', dest: 'Japan' },
            { label: 'Amoxicillin to Germany', med: 'amoxicillin', dest: 'Germany' },
            { label: 'Paxlovid to Singapore', med: 'paxlovid', dest: 'Singapore' },
            { label: 'Insulin to Australia', med: 'insulin', dest: 'Australia' }
          ].map((tag) => (
            <button
              key={tag.label}
              type="button"
              onClick={() => {
                setMedication(tag.med);
                setDestination(tag.dest);
                handleOptimize(tag.med, tag.dest);
              }}
              className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-800/80 hover:bg-slate-800 hover:text-slate-200 cursor-pointer text-[11px] font-medium"
            >
              {tag.label}
            </button>
          ))}
        </div>
      </section>

      {error && (
        <div className="bg-red-500/10 border border-red-500/30 text-red-400 p-4 rounded-xl flex items-start gap-3 shadow-lg">
          <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
          <div>
            <div className="font-bold">Execution Error</div>
            <p className="text-sm mt-0.5 text-red-300">{error}</p>
          </div>
        </div>
      )}

      {/* Main Results Grid */}
      {result && !loading && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Visual Map */}
          <div className="lg:col-span-7 flex flex-col gap-6">
            <div className="glass-panel p-4 rounded-2xl shadow-xl flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Activity className="w-5 h-5 text-emerald-400" />
                  <span className="font-bold text-slate-100 text-sm uppercase tracking-wide">Interactive Maritime Routing</span>
                </div>
                {activeRoute && (
                  <div className="text-xs text-slate-400">
                    Active: <span className="font-semibold text-slate-200">{activeRoute.name}</span>
                  </div>
                )}
              </div>
              <div className="w-full aspect-[4/3] min-h-[350px] md:min-h-[480px]">
                <LeafletMap
                  routes={mapRoutes}
                  selectedRouteId={selectedRouteId}
                  originPort={{
                    name: result.originPort.name,
                    lat: result.originPort.lat,
                    lon: result.originPort.lon
                  }}
                  destPort={{
                    name: result.destPort.name,
                    lat: result.destPort.lat,
                    lon: result.destPort.lon
                  }}
                  onSelectRoute={(id) => setSelectedRouteId(id)}
                />
              </div>
            </div>

            {/* Cold chain warning block */}
            {requiresColdChain(result.medication.name) && (
              <div className="bg-sky-500/10 border border-sky-500/25 p-4 rounded-xl flex items-start gap-3.5 shadow-md">
                <ThermometerSnowflake className="w-5 h-5 text-sky-400 shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-bold text-sky-300 text-sm">Cold-Chain Protocol Active</h4>
                  <p className="text-xs text-sky-400/90 mt-1 leading-relaxed">
                    This cargo contains biological formulations ({result.medication.name}) requiring strict temperature control (2°C to 8°C). Vessel transit is calculated using active refrigerated container (Reefer) monitoring systems.
                  </p>
                </div>
              </div>
            )}

            {/* Medication details */}
            <div className="glass-panel p-5 rounded-2xl shadow-lg text-slate-300 flex flex-col gap-3">
              <h3 className="font-bold text-slate-200 text-sm uppercase tracking-wider">Pharmaceutical Details</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs mt-1">
                <div className="bg-slate-900/60 p-3 rounded-lg border border-slate-800/40">
                  <div className="text-slate-500 font-semibold uppercase">Product Name</div>
                  <div className="text-slate-200 font-bold text-sm mt-0.5">{result.medication.name}</div>
                </div>
                <div className="bg-slate-900/60 p-3 rounded-lg border border-slate-800/40">
                  <div className="text-slate-500 font-semibold uppercase">Origin Hub (Mfg)</div>
                  <div className="text-slate-200 font-bold text-sm mt-0.5">{result.medication.originCity}, {result.medication.originCountry}</div>
                </div>
                <div className="bg-slate-900/60 p-3 rounded-lg border border-slate-800/40">
                  <div className="text-slate-500 font-semibold uppercase">Primary Manufacturer</div>
                  <div className="text-slate-200 font-bold text-sm mt-0.5">{result.medication.manufacturer}</div>
                </div>
                <div className="bg-slate-900/60 p-3 rounded-lg border border-slate-800/40">
                  <div className="text-slate-500 font-semibold uppercase">Logistics Parameters</div>
                  <div className="text-slate-200 font-semibold mt-0.5 leading-snug">{result.medication.description}</div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Route Details Cards */}
          <div className="lg:col-span-5 flex flex-col gap-6">
            
            {/* Recommended Card (A) */}
            {bestRoute && (
              <div 
                onClick={() => setSelectedRouteId(bestRoute.id)}
                className={`glass-panel p-6 rounded-2xl cursor-pointer transition-all duration-300 border-2 shadow-2xl relative overflow-hidden ${
                  selectedRouteId === bestRoute.id 
                    ? 'border-emerald-500/80 bg-emerald-500/5 shadow-emerald-500/5' 
                    : 'border-slate-800 hover:border-slate-700'
                }`}
              >
                {/* Visual indicator corner badge */}
                <div className="absolute top-0 right-0 bg-emerald-500 text-slate-950 font-bold text-[10px] uppercase tracking-wider py-1 px-3.5 rounded-bl-xl shadow-md">
                  Recommended Route
                </div>

                <div className="flex items-center gap-2.5">
                  <div className="bg-emerald-500/10 p-2 rounded-xl text-emerald-400">
                    <Shield className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="font-extrabold text-slate-100 text-base">{bestRoute.name}</h3>
                    <p className="text-xs text-slate-400 font-medium">Optimal balance: speed + cost + risk mitigation</p>
                  </div>
                </div>

                {/* Path display */}
                <div className="my-5 bg-slate-900/70 p-3.5 rounded-xl border border-slate-800/80 flex items-center justify-between text-xs font-semibold">
                  <div className="flex flex-col">
                    <span className="text-[10px] text-slate-500 uppercase">From</span>
                    <span className="text-slate-200 font-bold">{result.medication.originCountry} ({result.originPort.code})</span>
                  </div>
                  <ArrowRight className="w-4 h-4 text-emerald-400 animate-pulse" />
                  <div className="flex flex-col text-right">
                    <span className="text-[10px] text-slate-500 uppercase">To</span>
                    <span className="text-slate-200 font-bold">{result.destination.country} ({result.destPort.code})</span>
                  </div>
                </div>

                {/* Metrics */}
                <div className="grid grid-cols-3 gap-3">
                  <div className="bg-slate-900/40 p-2.5 rounded-xl border border-slate-800/40 text-center">
                    <Clock className="w-4 h-4 text-emerald-400 mx-auto mb-1" />
                    <span className="text-[10px] text-slate-500 block uppercase">Duration</span>
                    <span className="text-sm font-extrabold text-slate-100">{bestRoute.timeDays.toFixed(1)} Days</span>
                  </div>
                  <div className="bg-slate-900/40 p-2.5 rounded-xl border border-slate-800/40 text-center">
                    <DollarSign className="w-4 h-4 text-emerald-400 mx-auto mb-1" />
                    <span className="text-[10px] text-slate-500 block uppercase">Cost</span>
                    <span className="text-sm font-extrabold text-slate-100">${bestRoute.costUSD.toLocaleString()}</span>
                  </div>
                  <div className="bg-slate-900/40 p-2.5 rounded-xl border border-slate-800/40 text-center">
                    <Globe className="w-4 h-4 text-emerald-400 mx-auto mb-1" />
                    <span className="text-[10px] text-slate-500 block uppercase">Distance</span>
                    <span className="text-sm font-extrabold text-slate-100">{Math.round(bestRoute.distanceNM).toLocaleString()} NM</span>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between text-[11px] text-slate-400 font-medium">
                  <div className="flex items-center gap-1">
                    <span>Risk Level:</span>
                    <span className="font-bold text-emerald-400 uppercase">{bestRoute.risk}</span>
                  </div>
                  <span className={`px-2.5 py-0.5 rounded-full ${getRouteBadgeColor(bestRoute.id, true, false, false)}`}>
                    {bestRoute.type}
                  </span>
                </div>
              </div>
            )}

            {/* Fastest & Cheapest Cards (B) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Fastest Route Card */}
              {fastestRoute && (
                <div 
                  onClick={() => setSelectedRouteId(fastestRoute.id)}
                  className={`glass-card p-5 rounded-2xl cursor-pointer text-left border relative overflow-hidden ${
                    selectedRouteId === fastestRoute.id 
                      ? 'border-sky-500/80 bg-sky-500/5' 
                      : 'border-slate-800/60'
                  }`}
                >
                  <div className="absolute top-0 right-0 bg-sky-500 text-slate-950 font-bold text-[9px] uppercase tracking-wide py-0.5 px-2 rounded-bl-lg shadow-sm">
                    Fastest
                  </div>

                  <div className="flex items-center gap-2 mb-3">
                    <div className="bg-sky-500/10 p-1.5 rounded-lg text-sky-400">
                      <Clock className="w-4 h-4" />
                    </div>
                    <span className="font-bold text-slate-200 text-xs truncate max-w-[130px]">{fastestRoute.name}</span>
                  </div>

                  <div className="space-y-2 mb-4 text-xs font-semibold">
                    <div className="flex justify-between items-center bg-slate-900/30 p-2 rounded-lg border border-slate-800/20">
                      <span className="text-slate-500">Duration:</span>
                      <span className="text-sky-300 font-extrabold">{fastestRoute.timeDays.toFixed(1)} Days</span>
                    </div>
                    <div className="flex justify-between items-center bg-slate-900/30 p-2 rounded-lg border border-slate-800/20">
                      <span className="text-slate-500">Cost:</span>
                      <span className="text-slate-300 font-bold">${fastestRoute.costUSD.toLocaleString()}</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-[10px] text-slate-400 font-semibold">
                    <span>Speed: {fastestRoute.speedKnots} Kts</span>
                    <span className={`px-2 py-0.5 rounded-full ${getRouteBadgeColor(fastestRoute.id, false, true, false)}`}>
                      Express
                    </span>
                  </div>
                </div>
              )}

              {/* Cheapest Route Card */}
              {cheapestRoute && (
                <div 
                  onClick={() => setSelectedRouteId(cheapestRoute.id)}
                  className={`glass-card p-5 rounded-2xl cursor-pointer text-left border relative overflow-hidden ${
                    selectedRouteId === cheapestRoute.id 
                      ? 'border-amber-500/80 bg-amber-500/5' 
                      : 'border-slate-800/60'
                  }`}
                >
                  <div className="absolute top-0 right-0 bg-amber-500 text-slate-950 font-bold text-[9px] uppercase tracking-wide py-0.5 px-2 rounded-bl-lg shadow-sm">
                    Cheapest
                  </div>

                  <div className="flex items-center gap-2 mb-3">
                    <div className="bg-amber-500/10 p-1.5 rounded-lg text-amber-400">
                      <DollarSign className="w-4 h-4" />
                    </div>
                    <span className="font-bold text-slate-200 text-xs truncate max-w-[130px]">{cheapestRoute.name}</span>
                  </div>

                  <div className="space-y-2 mb-4 text-xs font-semibold">
                    <div className="flex justify-between items-center bg-slate-900/30 p-2 rounded-lg border border-slate-800/20">
                      <span className="text-slate-500">Cost:</span>
                      <span className="text-amber-300 font-extrabold">${cheapestRoute.costUSD.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between items-center bg-slate-900/30 p-2 rounded-lg border border-slate-800/20">
                      <span className="text-slate-500">Duration:</span>
                      <span className="text-slate-300 font-bold">{cheapestRoute.timeDays.toFixed(1)} Days</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-[10px] text-slate-400 font-semibold">
                    <span>Risk: {cheapestRoute.risk}</span>
                    <span className={`px-2 py-0.5 rounded-full ${getRouteBadgeColor(cheapestRoute.id, false, false, true)}`}>
                      Economical
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Collapsible Alternative Routes (C) */}
            <div className="glass-panel rounded-2xl overflow-hidden shadow-md">
              <button
                type="button"
                onClick={() => setShowAlternative(!showAlternative)}
                className="w-full px-5 py-4 flex items-center justify-between bg-slate-900/40 border-b border-slate-800/50 hover:bg-slate-900/60 transition-colors font-bold text-slate-200 text-sm cursor-pointer"
              >
                <div className="flex items-center gap-2">
                  <Layers className="w-4 h-4 text-slate-400" />
                  <span>View Alternative Routes</span>
                  <span className="ml-1 bg-slate-800 text-[10px] px-2 py-0.5 rounded-full text-slate-300 font-semibold">
                    {alternativeRoutes.length} Available
                  </span>
                </div>
                <span>{showAlternative ? '▲' : '▼'}</span>
              </button>

              {showAlternative && (
                <div className="p-4 flex flex-col gap-3 max-h-[220px] overflow-y-auto bg-slate-950/40">
                  {alternativeRoutes.map((route) => (
                    <div
                      key={route.id}
                      onClick={() => setSelectedRouteId(route.id)}
                      className={`p-3 rounded-xl border text-xs cursor-pointer font-medium flex items-center justify-between transition-colors ${
                        selectedRouteId === route.id
                          ? 'border-slate-400 bg-slate-900'
                          : 'border-slate-800/65 bg-slate-900/20 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex flex-col gap-1">
                        <span className="font-bold text-slate-200">{route.name}</span>
                        <span className="text-[10px] text-slate-500">{route.type} • Risk: {route.risk}</span>
                      </div>
                      <div className="text-right">
                        <div className="font-extrabold text-slate-300">${route.costUSD.toLocaleString()}</div>
                        <div className="text-[10px] text-slate-400">{route.timeDays.toFixed(1)} Days</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Explanation Section (D) */}
            <div className="glass-panel p-6 rounded-2xl shadow-xl border border-emerald-500/20 bg-emerald-950/5">
              <h3 className="text-sm font-extrabold uppercase tracking-wider text-slate-200 mb-3 flex items-center gap-2">
                <Cpu className="w-4 h-4 text-emerald-400" />
                Why this route works best
              </h3>
              <p className="text-xs text-slate-300 leading-relaxed font-medium">
                {result.explanation}
              </p>
              <div className="mt-4 pt-3.5 border-t border-slate-800/60 text-[10px] text-slate-400/90 flex items-center justify-between">
                <span>AI-Assisted Logistics Assessment</span>
                <span>Powered by GPT-4o Mini</span>
              </div>
            </div>

          </div>
        </div>
      )}
    </div>
  );
}
