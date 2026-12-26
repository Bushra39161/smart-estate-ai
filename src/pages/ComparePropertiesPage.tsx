import React, { useMemo, useState } from 'react';
import {
  Search,
  RotateCcw,
  Check,
  X,
  ArrowLeftRight,
  Calendar,
  ExternalLink,
  RefreshCw,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatPKR, formatPrice } from '../data/mockData';
import { Property } from '../types';
import { SafeImage } from '../components/SafeImage';

export const ComparePropertiesPage: React.FC = () => {
  const {
    properties,
    compareLeftId,
    compareRightId,
    setCompareLeftId,
    setCompareRightId,
    clearComparison,
    navigate,
  } = useApp();

  const [searchLeft, setSearchLeft] = useState('');
  const [searchRight, setSearchRight] = useState('');

  const leftProp: Property | null =
    properties.find((p) => p.id === compareLeftId) ?? null;
  const rightProp: Property | null =
    properties.find((p) => p.id === compareRightId) ?? null;

  const leftOptions = useMemo(() => {
    const q = searchLeft.trim().toLowerCase();
    return properties.filter(
      (p) =>
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.city.toLowerCase().includes(q) ||
        p.location.toLowerCase().includes(q)
    );
  }, [properties, searchLeft]);

  const rightOptions = useMemo(() => {
    const q = searchRight.trim().toLowerCase();
    return properties.filter(
      (p) =>
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.city.toLowerCase().includes(q) ||
        p.location.toLowerCase().includes(q)
    );
  }, [properties, searchRight]);

  // Difference Calculations
  const bothSelected = Boolean(leftProp && rightProp);
  const priceDiff =
    leftProp && rightProp && leftProp.purpose === rightProp.purpose
      ? leftProp.price - rightProp.price
      : null;
  const areaDiff =
    leftProp && rightProp ? leftProp.coveredAreaSqft - rightProp.coveredAreaSqft : null;
  const bedDiff =
    leftProp && rightProp ? leftProp.bedrooms - rightProp.bedrooms : null;
  const bathDiff =
    leftProp && rightProp ? leftProp.bathrooms - rightProp.bathrooms : null;
  const allUnionFacilities = useMemo(() => {
    const s = new Set<string>();
    leftProp?.facilities.forEach((f) => s.add(f));
    rightProp?.facilities.forEach((f) => s.add(f));
    return Array.from(s);
  }, [leftProp, rightProp]);

  const diffTone = (isDiff: boolean) =>
    isDiff ? 'bg-[#FDF9EE] text-[#1C1F1D] font-semibold' : 'bg-[#FEFCF8] text-[#2B302D]';

  const swapSides = () => {
    const prevL = compareLeftId;
    setCompareLeftId(compareRightId);
    setCompareRightId(prevL);
  };

  const selectorPanel = (
    side: 'A' | 'B',
    selected: Property | null,
    searchValue: string,
    setSearchValue: (v: string) => void,
    options: Property[],
    onSelect: (id: string) => void
  ) => (
    <div
      className={`rounded-2xl border p-4 sm:p-5 bg-[#FEFCF8] ${
        side === 'A' ? 'border-[#0E2B20]/35' : 'border-[#C89B3C]/60'
      }`}
    >
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          <span
            className={`px-2.5 py-1 rounded-md text-xs font-bold ${
              side === 'A'
                ? 'bg-[#0E2B20] text-[#FBF8F1]'
                : 'bg-[#DFB75B] text-[#111413]'
            }`}
          >
            Property {side}
          </span>
          <span className="text-xs text-[#525954]">
            {side === 'A' ? 'Left Selection' : 'Right Selection'}
          </span>
        </div>
        {selected && (
          <button
            type="button"
            onClick={() => onSelect('')}
            className="text-xs font-medium text-[#525954] hover:text-red-700"
          >
            Change / Clear
          </button>
        )}
      </div>

      {/* Independent search bar */}
      <label className="relative block mb-2.5">
        <Search className="w-4 h-4 text-[#6B736D] absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={searchValue}
          onChange={(e) => setSearchValue(e.target.value)}
          placeholder={`Search Property ${side} by name or city...`}
          className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-[#E6DEC9] bg-[#FBF8F1] text-sm text-[#1C1F1D] focus:border-[#C89B3C] focus:outline-none"
        />
      </label>

      {/* Independent selection dropdown */}
      <select
        value={selected?.id ?? ''}
        onChange={(e) => onSelect(e.target.value)}
        aria-label={`Select Property ${side}`}
        className="w-full px-3.5 py-2.5 rounded-xl border border-[#E6DEC9] bg-[#FBF8F1] text-sm font-medium text-[#1C1F1D] focus:border-[#C89B3C] focus:outline-none"
      >
        <option value="">— Select Property {side} ({options.length} available) —</option>
        {options.map((p) => (
          <option key={p.id} value={p.id}>
            {p.title} · {p.city} · {formatPrice(p.price, p.purpose, p.currency)}
          </option>
        ))}
      </select>
    </div>
  );

  const row = (
    label: string,
    leftContent: React.ReactNode,
    rightContent: React.ReactNode,
    isDifferent = false,
    diffNote?: string
  ) => (
    <div className="grid grid-cols-1 md:grid-cols-12 border-t border-[#E6DEC9]">
      {/* Label column */}
      <div className="md:col-span-2 bg-[#F4EFE3] px-4 py-3.5 flex flex-col justify-center">
        <span className="text-xs font-bold text-[#0E2B20]">{label}</span>
        {bothSelected && isDifferent && diffNote && (
          <span className="text-[11px] font-medium text-[#936E1E] mt-0.5 tabular-nums">
            {diffNote}
          </span>
        )}
      </div>

      {/* Property A */}
      <div className={`md:col-span-5 px-4 py-3.5 md:border-l border-[#E6DEC9] text-sm ${diffTone(bothSelected && isDifferent)}`}>
        <span className="md:hidden text-[11px] font-bold text-[#0E2B20] block mb-1">Property A</span>
        {leftContent}
      </div>

      {/* Property B */}
      <div className={`md:col-span-5 px-4 py-3.5 border-t md:border-t-0 md:border-l border-[#E6DEC9] text-sm ${diffTone(bothSelected && isDifferent)}`}>
        <span className="md:hidden text-[11px] font-bold text-[#936E1E] block mb-1">Property B</span>
        {rightContent}
      </div>
    </div>
  );

  return (
    <div className="bg-[#FBF8F1] min-h-screen py-10">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#E6DEC9]">
          <div>
            <p className="text-sm font-semibold text-[#936E1E]">Direct Side-by-Side Comparison</p>
            <h1 className="text-3xl sm:text-4xl font-bold text-[#1C1F1D] mt-1">
              Compare Properties
            </h1>
            <p className="text-sm text-[#525954] mt-2 max-w-2xl">
              Select Property A on the left and Property B on the right to inspect photos, prices, sizes, rooms, and facilities directly side by side.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={swapSides}
              disabled={!leftProp && !rightProp}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[#E6DEC9] bg-[#FEFCF8] text-sm font-semibold text-[#1C1F1D] hover:border-[#0E2B20] disabled:opacity-40"
            >
              <ArrowLeftRight className="w-4 h-4 text-[#0E2B20]" />
              Swap Sides
            </button>
            <button
              type="button"
              onClick={clearComparison}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#0E2B20] text-[#FBF8F1] text-sm font-semibold hover:bg-[#143A2C]"
            >
              <RotateCcw className="w-4 h-4 text-[#DFB75B]" />
              Clear Comparison
            </button>
          </div>
        </div>

        {/* Independent Left & Right Selectors (ALWAYS visible immediately — NO wizard!) */}
        <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-5">
          {selectorPanel('A', leftProp, searchLeft, setSearchLeft, leftOptions, setCompareLeftId)}
          {selectorPanel('B', rightProp, searchRight, setSearchRight, rightOptions, setCompareRightId)}
        </div>

        {/* Key Difference Summary Strip (when both selected) */}
        {bothSelected && leftProp && rightProp && (
          <div className="mt-5 grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="bg-[#0E2B20] text-[#FBF8F1] rounded-xl p-4">
              <div className="text-xs text-[#EDD089]">Price Difference</div>
              <div className="text-lg font-bold mt-1 tabular-nums">
                {priceDiff === null
                  ? 'Sale vs Rent'
                  : priceDiff === 0
                    ? 'Same Price'
                    : `${formatPKR(Math.abs(priceDiff))} ${priceDiff > 0 ? '(A higher)' : '(B higher)'}`}
              </div>
            </div>
            <div className="bg-[#FEFCF8] rounded-xl border border-[#E6DEC9] p-4">
              <div className="text-xs text-[#525954]">Covered Area Gap</div>
              <div className="text-lg font-bold text-[#1C1F1D] mt-1 tabular-nums">
                {areaDiff === 0
                  ? 'Identical'
                  : `${Math.abs(areaDiff!).toLocaleString()} sq ft (${areaDiff! > 0 ? 'A larger' : 'B larger'})`}
              </div>
            </div>
            <div className="bg-[#FEFCF8] rounded-xl border border-[#E6DEC9] p-4">
              <div className="text-xs text-[#525954]">Bedrooms Comparison</div>
              <div className="text-lg font-bold text-[#1C1F1D] mt-1 tabular-nums">
                {bedDiff === 0
                  ? `Both ${leftProp.bedrooms} Beds`
                  : `${leftProp.bedrooms} vs ${rightProp.bedrooms} Beds`}
              </div>
            </div>
            <div className="bg-[#FEFCF8] rounded-xl border border-[#E6DEC9] p-4">
              <div className="text-xs text-[#525954]">Facilities Count</div>
              <div className="text-lg font-bold text-[#1C1F1D] mt-1 tabular-nums">
                {leftProp.facilities.length} vs {rightProp.facilities.length} Amenities
              </div>
            </div>
          </div>
        )}

        {/* Perfectly Aligned Side-by-Side Comparison Matrix */}
        <div className="mt-6 rounded-2xl border border-[#E6DEC9] overflow-hidden bg-[#FEFCF8] shadow-sm">
          {/* Top Visual Row: Property Images */}
          <div className="grid grid-cols-1 md:grid-cols-12">
            <div className="md:col-span-2 bg-[#0E2B20] text-[#FBF8F1] px-4 py-5 flex flex-col justify-center">
              <span className="text-xs font-semibold text-[#DFB75B]">Side-by-Side</span>
              <span className="text-base font-bold mt-1">Comparison Table</span>
              <span className="text-xs text-[#FBF8F1]/70 mt-1">
                Highlighted rows mark key differences.
              </span>
            </div>

            {/* Image A */}
            <div className="md:col-span-5 p-4 md:border-l border-[#E6DEC9]">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-[#0E2B20]">Property A</span>
                {leftProp && (
                  <button
                    type="button"
                    onClick={() => navigate('property-details', { propertyId: leftProp.id })}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#936E1E] hover:underline"
                  >
                    Open Details <ExternalLink className="w-3 h-3" />
                  </button>
                )}
              </div>
              {leftProp ? (
                <div className="aspect-[16/10] rounded-xl overflow-hidden bg-[#111413]">
                  <SafeImage src={leftProp.images[0]} alt={leftProp.title} className="w-full h-full object-cover" />
                </div>
              ) : (
                <div className="aspect-[16/10] rounded-xl border-2 border-dashed border-[#E6DEC9] bg-[#FBF8F1] flex flex-col items-center justify-center text-center p-4">
                  <RefreshCw className="w-6 h-6 text-[#936E1E] mb-2" />
                  <p className="text-sm font-semibold text-[#1C1F1D]">No Property A Selected</p>
                  <p className="text-xs text-[#525954] mt-1">Choose a property from the left dropdown above.</p>
                </div>
              )}
            </div>

            {/* Image B */}
            <div className="md:col-span-5 p-4 border-t md:border-t-0 md:border-l border-[#E6DEC9]">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-bold text-[#936E1E]">Property B</span>
                {rightProp && (
                  <button
                    type="button"
                    onClick={() => navigate('property-details', { propertyId: rightProp.id })}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#936E1E] hover:underline"
                  >
                    Open Details <ExternalLink className="w-3 h-3" />
                  </button>
                )}
              </div>
              {rightProp ? (
                <div className="aspect-[16/10] rounded-xl overflow-hidden bg-[#111413]">
                  <SafeImage src={rightProp.images[0]} alt={rightProp.title} className="w-full h-full object-cover" />
                </div>
              ) : (
                <div className="aspect-[16/10] rounded-xl border-2 border-dashed border-[#E6DEC9] bg-[#FBF8F1] flex flex-col items-center justify-center text-center p-4">
                  <RefreshCw className="w-6 h-6 text-[#936E1E] mb-2" />
                  <p className="text-sm font-semibold text-[#1C1F1D]">No Property B Selected</p>
                  <p className="text-xs text-[#525954] mt-1">Choose a property from the right dropdown above.</p>
                </div>
              )}
            </div>
          </div>

          {/* All Required Aligned Rows */}
          {row(
            'Property Name',
            <span className="text-base font-bold text-[#1C1F1D]">{leftProp?.title ?? '—'}</span>,
            <span className="text-base font-bold text-[#1C1F1D]">{rightProp?.title ?? '—'}</span>,
            false
          )}

          {row(
            'Price',
            leftProp ? (
              <div>
                <span className="text-lg font-bold text-[#0E2B20] tabular-nums">
                  {formatPrice(leftProp.price, leftProp.purpose, leftProp.currency)}
                </span>
                <span className="block text-xs text-[#525954]">
                  {leftProp.purpose === 'sale' ? 'For Sale' : 'Monthly Rent'}
                </span>
              </div>
            ) : '—',
            rightProp ? (
              <div>
                <span className="text-lg font-bold text-[#0E2B20] tabular-nums">
                  {formatPrice(rightProp.price, rightProp.purpose, rightProp.currency)}
                </span>
                <span className="block text-xs text-[#525954]">
                  {rightProp.purpose === 'sale' ? 'For Sale' : 'Monthly Rent'}
                </span>
              </div>
            ) : '—',
            Boolean(leftProp && rightProp && (leftProp.price !== rightProp.price || leftProp.purpose !== rightProp.purpose)),
            priceDiff !== null && priceDiff !== 0
              ? `Diff: ${formatPKR(Math.abs(priceDiff))}`
              : leftProp?.purpose !== rightProp?.purpose
                ? 'Sale vs Rent'
                : undefined
          )}

          {row(
            'Location',
            leftProp?.location ?? '—',
            rightProp?.location ?? '—',
            Boolean(leftProp && rightProp && leftProp.location !== rightProp.location)
          )}

          {row(
            'Property Type',
            leftProp?.type ?? '—',
            rightProp?.type ?? '—',
            Boolean(leftProp && rightProp && leftProp.type !== rightProp.type)
          )}

          {row(
            'Bedrooms',
            leftProp ? <span className="tabular-nums">{leftProp.bedrooms} Bedrooms</span> : '—',
            rightProp ? <span className="tabular-nums">{rightProp.bedrooms} Bedrooms</span> : '—',
            Boolean(bedDiff !== null && bedDiff !== 0),
            bedDiff ? `Diff: ${Math.abs(bedDiff)}` : undefined
          )}

          {row(
            'Bathrooms',
            leftProp ? <span className="tabular-nums">{leftProp.bathrooms} Bathrooms</span> : '—',
            rightProp ? <span className="tabular-nums">{rightProp.bathrooms} Bathrooms</span> : '—',
            Boolean(bathDiff !== null && bathDiff !== 0),
            bathDiff ? `Diff: ${Math.abs(bathDiff)}` : undefined
          )}

          {row(
            'Covered Area',
            leftProp ? <span className="tabular-nums">{leftProp.coveredAreaSqft.toLocaleString()} sq ft</span> : '—',
            rightProp ? <span className="tabular-nums">{rightProp.coveredAreaSqft.toLocaleString()} sq ft</span> : '—',
            Boolean(areaDiff !== null && areaDiff !== 0),
            areaDiff ? `Diff: ${Math.abs(areaDiff).toLocaleString()} sq ft` : undefined
          )}

          {row(
            'Plot Size',
            leftProp?.plotSizeLabel ?? '—',
            rightProp?.plotSizeLabel ?? '—',
            Boolean(leftProp && rightProp && leftProp.plotSizeSqft !== rightProp.plotSizeSqft)
          )}

          {row(
            'Facilities & Amenities',
            leftProp ? (
              <ul className="space-y-1">
                {(bothSelected ? allUnionFacilities : leftProp.facilities).map((fac) => {
                  const has = leftProp.facilities.includes(fac);
                  return (
                    <li key={fac} className={`flex items-center gap-1.5 text-xs ${has ? 'text-[#0E2B20] font-medium' : 'text-[#6B736D] line-through'}`}>
                      {has ? <Check className="w-3.5 h-3.5 text-[#0E2B20] shrink-0" /> : <X className="w-3.5 h-3.5 text-[#C5CAC6] shrink-0" />}
                      {fac}
                    </li>
                  );
                })}
              </ul>
            ) : '—',
            rightProp ? (
              <ul className="space-y-1">
                {(bothSelected ? allUnionFacilities : rightProp.facilities).map((fac) => {
                  const has = rightProp.facilities.includes(fac);
                  return (
                    <li key={fac} className={`flex items-center gap-1.5 text-xs ${has ? 'text-[#0E2B20] font-medium' : 'text-[#6B736D] line-through'}`}>
                      {has ? <Check className="w-3.5 h-3.5 text-[#0E2B20] shrink-0" /> : <X className="w-3.5 h-3.5 text-[#C5CAC6] shrink-0" />}
                      {fac}
                    </li>
                  );
                })}
              </ul>
            ) : '—',
            Boolean(
              leftProp &&
                rightProp &&
                leftProp.facilities.length !== rightProp.facilities.length
            ),
            bothSelected ? 'Checkmarks highlight differences' : undefined
          )}

          {row(
            'Property Description',
            leftProp ? <p className="leading-relaxed text-xs sm:text-sm text-[#525954]">{leftProp.description}</p> : '—',
            rightProp ? <p className="leading-relaxed text-xs sm:text-sm text-[#525954]">{rightProp.description}</p> : '—',
            false
          )}

          {row(
            'Availability Status',
            leftProp ? <span className="font-semibold text-[#0E2B20]">{leftProp.availability}</span> : '—',
            rightProp ? <span className="font-semibold text-[#0E2B20]">{rightProp.availability}</span> : '—',
            Boolean(leftProp && rightProp && leftProp.availability !== rightProp.availability)
          )}

          {/* Action Row */}
          {(leftProp || rightProp) &&
            row(
              'Actions',
              leftProp ? (
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => navigate('book-visit', { propertyId: leftProp.id })}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0E2B20] text-[#FBF8F1] text-xs font-semibold hover:bg-[#143A2C]"
                  >
                    <Calendar className="w-3.5 h-3.5 text-[#DFB75B]" />
                    Book Visit A
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('property-details', { propertyId: leftProp.id })}
                    className="px-3.5 py-2 rounded-lg border border-[#E6DEC9] text-xs font-semibold text-[#1C1F1D] hover:bg-[#F4EFE3]"
                  >
                    View Details
                  </button>
                </div>
              ) : '—',
              rightProp ? (
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => navigate('book-visit', { propertyId: rightProp.id })}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#DFB75B] text-[#111413] text-xs font-bold hover:bg-[#C89B3C]"
                  >
                    <Calendar className="w-3.5 h-3.5" />
                    Book Visit B
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('property-details', { propertyId: rightProp.id })}
                    className="px-3.5 py-2 rounded-lg border border-[#E6DEC9] text-xs font-semibold text-[#1C1F1D] hover:bg-[#F4EFE3]"
                  >
                    View Details
                  </button>
                </div>
              ) : '—',
              false
            )}
        </div>
      </div>
    </div>
  );
};
