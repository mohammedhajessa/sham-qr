import { useEffect, useRef, useCallback } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import MyLocationRounded from '@mui/icons-material/MyLocationRounded';
import ar from '../lib/ar.js';

/** Default: International Sham University area (Damascus) — matches seed data */
export const DEFAULT_CLASSROOM_LAT = 33.5138;
export const DEFAULT_CLASSROOM_LNG = 36.2765;

const MARKER_COLOR = '#1B3F7A';
const RADIUS_COLOR = '#1B3F7A';

function parseCoord(value: string, fallback: number): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function makeMarkerIcon() {
  return L.divIcon({
    className: 'sa-map-marker',
    html: `<div style="
      width:16px;height:16px;border-radius:50%;
      background:${MARKER_COLOR};border:2.5px solid #FEFEFE;
      box-shadow:0 2px 8px rgba(25,53,84,.35);
    "></div>`,
    iconSize: [16, 16],
    iconAnchor: [8, 8],
  });
}

export interface ClassroomMapPickerProps {
  lat: string;
  lon: string;
  radiusMeters: string;
  onLatLonChange: (lat: string, lon: string) => void;
  height?: number;
}

export default function ClassroomMapPicker({
  lat,
  lon,
  radiusMeters,
  onLatLonChange,
  height = 220,
}: ClassroomMapPickerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const circleRef = useRef<L.Circle | null>(null);
  const locatingRef = useRef(false);

  const latitude = parseCoord(lat, DEFAULT_CLASSROOM_LAT);
  const longitude = parseCoord(lon, DEFAULT_CLASSROOM_LNG);
  const radius = Math.max(5, parseCoord(radiusMeters, 30));

  const syncLayers = useCallback((map: L.Map, la: number, lo: number, r: number) => {
    const pos: L.LatLngExpression = [la, lo];
    if (markerRef.current) {
      markerRef.current.setLatLng(pos);
    } else {
      markerRef.current = L.marker(pos, { icon: makeMarkerIcon(), draggable: true })
        .addTo(map)
        .on('dragend', () => {
          const ll = markerRef.current?.getLatLng();
          if (ll) onLatLonChange(ll.lat.toFixed(6), ll.lng.toFixed(6));
        });
    }
    if (circleRef.current) {
      circleRef.current.setLatLng(pos);
      circleRef.current.setRadius(r);
    } else {
      circleRef.current = L.circle(pos, {
        radius: r,
        color: RADIUS_COLOR,
        fillColor: RADIUS_COLOR,
        fillOpacity: 0.12,
        weight: 2,
      }).addTo(map);
    }
  }, [onLatLonChange]);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [latitude, longitude],
      zoom: 16,
      scrollWheelZoom: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(map);

    map.on('click', (e: L.LeafletMouseEvent) => {
      onLatLonChange(e.latlng.lat.toFixed(6), e.latlng.lng.toFixed(6));
    });

    syncLayers(map, latitude, longitude, radius);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
      circleRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- init once per mount
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    syncLayers(map, latitude, longitude, radius);
    map.panTo([latitude, longitude], { animate: true, duration: 0.25 });
  }, [latitude, longitude, radius, syncLayers]);

  const useMyLocation = () => {
    if (!navigator.geolocation || locatingRef.current) return;
    locatingRef.current = true;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        onLatLonChange(
          pos.coords.latitude.toFixed(6),
          pos.coords.longitude.toFixed(6),
        );
        locatingRef.current = false;
      },
      () => {
        locatingRef.current = false;
      },
      { enableHighAccuracy: true, timeout: 12_000 },
    );
  };

  return (
    <Box>
      <Box sx={{ mb: 1, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1, flexWrap: 'wrap' }}>
        <Typography variant="caption" color="text.secondary">
          {ar.classrooms.mapHint}
        </Typography>
        <Button
          size="small"
          variant="outlined"
          startIcon={<MyLocationRounded sx={{ fontSize: 16 }} />}
          onClick={useMyLocation}
          sx={{ textTransform: 'none', fontWeight: 600, flexShrink: 0 }}
        >
          {ar.classrooms.useMyLocation}
        </Button>
      </Box>
      <Box
        ref={containerRef}
        sx={{
          height,
          width: '100%',
          borderRadius: 2,
          overflow: 'hidden',
          border: 1,
          borderColor: 'divider',
          '& .leaflet-container': { fontFamily: 'inherit' },
        }}
      />
      <Typography
        variant="caption"
        sx={{
          mt: 0.75,
          display: 'block',
          color: 'text.secondary',
          fontFamily: "'IBM Plex Mono', monospace",
        }}
      >
        {latitude.toFixed(5)}, {longitude.toFixed(5)}
      </Typography>
    </Box>
  );
}
