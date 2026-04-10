import { useEffect, useRef } from 'react';

const LEAFLET_CSS = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
const LEAFLET_JS  = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';

let leafletReady = false;
let leafletCallbacks = [];

function ensureLeaflet(cb) {
  if (leafletReady) { cb(); return; }
  leafletCallbacks.push(cb);
  if (document.querySelector('script[data-leaflet]')) return; // already loading

  const link = document.createElement('link');
  link.rel = 'stylesheet'; link.href = LEAFLET_CSS;
  document.head.appendChild(link);

  const script = document.createElement('script');
  script.src = LEAFLET_JS;
  script.setAttribute('data-leaflet', '1');
  script.onload = () => {
    leafletReady = true;
    leafletCallbacks.forEach(fn => fn());
    leafletCallbacks = [];
  };
  document.head.appendChild(script);
}

/**
 * MapPicker
 * - onPick(coords)  : called with { lat, lng } when user clicks (optional)
 * - markers         : [{ lat, lng, label }] read-only pins
 * - height          : css string, default '260px'
 */
export default function MapPicker({ onPick, markers = [], height = '260px' }) {
  const containerRef = useRef(null);
  const mapRef       = useRef(null);
  const pinRef       = useRef(null);

  useEffect(() => {
    ensureLeaflet(() => {
      if (!containerRef.current || mapRef.current) return;

      const L = window.L;

      // Fix default icon paths broken by bundlers
      delete L.Icon.Default.prototype._getIconUrl;
      L.Icon.Default.mergeOptions({
        iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
        iconUrl:       'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
        shadowUrl:     'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
      });

      const map = L.map(containerRef.current).setView([20.5937, 78.9629], 5);
      mapRef.current = map;

      L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
        attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> © <a href="https://carto.com/">CARTO</a>',
        maxZoom: 19,
      }).addTo(map);

      // Static markers
      markers.forEach(m => {
        if (m?.lat == null) return;
        L.marker([m.lat, m.lng]).addTo(map).bindPopup(m.label || '');
      });

      if (markers.length === 1 && markers[0]?.lat) {
        map.setView([markers[0].lat, markers[0].lng], 13);
      }

      // Click handler
      if (onPick) {
        map.on('click', async (e) => {
          const { lat, lng } = e.latlng;
          if (pinRef.current) pinRef.current.remove();
          pinRef.current = L.marker([lat, lng]).addTo(map);
          onPick({ lat, lng });
        });
      }
    });

    return () => {
      if (mapRef.current) { mapRef.current.remove(); mapRef.current = null; }
    };
  }, []); // run once

  // Update markers reactively
  useEffect(() => {
    if (!mapRef.current || !markers.length) return;
    const L = window.L;
    if (!L) return;
    markers.forEach(m => {
      if (m?.lat == null) return;
      L.marker([m.lat, m.lng]).addTo(mapRef.current).bindPopup(m.label || '');
    });
    const first = markers.find(m => m?.lat != null);
    if (first) mapRef.current.setView([first.lat, first.lng], 13);
  }, [markers]);

  return (
    <div
      ref={containerRef}
      style={{ height, borderRadius:'10px', border:'1px solid var(--border)', zIndex:0 }}
    />
  );
}
