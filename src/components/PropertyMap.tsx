import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Crosshair, Maximize2, LocateFixed } from 'lucide-react';
import type { Property } from '../types';
import { formatPrice } from '../data/mockData';
import {
  Coordinates,
  NAUSHERA_CENTER,
  formatShortMarkerPrice,
  getPropertyCoordinates,
} from '../utils/propertyCoordinates';
import { AppLanguage, useLanguage } from '../context/LanguageContext';
import { translateToUrdu } from '../i18n/urDictionary';

export interface PropertyMapProps {
  properties: Property[];
  /** Currently selected / highlighted property ID */
  selectedPropertyId?: string | null;
  /** Called when a user clicks a marker */
  onSelectProperty?: (propertyId: string) => void;
  /** Called when a user clicks "View Full Details" inside a marker popup */
  onOpenDetails?: (propertyId: string) => void;
  /** Optional single-property focus mode (used on Property Details pages) */
  mode?: 'list' | 'single';
  /** Optional explicit center for location-based search */
  searchCenter?: Coordinates | null;
  /** Optional radius in km drawn as a gold ring around searchCenter */
  searchRadiusKm?: number | null;
  /** Label shown inside the map search center marker */
  searchCenterLabel?: string | null;
  /** Show "Near Me" button that requests browser geolocation */
  onRequestLocation?: () => void;
  locatingUser?: boolean;
  /** Responsive height class (default tailored for both mobile and desktop) */
  heightClassName?: string;
  /** Extra CSS classes for the outer wrapper */
  className?: string;
  /** Hide legend bar for compact embeds */
  showLegend?: boolean;
}

const FALLBACK_POPUP_IMG = '/assets/aistudio/House13_408f2aaa.jpeg';

function escapeHtml(raw: string): string {
  return String(raw ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function sanitizeImageUrl(url?: string): string {
  if (!url) return FALLBACK_POPUP_IMG;
  const trimmed = url.trim();
  if (
    trimmed.startsWith('/') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('data:image/')
  ) {
    return trimmed;
  }
  return FALLBACK_POPUP_IMG;
}

function buildPopupHtml(property: Property, showDetailsButton: boolean, language: AppLanguage): string {
  const isUr = language === 'ur';
  const tr = (text: string) => (isUr ? translateToUrdu(text) ?? text : text);
  const img = escapeHtml(sanitizeImageUrl(property.images?.[0]));
  const title = escapeHtml(property.title);
  const location = escapeHtml(isUr ? tr(property.location) : property.location);
  const type = escapeHtml(tr(property.type));
  const purposeLabel = property.purpose === 'sale' ? tr('For Sale') : tr('For Rent');
  const purposeBadgeStyle =
    property.purpose === 'sale'
      ? 'background:#0E2B20;color:#DFB75B;'
      : 'background:#936E1E;color:#FEFCF8;';
  const rawPrice = formatPrice(property.price, property.purpose, property.currency);
  const priceText = escapeHtml(isUr ? tr(rawPrice) : rawPrice);
  const areaText = escapeHtml(`${Number(property.coveredAreaSqft || 0).toLocaleString()} ${isUr ? 'مربع فٹ' : 'sq ft'}`);
  const safeId = escapeHtml(property.id);
  const bedsLabel = isUr ? `${Number(property.bedrooms || 0)} بیڈز` : `${Number(property.bedrooms || 0)} Beds`;
  const bathsLabel = isUr ? `${Number(property.bathrooms || 0)} باتھ` : `${Number(property.bathrooms || 0)} Baths`;
  const detailsLabel = isUr ? 'پراپرٹی کی تفصیلات دیکھیں &larr;' : 'View Property Details &rarr;';
  const dirAttr = isUr ? 'dir="rtl"' : 'dir="ltr"';
  const alignStyle = isUr ? 'text-align:right;' : 'text-align:left;';

  const detailsBtn = showDetailsButton
    ? `<button
         type="button"
         data-property-details-id="${safeId}"
         style="margin-top:10px;width:100%;padding:8px 12px;border-radius:10px;background:#0E2B20;color:#FBF8F1;font-size:12px;font-weight:700;border:none;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:6px;"
       >
         ${detailsLabel}
       </button>`
    : '';

  return `
    <div ${dirAttr} style="font-family:${isUr ? "'Noto Sans Arabic'," : ''}'Space Grotesk',ui-sans-serif,system-ui,sans-serif;background:#FEFCF8;color:#1C1F1D;${alignStyle}">
      <div style="position:relative;height:132px;width:100%;background:#111413;overflow:hidden;">
        <img
          src="${img}"
          alt="${title}"
          onerror="this.onerror=null;this.src='${FALLBACK_POPUP_IMG}';"
          style="width:100%;height:100%;object-fit:cover;display:block;"
        />
        <span style="position:absolute;top:10px;${isUr ? 'right' : 'left'}:10px;padding:3px 9px;border-radius:9999px;font-size:10px;font-weight:700;letter-spacing:0.02em;${purposeBadgeStyle}">
          ${purposeLabel}
        </span>
        <span style="position:absolute;bottom:8px;${isUr ? 'right' : 'left'}:10px;padding:2px 8px;border-radius:8px;font-size:10px;font-weight:600;background:rgba(17,20,19,0.72);color:#FBF8F1;">
          ${type}
        </span>
      </div>
      <div style="padding:12px 13px 13px;">
        <div style="font-size:15px;font-weight:700;color:#0E2B20;line-height:1.25;">${priceText}</div>
        <div style="font-size:13px;font-weight:700;color:#1C1F1D;margin-top:4px;line-height:1.3;">${title}</div>
        <div style="font-size:11px;color:#525954;margin-top:3px;line-height:1.35;">${location}</div>
        <div style="margin-top:9px;padding-top:8px;border-top:1px solid #E6DEC9;display:flex;align-items:center;justify-content:space-between;font-size:11px;font-weight:600;color:#2B302D;">
          <span>${bedsLabel}</span>
          <span style="color:#C5CAC6;">&bull;</span>
          <span>${bathsLabel}</span>
          <span style="color:#C5CAC6;">&bull;</span>
          <span>${areaText}</span>
        </div>
        ${detailsBtn}
      </div>
    </div>
  `;
}

export const PropertyMap: React.FC<PropertyMapProps> = ({
  properties,
  selectedPropertyId = null,
  onSelectProperty,
  onOpenDetails,
  mode = 'list',
  searchCenter = null,
  searchRadiusKm = null,
  searchCenterLabel = null,
  onRequestLocation,
  locatingUser = false,
  heightClassName = 'h-[360px] sm:h-[460px] lg:h-[600px]',
  className = '',
  showLegend = true,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const overlayLayerRef = useRef<L.LayerGroup | null>(null);
  const markerByIdRef = useRef<Map<string, L.Marker>>(new Map());
  const onSelectRef = useRef(onSelectProperty);
  const onOpenDetailsRef = useRef(onOpenDetails);
  const [mapReady, setMapReady] = useState(false);
  const { language } = useLanguage();

  onSelectRef.current = onSelectProperty;
  onOpenDetailsRef.current = onOpenDetails;

  const positioned = useMemo(
    () =>
      properties.map((property) => ({
        property,
        coords: getPropertyCoordinates(property),
      })),
    [properties]
  );

  // Initialize Leaflet map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [NAUSHERA_CENTER.lat, NAUSHERA_CENTER.lng],
      zoom: mode === 'single' ? 15 : 13,
      scrollWheelZoom: mode !== 'single',
      zoomControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors',
      maxZoom: 19,
    }).addTo(map);

    overlayLayerRef.current = L.layerGroup().addTo(map);
    markersLayerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;
    setMapReady(true);

    // Handle click delegation for popup "View Property Details" button
    const onPopupOpen = (ev: L.PopupEvent) => {
      const el = ev.popup.getElement();
      if (!el) return;
      const btn = el.querySelector<HTMLButtonElement>('[data-property-details-id]');
      if (!btn) return;
      btn.onclick = (clickEv) => {
        clickEv.preventDefault();
        clickEv.stopPropagation();
        const pid = btn.getAttribute('data-property-details-id');
        if (pid && onOpenDetailsRef.current) {
          onOpenDetailsRef.current(pid);
        }
      };
    };
    map.on('popupopen', onPopupOpen);

    // ResizeObserver guarantees crisp tiles on mobile rotation / view toggles
    const resizeObserver = new ResizeObserver(() => {
      map.invalidateSize({ animate: false });
    });
    resizeObserver.observe(containerRef.current);

    // Initial deferred invalidate for flex/grid transitions
    const t = window.setTimeout(() => map.invalidateSize({ animate: false }), 120);

    return () => {
      window.clearTimeout(t);
      resizeObserver.disconnect();
      map.off('popupopen', onPopupOpen);
      map.remove();
      mapRef.current = null;
      markersLayerRef.current = null;
      overlayLayerRef.current = null;
      markerByIdRef.current.clear();
      setMapReady(false);
    };
  }, [mode]);

  // Helper to fit bounds cleanly to current markers + optional search circle
  const fitAllMarkers = () => {
    const map = mapRef.current;
    if (!map) return;

    const points: L.LatLngExpression[] = positioned.map(({ coords }) => [coords.lat, coords.lng]);
    if (searchCenter) {
      points.push([searchCenter.lat, searchCenter.lng]);
    }

    if (points.length === 0) {
      map.setView([NAUSHERA_CENTER.lat, NAUSHERA_CENTER.lng], 13);
      return;
    }

    if (points.length === 1 && !searchRadiusKm) {
      map.setView(points[0], mode === 'single' ? 15 : 14);
      return;
    }

    const bounds = L.latLngBounds(points);
    if (searchCenter && searchRadiusKm && searchRadiusKm > 0) {
      const tempCircle = L.circle([searchCenter.lat, searchCenter.lng], {
        radius: searchRadiusKm * 1000,
      }).addTo(map);
      bounds.extend(tempCircle.getBounds());
      map.removeLayer(tempCircle);
    }

    map.fitBounds(bounds, { padding: [46, 46], maxZoom: mode === 'single' ? 15 : 15 });
  };

  // Sync markers, search circle, and bounds
  useEffect(() => {
    const map = mapRef.current;
    const markerLayer = markersLayerRef.current;
    const overlayLayer = overlayLayerRef.current;
    if (!mapReady || !map || !markerLayer || !overlayLayer) return;

    markerLayer.clearLayers();
    overlayLayer.clearLayers();
    markerByIdRef.current.clear();

    // Draw search center marker & radius ring when active
    if (searchCenter) {
      if (searchRadiusKm && searchRadiusKm > 0) {
        L.circle([searchCenter.lat, searchCenter.lng], {
          radius: searchRadiusKm * 1000,
          color: '#C89B3C',
          weight: 2,
          dashArray: '6, 6',
          fillColor: '#DFB75B',
          fillOpacity: 0.14,
        }).addTo(overlayLayer);
      }

      const centerIcon = L.divIcon({
        className: 'se-center-marker-wrap',
        html: `<div style="width:16px;height:16px;border-radius:9999px;background:#DFB75B;border:3px solid #0E2B20;box-shadow:0 0 0 5px rgba(223,183,91,0.35);transform:translate(-50%,-50%);"></div>`,
        iconSize: [0, 0],
        iconAnchor: [0, 0],
      });

      const centerMarker = L.marker([searchCenter.lat, searchCenter.lng], {
        icon: centerIcon,
        zIndexOffset: 500,
      }).addTo(overlayLayer);

      if (searchCenterLabel) {
        centerMarker.bindTooltip(escapeHtml(searchCenterLabel), {
          direction: 'top',
          offset: [0, -10],
          opacity: 0.95,
        });
      }
    }

    // Add interactive property markers
    positioned.forEach(({ property, coords }) => {
      const isSelected = selectedPropertyId === property.id;
      const isPrimarySingle = mode === 'single' && property.id === (selectedPropertyId ?? properties[0]?.id);
      const shortLabel = formatShortMarkerPrice(property.price, property.purpose);

      const classes = [
        'se-price-marker',
        property.purpose === 'sale' ? 'se-price-marker--sale' : 'se-price-marker--rent',
        isSelected || isPrimarySingle ? 'se-price-marker--active' : '',
      ]
        .filter(Boolean)
        .join(' ');

      const icon = L.divIcon({
        className: 'se-marker-host',
        html: `<div class="${classes}"><span class="se-pin-dot"></span><span>${escapeHtml(shortLabel)}</span></div>`,
        iconSize: [0, 0],
        iconAnchor: [0, 0],
        popupAnchor: [0, -34],
      });

      const marker = L.marker([coords.lat, coords.lng], {
        icon,
        zIndexOffset: isSelected || isPrimarySingle ? 1000 : property.purpose === 'sale' ? 200 : 150,
        title: property.title,
      });

      marker.bindPopup(
        buildPopupHtml(
          property,
          Boolean(onOpenDetails) && !(mode === 'single' && isPrimarySingle),
          language
        ),
        {
          maxWidth: 280,
          minWidth: 260,
          closeButton: true,
          autoPanPadding: [28, 28],
        }
      );

      marker.on('click', () => {
        if (onSelectRef.current) onSelectRef.current(property.id);
      });

      marker.addTo(markerLayer);
      markerByIdRef.current.set(property.id, marker);
    });

    fitAllMarkers();

    // Auto-open popup in single-property detail mode
    if (mode === 'single' && properties[0]) {
      const primaryMarker = markerByIdRef.current.get(selectedPropertyId ?? properties[0].id);
      if (primaryMarker) {
        window.setTimeout(() => {
          primaryMarker.openPopup();
        }, 160);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mapReady, positioned, searchCenter?.lat, searchCenter?.lng, searchRadiusKm, searchCenterLabel, mode, language]);

  // Smoothly highlight & open popup when selectedPropertyId changes from list interaction
  useEffect(() => {
    const map = mapRef.current;
    if (!mapReady || !map || !selectedPropertyId || mode === 'single') return;

    // Refresh marker active styling without resetting zoom
    positioned.forEach(({ property }) => {
      const marker = markerByIdRef.current.get(property.id);
      if (!marker) return;
      const isSelected = property.id === selectedPropertyId;
      const shortLabel = formatShortMarkerPrice(property.price, property.purpose);
      const classes = [
        'se-price-marker',
        property.purpose === 'sale' ? 'se-price-marker--sale' : 'se-price-marker--rent',
        isSelected ? 'se-price-marker--active' : '',
      ]
        .filter(Boolean)
        .join(' ');
      marker.setIcon(
        L.divIcon({
          className: 'se-marker-host',
          html: `<div class="${classes}"><span class="se-pin-dot"></span><span>${escapeHtml(shortLabel)}</span></div>`,
          iconSize: [0, 0],
          iconAnchor: [0, 0],
          popupAnchor: [0, -34],
        })
      );
      marker.setZIndexOffset(isSelected ? 1000 : 200);
    });

    const target = markerByIdRef.current.get(selectedPropertyId);
    if (target) {
      map.panTo(target.getLatLng(), { animate: true, duration: 0.4 });
      target.openPopup();
    }
  }, [selectedPropertyId, mapReady, positioned, mode]);

  const saleCount = useMemo(
    () => properties.filter((p) => p.purpose === 'sale').length,
    [properties]
  );
  const rentCount = useMemo(
    () => properties.filter((p) => p.purpose === 'rent').length,
    [properties]
  );

  return (
    <div
      className={`relative rounded-2xl overflow-hidden border border-[#E6DEC9] bg-[#FEFCF8] shadow-sm ${className}`}
    >
      {/* Top Floating Controls */}
      <div className="pointer-events-none absolute top-3 right-3 z-[400] flex flex-col sm:flex-row gap-2">
        {onRequestLocation && (
          <button
            type="button"
            onClick={onRequestLocation}
            disabled={locatingUser}
            className="pointer-events-auto inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FEFCF8]/95 backdrop-blur border border-[#E6DEC9] text-xs font-semibold text-[#0E2B20] shadow-md hover:bg-[#0E2B20] hover:text-[#DFB75B] transition-colors disabled:opacity-60"
            title="Find properties near your current location"
          >
            <LocateFixed className={`w-3.5 h-3.5 ${locatingUser ? 'animate-pulse' : ''}`} />
            <span>{locatingUser ? 'Locating...' : 'Near Me'}</span>
          </button>
        )}
        <button
          type="button"
          onClick={fitAllMarkers}
          className="pointer-events-auto inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FEFCF8]/95 backdrop-blur border border-[#E6DEC9] text-xs font-semibold text-[#0E2B20] shadow-md hover:bg-[#0E2B20] hover:text-[#DFB75B] transition-colors"
          title="Fit all visible markers"
        >
          {mode === 'single' ? (
            <>
              <Crosshair className="w-3.5 h-3.5" />
              <span>Re-center</span>
            </>
          ) : (
            <>
              <Maximize2 className="w-3.5 h-3.5" />
              <span>Fit All</span>
            </>
          )}
        </button>
      </div>

      {/* Leaflet Canvas */}
      <div
        ref={containerRef}
        className={`w-full ${heightClassName}`}
        aria-label="Interactive OpenStreetMap showing Smart Estate AI property locations"
      />

      {/* Empty Overlay */}
      {properties.length === 0 && (
        <div className="pointer-events-none absolute inset-0 z-[350] flex items-center justify-center bg-[#FBF8F1]/65 backdrop-blur-[1px] p-4">
          <div className="bg-[#FEFCF8] border border-[#E6DEC9] rounded-2xl px-5 py-4 text-center shadow-lg max-w-xs">
            <p className="text-sm font-bold text-[#1C1F1D]">No properties in this area</p>
            <p className="text-xs text-[#525954] mt-1">
              Expand your search radius or reset filters to show listings on the map.
            </p>
          </div>
        </div>
      )}

      {/* Legend Bar */}
      {showLegend && (
        <div className="px-4 py-2.5 bg-[#FEFCF8] border-t border-[#E6DEC9] flex flex-wrap items-center justify-between gap-2 text-xs text-[#525954]">
          <div className="flex flex-wrap items-center gap-4">
            {(mode === 'list' ? saleCount > 0 || rentCount === 0 : properties[0]?.purpose === 'sale') && (
              <span className="inline-flex items-center gap-1.5 font-medium text-[#1C1F1D]">
                <span className="w-3 h-3 rounded-full bg-[#0E2B20] border border-[#DFB75B] inline-block" />
                For Sale{mode === 'list' ? ` (${saleCount})` : ''}
              </span>
            )}
            {(mode === 'list' ? rentCount > 0 : properties[0]?.purpose === 'rent') && (
              <span className="inline-flex items-center gap-1.5 font-medium text-[#1C1F1D]">
                <span className="w-3 h-3 rounded-full bg-[#936E1E] border border-[#0E2B20] inline-block" />
                For Rent{mode === 'list' ? ` (${rentCount})` : ''}
              </span>
            )}
            {searchCenter && searchRadiusKm && (
              <span className="inline-flex items-center gap-1.5 font-medium text-[#936E1E]">
                <span className="w-3 h-3 rounded-full bg-[#DFB75B]/30 border border-dashed border-[#C89B3C] inline-block" />
                Within {searchRadiusKm} km
              </span>
            )}
          </div>
          <span className="text-[11px] text-[#6B736D] tabular-nums">
            {mode === 'single'
              ? 'Click pin for summary · OpenStreetMap'
              : `${properties.length} ${properties.length === 1 ? 'listing' : 'listings'} mapped · Click a price pin`}
          </span>
        </div>
      )}
    </div>
  );
};
