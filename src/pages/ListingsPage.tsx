import React, { useEffect, useMemo, useState } from 'react';
import {
  Search,
  SlidersHorizontal,
  RotateCcw,
  Home,
  ArrowLeftRight,
  MapPin,
  LayoutGrid,
  Map as MapIcon,
  Columns2,
  LocateFixed,
  X,
} from 'lucide-react';
import { CITIES } from '../data/mockData';
import { useApp } from '../context/AppContext';
import { PropertyCard } from '../components/PropertyCard';
import { PropertyMap } from '../components/PropertyMap';
import {
  Coordinates,
  AREA_COORDINATES,
  getAreaCoordinates,
  getPropertyCoordinates,
  haversineDistanceKm,
} from '../utils/propertyCoordinates';

interface ListingsPageProps {
  purpose: 'sale' | 'rent';
}

type ViewMode = 'split' | 'map' | 'grid';

export const ListingsPage: React.FC<ListingsPageProps> = ({ purpose }) => {
  const { properties, filterPreset, clearFilterPreset, navigate, showToast } = useApp();

  const [query, setQuery] = useState(filterPreset.search ?? '');
  const [city, setCity] = useState(filterPreset.city ?? '');
  const [type, setType] = useState(filterPreset.type ?? '');
  const [bedrooms, setBedrooms] = useState('');
  const [priceRange, setPriceRange] = useState(filterPreset.priceRange ?? '');
  const [furnished, setFurnished] = useState('');
  const [sortBy, setSortBy] = useState<'newest' | 'price-asc' | 'price-desc' | 'area-desc' | 'distance'>('newest');

  // Map & location-based search state
  const [viewMode, setViewMode] = useState<ViewMode>('split');
  const [selectedMapId, setSelectedMapId] = useState<string | null>(null);
  const [locationSearchInput, setLocationSearchInput] = useState('');
  const [searchCenter, setSearchCenter] = useState<Coordinates | null>(null);
  const [searchCenterLabel, setSearchCenterLabel] = useState<string | null>(null);
  const [radiusKm, setRadiusKm] = useState<number>(0); // 0 = no radius restriction
  const [locating, setLocating] = useState(false);
  const [geocoding, setGeocoding] = useState(false);

  useEffect(() => {
    if (filterPreset.city || filterPreset.type || filterPreset.priceRange || filterPreset.search) {
      setCity(filterPreset.city ?? '');
      setType(filterPreset.type ?? '');
      setPriceRange(filterPreset.priceRange ?? '');
      setQuery(filterPreset.search ?? '');
      if (filterPreset.city && AREA_COORDINATES[filterPreset.city]) {
        setSearchCenter(AREA_COORDINATES[filterPreset.city]);
        setSearchCenterLabel(filterPreset.city);
      }
      clearFilterPreset();
    }
  }, [filterPreset, clearFilterPreset]);

  // Reset highlighted marker when switching Buy <-> Rent
  useEffect(() => {
    setSelectedMapId(null);
  }, [purpose]);

  const handleCityChange = (nextCity: string) => {
    setCity(nextCity);
    if (nextCity && AREA_COORDINATES[nextCity]) {
      setSearchCenter(AREA_COORDINATES[nextCity]);
      setSearchCenterLabel(nextCity);
    } else if (!nextCity && !locationSearchInput.trim()) {
      setSearchCenter(null);
      setSearchCenterLabel(null);
      setRadiusKm(0);
      if (sortBy === 'distance') setSortBy('newest');
    }
  };

  const handleLocationSearchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const raw = locationSearchInput.trim();
    if (!raw) {
      setSearchCenter(null);
      setSearchCenterLabel(null);
      setRadiusKm(0);
      return;
    }

    // 1. Check local Soon Valley neighborhoods first (instant, zero latency)
    const lower = raw.toLowerCase();
    const matchedArea = Object.entries(AREA_COORDINATES).find(
      ([name]) => name.toLowerCase().includes(lower) || lower.includes(name.toLowerCase())
    );
    if (matchedArea) {
      setSearchCenter(matchedArea[1]);
      setSearchCenterLabel(matchedArea[0]);
      setCity(matchedArea[0]);
      if (radiusKm === 0) setRadiusKm(2);
      setSortBy('distance');
      if (viewMode === 'grid') setViewMode('split');
      showToast(`Map centered on ${matchedArea[0]}.`, 'info');
      return;
    }

    // 2. Fallback to OpenStreetMap Nominatim geocoding
    setGeocoding(true);
    try {
      const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(
        `${raw}, Soon Valley, Punjab, Pakistan`
      )}`;
      const res = await fetch(url, {
        headers: { Accept: 'application/json' },
      });
      if (!res.ok) throw new Error('Geocoding unavailable');
      const data = (await res.json()) as Array<{ lat: string; lon: string; display_name: string }>;
      if (data.length > 0) {
        const coords: Coordinates = {
          lat: Number(data[0].lat),
          lng: Number(data[0].lon),
        };
        const shortLabel = data[0].display_name.split(',').slice(0, 2).join(', ');
        setSearchCenter(coords);
        setSearchCenterLabel(shortLabel || raw);
        setCity('');
        if (radiusKm === 0) setRadiusKm(5);
        setSortBy('distance');
        if (viewMode === 'grid') setViewMode('split');
        showToast(`Showing properties near ${shortLabel || raw}.`, 'info');
      } else {
        // Fallback: filter text query directly so user still gets matching listings
        setQuery(raw);
        const areaFallback = getAreaCoordinates(raw);
        setSearchCenter(areaFallback);
        setSearchCenterLabel(raw);
        showToast(`No exact map pin found for "${raw}". Filtering listings by keyword.`, 'info');
      }
    } catch {
      setQuery(raw);
      showToast('Location lookup unavailable offline. Filtering listings by keyword.', 'info');
    } finally {
      setGeocoding(false);
    }
  };

  const handleUseMyLocation = () => {
    if (!navigator.geolocation) {
      showToast('Geolocation is not supported in this browser.', 'error');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        setSearchCenter({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setSearchCenterLabel('Your Current Location');
        setCity('');
        if (radiusKm === 0) setRadiusKm(5);
        setSortBy('distance');
        if (viewMode === 'grid') setViewMode('split');
        showToast('Map centered on your current location.', 'success');
      },
      () => {
        setLocating(false);
        showToast('Could not access your location. Select a neighborhood instead.', 'error');
      },
      { enableHighAccuracy: false, timeout: 8000 }
    );
  };

  const clearLocationFilter = () => {
    setLocationSearchInput('');
    setSearchCenter(null);
    setSearchCenterLabel(null);
    setRadiusKm(0);
    setCity('');
    if (sortBy === 'distance') setSortBy('newest');
  };

  const filteredWithDistance = useMemo(() => {
    const base = properties
      .filter((p) => p.purpose === purpose && p.listingStatus !== 'Rejected')
      .filter((p) => {
        if (query.trim()) {
          const q = query.toLowerCase();
          if (
            !p.title.toLowerCase().includes(q) &&
            !p.location.toLowerCase().includes(q) &&
            !p.city.toLowerCase().includes(q) &&
            !p.neighborhood.toLowerCase().includes(q) &&
            !p.type.toLowerCase().includes(q)
          ) {
            return false;
          }
        }
        if (city && p.city !== city) return false;
        if (type && p.type !== type) return false;
        if (bedrooms && p.bedrooms < Number(bedrooms)) return false;
        if (furnished && p.furnished !== furnished) return false;
        if (priceRange) {
          const [minS, maxS] = priceRange.split('-');
          const min = Number(minS);
          const max = Number(maxS);
          if (p.price < min || p.price > max) return false;
        }
        return true;
      })
      .map((p) => ({
        property: p,
        distanceKm: searchCenter
          ? haversineDistanceKm(searchCenter, getPropertyCoordinates(p))
          : null,
      }))
      .filter((item) => {
        if (searchCenter && radiusKm > 0 && item.distanceKm !== null) {
          return item.distanceKm <= radiusKm;
        }
        return true;
      });

    return base.sort((a, b) => {
      if (sortBy === 'distance' && a.distanceKm !== null && b.distanceKm !== null) {
        return a.distanceKm - b.distanceKm;
      }
      if (sortBy === 'price-asc') return a.property.price - b.property.price;
      if (sortBy === 'price-desc') return b.property.price - a.property.price;
      if (sortBy === 'area-desc') return b.property.coveredAreaSqft - a.property.coveredAreaSqft;
      return b.property.createdAt.localeCompare(a.property.createdAt);
    });
  }, [
    properties,
    purpose,
    query,
    city,
    type,
    bedrooms,
    furnished,
    priceRange,
    sortBy,
    searchCenter,
    radiusKm,
  ]);

  const filtered = useMemo(
    () => filteredWithDistance.map((item) => item.property),
    [filteredWithDistance]
  );

  const resetFilters = () => {
    setQuery('');
    setCity('');
    setType('');
    setBedrooms('');
    setPriceRange('');
    setFurnished('');
    setLocationSearchInput('');
    setSearchCenter(null);
    setSearchCenterLabel(null);
    setRadiusKm(0);
    setSelectedMapId(null);
    setSortBy('newest');
  };

  const priceOptions =
    purpose === 'sale'
      ? [
          ['0-12000000', 'Under Rs. 1.2 Crore'],
          ['12000000-25000000', 'Rs. 1.2 – 2.5 Crore'],
          ['25000000-999999999', 'Rs. 2.5 Crore+'],
        ]
      : [
          ['0-40000', 'Under Rs. 40,000 / mo'],
          ['40000-80000', 'Rs. 40,000 – 80,000 / mo'],
          ['80000-9999999', 'Rs. 80,000+ / mo'],
        ];

  return (
    <div className="bg-[#FBF8F1] min-h-screen py-10">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8">
        {/* Page Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-8 border-b border-[#E6DEC9]">
          <div>
            <p className="text-sm font-semibold text-[#936E1E]">
              {purpose === 'sale' ? 'Sales Marketplace' : 'Rental Directory'}
            </p>
            <h1 className="text-3xl sm:text-4xl font-bold text-[#1C1F1D] mt-1">
              {purpose === 'sale' ? 'Buy Property' : 'Rent Property'}
            </h1>
            <p className="text-sm text-[#525954] mt-2 max-w-2xl">
              {purpose === 'sale'
                ? 'Browse verified houses, villas, apartments, and bungalows on the interactive map with complete specifications.'
                : 'Explore monthly residential rentals by location on the map with furnishing status, facilities, and instant visit booking.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => navigate('compare')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#E6DEC9] bg-[#FEFCF8] text-sm font-semibold text-[#1C1F1D] hover:border-[#C89B3C] transition-colors"
            >
              <ArrowLeftRight className="w-4 h-4 text-[#936E1E]" />
              Compare Properties
            </button>
            <button
              type="button"
              onClick={() => navigate(purpose === 'sale' ? 'rent' : 'buy')}
              className="px-4 py-2.5 rounded-xl bg-[#0E2B20] text-[#FBF8F1] text-sm font-semibold hover:bg-[#143A2C] transition-colors"
            >
              Switch to {purpose === 'sale' ? 'Rentals' : 'For Sale'}
            </button>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="mt-6 bg-[#FEFCF8] rounded-2xl border border-[#E6DEC9] p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#0E2B20]">
              <SlidersHorizontal className="w-4 h-4 text-[#936E1E]" />
              <span>Filter, Search by Location &amp; Sort</span>
            </div>

            {/* View Switcher: Split / Map / Grid */}
            <div className="inline-flex items-center rounded-xl border border-[#E6DEC9] bg-[#FBF8F1] p-1">
              {(
                [
                  { id: 'split', label: 'Split', icon: Columns2 },
                  { id: 'map', label: 'Map', icon: MapIcon },
                  { id: 'grid', label: 'Grid', icon: LayoutGrid },
                ] as const
              ).map((tab) => {
                const Icon = tab.icon;
                const active = viewMode === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setViewMode(tab.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                      active
                        ? 'bg-[#0E2B20] text-[#DFB75B] shadow-sm'
                        : 'text-[#525954] hover:text-[#1C1F1D]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
            <label className="relative lg:col-span-2">
              <Search className="w-4 h-4 text-[#6B736D] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search title, area, neighborhood..."
                className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-[#E6DEC9] bg-[#FBF8F1] text-sm text-[#1C1F1D] focus:border-[#C89B3C] focus:outline-none"
              />
            </label>

            <select
              value={city}
              onChange={(e) => handleCityChange(e.target.value)}
              className="px-3 py-2.5 rounded-xl border border-[#E6DEC9] bg-[#FBF8F1] text-sm text-[#1C1F1D] focus:border-[#C89B3C] focus:outline-none"
              aria-label="Filter by location"
            >
              <option value="">All Locations</option>
              {CITIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <select
              value={type}
              onChange={(e) => setType(e.target.value)}
              className="px-3 py-2.5 rounded-xl border border-[#E6DEC9] bg-[#FBF8F1] text-sm text-[#1C1F1D] focus:border-[#C89B3C] focus:outline-none"
              aria-label="Filter by type"
            >
              <option value="">All Types</option>
              <option value="House">House</option>
              <option value="Villa">Villa</option>
              <option value="Apartment">Apartment</option>
              <option value="Penthouse">Penthouse</option>
              <option value="Bungalow">Bungalow</option>
              <option value="Cottage">Cottage</option>
            </select>

            <select
              value={priceRange}
              onChange={(e) => setPriceRange(e.target.value)}
              className="px-3 py-2.5 rounded-xl border border-[#E6DEC9] bg-[#FBF8F1] text-sm text-[#1C1F1D] focus:border-[#C89B3C] focus:outline-none"
              aria-label="Filter by price range"
            >
              <option value="">Any Price</option>
              {priceOptions.map(([val, label]) => (
                <option key={val} value={val}>
                  {label}
                </option>
              ))}
            </select>

            <select
              value={bedrooms}
              onChange={(e) => setBedrooms(e.target.value)}
              className="px-3 py-2.5 rounded-xl border border-[#E6DEC9] bg-[#FBF8F1] text-sm text-[#1C1F1D] focus:border-[#C89B3C] focus:outline-none"
              aria-label="Minimum bedrooms"
            >
              <option value="">Any Beds</option>
              <option value="2">2+ Bedrooms</option>
              <option value="3">3+ Bedrooms</option>
              <option value="4">4+ Bedrooms</option>
              <option value="5">5+ Bedrooms</option>
            </select>
          </div>

          {/* Location-Based Map Search Row */}
          <form
            onSubmit={handleLocationSearchSubmit}
            className="mt-3 pt-3 border-t border-[#E6DEC9] grid grid-cols-1 md:grid-cols-12 gap-2.5 items-center"
          >
            <label className="relative md:col-span-5">
              <MapPin className="w-4 h-4 text-[#936E1E] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={locationSearchInput}
                onChange={(e) => setLocationSearchInput(e.target.value)}
                placeholder="Search location on map (e.g. Sakesar Road, Khabaki, Mohalla Sadal)..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#E6DEC9] bg-[#FBF8F1] text-sm text-[#1C1F1D] focus:border-[#C89B3C] focus:outline-none"
              />
            </label>

            <select
              value={String(radiusKm)}
              onChange={(e) => setRadiusKm(Number(e.target.value))}
              className="md:col-span-2 px-3 py-2 rounded-xl border border-[#E6DEC9] bg-[#FBF8F1] text-xs font-medium text-[#1C1F1D] focus:border-[#C89B3C] focus:outline-none"
              aria-label="Search radius"
              disabled={!searchCenter}
            >
              <option value="0">Any Radius</option>
              <option value="1">Within 1 km</option>
              <option value="2">Within 2 km</option>
              <option value="5">Within 5 km</option>
              <option value="10">Within 10 km</option>
            </select>

            <div className="md:col-span-5 flex flex-wrap items-center gap-2">
              <button
                type="submit"
                disabled={geocoding}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0E2B20] text-[#FBF8F1] text-xs font-semibold hover:bg-[#143A2C] transition-colors disabled:opacity-60"
              >
                <Search className="w-3.5 h-3.5 text-[#DFB75B]" />
                {geocoding ? 'Searching...' : 'Search Area'}
              </button>
              <button
                type="button"
                onClick={handleUseMyLocation}
                disabled={locating}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#C89B3C]/60 bg-[#FAF1D8] text-[#0E2B20] text-xs font-semibold hover:bg-[#EDD089]/60 transition-colors disabled:opacity-60"
              >
                <LocateFixed className="w-3.5 h-3.5" />
                {locating ? 'Locating...' : 'Near Me'}
              </button>
              {searchCenterLabel && (
                <button
                  type="button"
                  onClick={clearLocationFilter}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#E6DEC9] bg-[#FBF8F1] text-[11px] font-semibold text-[#525954] hover:text-[#1C1F1D]"
                  title="Clear map location filter"
                >
                  <span className="truncate max-w-[140px]">{searchCenterLabel}</span>
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
          </form>

          {/* Meta & Sort Row */}
          <div className="mt-3 pt-3 border-t border-[#E6DEC9] flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-sm text-[#525954] tabular-nums">
                Showing <strong className="text-[#1C1F1D]">{filtered.length}</strong> properties
                {searchCenter && radiusKm > 0 && (
                  <span>
                    {' '}
                    within <strong className="text-[#936E1E]">{radiusKm} km</strong>
                  </span>
                )}
              </span>
              {purpose === 'rent' && (
                <select
                  value={furnished}
                  onChange={(e) => setFurnished(e.target.value)}
                  className="px-3 py-1.5 rounded-lg border border-[#E6DEC9] bg-[#FBF8F1] text-xs font-medium text-[#1C1F1D]"
                  aria-label="Furnishing status"
                >
                  <option value="">All Furnishing</option>
                  <option value="Furnished">Furnished</option>
                  <option value="Semi-Furnished">Semi-Furnished</option>
                  <option value="Unfurnished">Unfurnished</option>
                </select>
              )}
            </div>

            <div className="flex items-center gap-2">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                className="px-3 py-1.5 rounded-lg border border-[#E6DEC9] bg-[#FBF8F1] text-xs font-medium text-[#1C1F1D]"
                aria-label="Sort listings"
              >
                <option value="newest">Sort: Newest</option>
                {searchCenter && <option value="distance">Sort: Nearest First</option>}
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
                <option value="area-desc">Area: Largest First</option>
              </select>
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E6DEC9] text-xs font-medium text-[#525954] hover:text-[#1C1F1D] hover:bg-[#F4EFE3]"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset
              </button>
            </div>
          </div>
        </div>

        {/* Full-Width Map View */}
        {viewMode === 'map' && (
          <div className="mt-6">
            <PropertyMap
              properties={filtered}
              selectedPropertyId={selectedMapId}
              onSelectProperty={(id) => setSelectedMapId(id)}
              onOpenDetails={(id) => navigate('property-details', { propertyId: id })}
              searchCenter={searchCenter}
              searchRadiusKm={radiusKm > 0 ? radiusKm : null}
              searchCenterLabel={searchCenterLabel}
              onRequestLocation={handleUseMyLocation}
              locatingUser={locating}
              heightClassName="h-[460px] sm:h-[560px] lg:h-[640px]"
            />
          </div>
        )}

        {/* Split View: Interactive Map + Listings Cards */}
        {viewMode === 'split' && (
          <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Map Panel (top on mobile, sticky right on desktop) */}
            <div className="lg:col-span-6 lg:sticky lg:top-24 order-1 lg:order-2">
              <PropertyMap
                properties={filtered}
                selectedPropertyId={selectedMapId}
                onSelectProperty={(id) => setSelectedMapId(id)}
                onOpenDetails={(id) => navigate('property-details', { propertyId: id })}
                searchCenter={searchCenter}
                searchRadiusKm={radiusKm > 0 ? radiusKm : null}
                searchCenterLabel={searchCenterLabel}
                onRequestLocation={handleUseMyLocation}
                locatingUser={locating}
                heightClassName="h-[340px] sm:h-[420px] lg:h-[620px]"
              />
            </div>

            {/* Cards Panel */}
            <div className="lg:col-span-6 order-2 lg:order-1">
              {filtered.length === 0 ? (
                <div className="bg-[#FEFCF8] rounded-2xl border border-[#E6DEC9] p-10 text-center">
                  <div className="w-12 h-12 rounded-xl bg-[#F4EFE3] text-[#936E1E] flex items-center justify-center mx-auto mb-4">
                    <Home className="w-6 h-6" />
                  </div>
                  <h2 className="text-xl font-bold text-[#1C1F1D]">No Matching Properties Found</h2>
                  <p className="text-sm text-[#525954] mt-2 max-w-md mx-auto">
                    Try expanding your radius, switching locations, or clearing active filters to see all available listings.
                  </p>
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="mt-5 px-5 py-2.5 rounded-xl bg-[#0E2B20] text-[#FBF8F1] text-sm font-semibold hover:bg-[#143A2C]"
                  >
                    Clear All Filters
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  {filteredWithDistance.map(({ property, distanceKm }) => {
                    const isFocused = selectedMapId === property.id;
                    return (
                      <div
                        key={property.id}
                        className={`rounded-2xl transition-all ${
                          isFocused ? 'ring-2 ring-[#C89B3C] shadow-md' : ''
                        }`}
                      >
                        <PropertyCard property={property} />
                        <div className="mt-2 px-1 flex items-center justify-between gap-2 text-xs">
                          <button
                            type="button"
                            onClick={() => setSelectedMapId(property.id)}
                            className="inline-flex items-center gap-1 font-semibold text-[#0E2B20] hover:text-[#936E1E] transition-colors"
                          >
                            <MapPin className="w-3.5 h-3.5 text-[#936E1E]" />
                            {isFocused ? 'Pinned on Map' : 'Show on Map'}
                          </button>
                          {distanceKm !== null && (
                            <span className="text-[#525954] tabular-nums">
                              {distanceKm.toFixed(1)} km away
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Grid-Only View */}
        {viewMode === 'grid' &&
          (filtered.length === 0 ? (
            <div className="mt-10 bg-[#FEFCF8] rounded-2xl border border-[#E6DEC9] p-12 text-center">
              <div className="w-12 h-12 rounded-xl bg-[#F4EFE3] text-[#936E1E] flex items-center justify-center mx-auto mb-4">
                <Home className="w-6 h-6" />
              </div>
              <h2 className="text-xl font-bold text-[#1C1F1D]">No Matching Properties Found</h2>
              <p className="text-sm text-[#525954] mt-2 max-w-md mx-auto">
                Try expanding your price range, switching locations, or clearing active filters to see all available listings.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="mt-5 px-5 py-2.5 rounded-xl bg-[#0E2B20] text-[#FBF8F1] text-sm font-semibold hover:bg-[#143A2C]"
              >
                Clear All Filters
              </button>
            </div>
          ) : (
            <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredWithDistance.map(({ property, distanceKm }) => (
                <div key={property.id}>
                  <PropertyCard property={property} />
                  {distanceKm !== null && (
                    <div className="mt-1.5 px-1 flex items-center justify-between text-xs text-[#525954]">
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <MapPin className="w-3.5 h-3.5 text-[#936E1E]" />
                        {distanceKm.toFixed(1)} km from {searchCenterLabel}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedMapId(property.id);
                          setViewMode('split');
                        }}
                        className="font-semibold text-[#0E2B20] hover:text-[#936E1E]"
                      >
                        View on Map
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          ))}
      </div>
    </div>
  );
};
