import type { Property } from '../types';

export interface Coordinates {
  lat: number;
  lng: number;
}

/**
 * Real-world center of Naushera, Soon Valley (Khushab District, Punjab, Pakistan).
 */
export const NAUSHERA_CENTER: Coordinates = {
  lat: 32.5689,
  lng: 72.1531,
};

/**
 * Area / mohalla anchor coordinates around Naushera, Soon Valley.
 */
export const AREA_COORDINATES: Record<string, Coordinates> = {
  'Mohalla Qazian Wala': { lat: 32.5712, lng: 72.1486 },
  'Mohalla Jurwal': { lat: 32.5736, lng: 72.1558 },
  'Mohalla Sadal': { lat: 32.5664, lng: 72.1604 },
  'Mohalla Radnal': { lat: 32.5632, lng: 72.1502 },
  'Naushera Main Bazar': { lat: 32.5689, lng: 72.1531 },
  'Sakesar Road, Naushera': { lat: 32.5656, lng: 72.1384 },
  'Mohalla Awan Abad': { lat: 32.5618, lng: 72.1578 },
  'Khabaki Road, Soon Valley': { lat: 32.5784, lng: 72.1715 },
  'Uchali View, Naushera': { lat: 32.5625, lng: 72.1268 },
  'Surraki Road, Soon Valley': { lat: 32.5548, lng: 72.1624 },
};

/**
 * Unique, non-overlapping map coordinates assigned to the 18 seeded listings.
 */
export const PROPERTY_DEFAULT_COORDINATES: Record<string, Coordinates> = {
  'prop-101': { lat: 32.5721, lng: 72.1471 },
  'prop-102': { lat: 32.5749, lng: 72.1544 },
  'prop-103': { lat: 32.5674, lng: 72.1621 },
  'prop-104': { lat: 32.5622, lng: 72.1485 },
  'prop-105': { lat: 32.5656, lng: 72.1384 },
  'prop-106': { lat: 32.5702, lng: 72.1456 },
  'prop-107': { lat: 32.5732, lng: 72.1582 },
  'prop-108': { lat: 32.5651, lng: 72.1612 },
  'prop-109': { lat: 32.5625, lng: 72.1268 },
  'prop-110': { lat: 32.5639, lng: 72.1516 },
  'prop-111': { lat: 32.5796, lng: 72.1734 },
  'prop-112': { lat: 32.5618, lng: 72.1578 },
  'prop-113': { lat: 32.5689, lng: 72.1531 },
  'prop-114': { lat: 32.5548, lng: 72.1624 },
  'prop-115': { lat: 32.5718, lng: 72.1503 },
  'prop-116': { lat: 32.5768, lng: 72.1691 },
  'prop-117': { lat: 32.5682, lng: 72.1588 },
  'prop-118': { lat: 32.5611, lng: 72.1519 },
};

function hashOffset(input: string): { dLat: number; dLng: number } {
  let h = 0;
  for (let i = 0; i < input.length; i += 1) {
    h = (h * 31 + input.charCodeAt(i)) | 0;
  }
  const latStep = (((Math.abs(h) % 21) - 10) / 10) * 0.0022;
  const lngStep = (((Math.abs(h >> 5) % 21) - 10) / 10) * 0.0026;
  return { dLat: latStep, dLng: lngStep };
}

export function isValidCoordinate(lat: unknown, lng: unknown): boolean {
  const nLat = Number(lat);
  const nLng = Number(lng);
  return (
    Number.isFinite(nLat) &&
    Number.isFinite(nLng) &&
    nLat >= -90 &&
    nLat <= 90 &&
    nLng >= -180 &&
    nLng <= 180 &&
    !(nLat === 0 && nLng === 0)
  );
}

export function getAreaCoordinates(areaName?: string | null): Coordinates {
  if (!areaName) return NAUSHERA_CENTER;
  const clean = areaName.trim();
  if (AREA_COORDINATES[clean]) return AREA_COORDINATES[clean];
  const lower = clean.toLowerCase();
  const match = Object.entries(AREA_COORDINATES).find(
    ([key]) => lower.includes(key.toLowerCase()) || key.toLowerCase().includes(lower)
  );
  return match ? match[1] : NAUSHERA_CENTER;
}

export function getPropertyCoordinates(
  property: Pick<Property, 'id' | 'city' | 'neighborhood' | 'location' | 'latitude' | 'longitude'>
): Coordinates {
  if (isValidCoordinate(property.latitude, property.longitude)) {
    return { lat: Number(property.latitude), lng: Number(property.longitude) };
  }

  if (property.id && PROPERTY_DEFAULT_COORDINATES[property.id]) {
    return PROPERTY_DEFAULT_COORDINATES[property.id];
  }

  const base = getAreaCoordinates(property.city || property.neighborhood || property.location);
  const offset = hashOffset(property.id || property.location || property.city || 'default');
  return {
    lat: Number((base.lat + offset.dLat).toFixed(6)),
    lng: Number((base.lng + offset.dLng).toFixed(6)),
  };
}

/**
 * Great-circle distance between two coordinates in kilometers.
 */
export function haversineDistanceKm(a: Coordinates, b: Coordinates): number {
  const R = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);

  const sinDLat = Math.sin(dLat / 2);
  const sinDLng = Math.sin(dLng / 2);
  const h = sinDLat * sinDLat + Math.cos(lat1) * Math.cos(lat2) * sinDLng * sinDLng;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function formatShortMarkerPrice(price: number, purpose: 'sale' | 'rent'): string {
  if (purpose === 'rent') {
    if (price >= 100000) return `${(price / 100000).toFixed(1)}L/m`;
    return `${Math.round(price / 1000)}K/m`;
  }
  if (price >= 10000000) {
    const cr = price / 10000000;
    return `${cr >= 10 ? cr.toFixed(1) : cr.toFixed(2).replace(/\.00$/, '')} Cr`;
  }
  if (price >= 100000) {
    return `${Math.round(price / 100000)} L`;
  }
  return `Rs.${Math.round(price / 1000)}K`;
}
