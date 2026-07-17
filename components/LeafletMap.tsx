'use client';

import { useEffect, useRef } from 'react';

interface RoutePoint {
  lat: number;
  lon: number;
}

interface MapRoute {
  id: string;
  name: string;
  path: RoutePoint[];
  color: string;
}

interface LeafletMapProps {
  routes: MapRoute[];
  selectedRouteId: string;
  originPort: { name: string; lat: number; lon: number } | null;
  destPort: { name: string; lat: number; lon: number } | null;
  onSelectRoute?: (id: string) => void;
}

export default function LeafletMap({ routes, selectedRouteId, originPort, destPort, onSelectRoute }: LeafletMapProps) {
  const mapRef = useRef<any>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const layersRef = useRef<any[]>([]);

  useEffect(() => {
    if (!containerRef.current) return;

    let L: any;
    let mapInstance: any;

    const initMap = async () => {
      // Dynamic import of Leaflet to avoid SSR window errors
      const leafletModule = await import('leaflet');
      L = leafletModule.default;

      // Fix marker icon issue in Leaflet
      delete L.Icon.Default.prototype._getIconUrl;
      L.Icon.Default.mergeOptions({
        iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
        iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
        shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
      });

      if (!mapRef.current) {
        // Initialize map centered on the ocean
        mapInstance = L.map(containerRef.current, {
          worldCopyJump: true,
          zoomControl: false
        }).setView([20, 0], 2);
        
        // Add a beautiful dark-mode themed tile layer
        L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
          attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>',
          subdomains: 'abcd',
          maxZoom: 20
        }).addTo(mapInstance);

        L.control.zoom({ position: 'topright' }).addTo(mapInstance);

        mapRef.current = mapInstance;
      } else {
        mapInstance = mapRef.current;
      }

      // Clear existing layers
      layersRef.current.forEach((layer) => layer.remove());
      layersRef.current = [];

      const bounds: any[] = [];

      // Sort routes so that the selected route is drawn last (on top)
      const sortedRoutes = [...routes].sort((a, b) => {
        if (a.id === selectedRouteId) return 1;
        if (b.id === selectedRouteId) return -1;
        return 0;
      });

      sortedRoutes.forEach((route) => {
        const isSelected = route.id === selectedRouteId;
        const latLngs = route.path.map((p) => [p.lat, p.lon] as [number, number]);
        
        if (latLngs.length === 0) return;

        // Collect coordinates for fitting map bounds
        latLngs.forEach((coord) => bounds.push(coord));

        // Draw polyline
        const polyline = L.polyline(latLngs, {
          color: route.color,
          weight: isSelected ? 4 : 2,
          opacity: isSelected ? 0.9 : 0.45,
          dashArray: isSelected ? '' : '4, 6'
        }).addTo(mapInstance);

        // Bind tooltip
        polyline.bindTooltip(`<b>${route.name}</b>${isSelected ? ' (Selected)' : ''}`, { 
          sticky: true,
          className: 'leaflet-custom-tooltip'
        });

        // Add click listener to select this route
        polyline.on('click', () => {
          if (onSelectRoute) {
            onSelectRoute(route.id);
          }
        });

        // Add hover effect
        polyline.on('mouseover', () => {
          polyline.setStyle({
            weight: isSelected ? 5 : 3.5,
            opacity: isSelected ? 1.0 : 0.75
          });
        });

        polyline.on('mouseout', () => {
          polyline.setStyle({
            weight: isSelected ? 4 : 2,
            opacity: isSelected ? 0.9 : 0.45
          });
        });

        layersRef.current.push(polyline);
      });

      // Add Origin Port marker
      if (originPort) {
        const originMarker = L.circleMarker([originPort.lat, originPort.lon], {
          radius: 9,
          fillColor: '#10b981', // emerald green
          color: '#ffffff',
          weight: 2,
          fillOpacity: 1
        }).addTo(mapInstance);
        originMarker.bindPopup(`<b>Origin Shipping Hub</b><br/>${originPort.name}`);
        layersRef.current.push(originMarker);
        bounds.push([originPort.lat, originPort.lon]);
      }

      // Add Destination Port marker
      if (destPort) {
        const destMarker = L.circleMarker([destPort.lat, destPort.lon], {
          radius: 9,
          fillColor: '#ef4444', // red
          color: '#ffffff',
          weight: 2,
          fillOpacity: 1
        }).addTo(mapInstance);
        destMarker.bindPopup(`<b>Destination Port</b><br/>${destPort.name}`);
        layersRef.current.push(destMarker);
        bounds.push([destPort.lat, destPort.lon]);
      }

      // Fit map bounds to contain all points with padding
      if (bounds.length > 0) {
        mapInstance.fitBounds(bounds, { padding: [40, 40] });
      }
    };

    initMap();

    return () => {
      // Clean up layer bindings
    };
  }, [routes, selectedRouteId, originPort, destPort, onSelectRoute]);

  // Clean up map instance on unmount
  useEffect(() => {
    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, []);

  return (
    <div className="relative w-full h-full min-h-[350px] md:min-h-[480px] rounded-2xl overflow-hidden border border-slate-800/80 shadow-2xl">
      <div ref={containerRef} className="w-full h-full absolute inset-0 z-0 bg-slate-950" />
      {/* Legend overlays */}
      <div className="absolute bottom-4 left-4 z-[1000] bg-slate-900/90 backdrop-blur-md px-3.5 py-3 rounded-xl border border-slate-800/75 text-[11px] text-slate-300 flex flex-col gap-2 shadow-lg">
        <div className="font-semibold text-slate-100 mb-0.5 text-xs tracking-wider uppercase">Route Legend</div>
        <div className="flex items-center gap-2">
          <span className="w-3.5 h-1 bg-emerald-500 rounded" />
          <span>Recommended Route (Best)</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-3.5 h-1 bg-sky-500 rounded" />
          <span>Fastest Route</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-3.5 h-1 bg-amber-500 rounded" />
          <span>Cheapest Route</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-3.5 h-1 bg-slate-500 rounded-sm dashed border-t border-dashed" />
          <span>Alternative / Older Routes</span>
        </div>
        <div className="border-t border-slate-800 my-1" />
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 bg-emerald-500 border border-white rounded-full inline-block shadow-sm" />
          <span>Origin Port</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 bg-red-500 border border-white rounded-full inline-block shadow-sm" />
          <span>Destination Port</span>
        </div>
      </div>
      
      {/* Interactive tip */}
      <div className="absolute top-4 left-4 z-[1000] bg-slate-900/75 backdrop-blur-sm px-2.5 py-1 rounded-md border border-slate-800/50 text-[10px] text-slate-400 pointer-events-none">
        💡 Hover or click route lines to select pathways
      </div>
    </div>
  );
}
