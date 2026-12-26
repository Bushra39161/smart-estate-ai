import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { Calculator, TrendingUp } from 'lucide-react';
import { CITIES, VALUATION_TREND, formatPKR, formatPrice } from '../data/mockData';
import { useApp } from '../context/AppContext';
import { PropertyType } from '../types';
import { SafeImage } from '../components/SafeImage';

const CITY_PSF: Record<string, number> = {
  'Mohalla Qazian Wala': 5400,
  'Mohalla Jurwal': 5200,
  'Mohalla Sadal': 4950,
  'Mohalla Radnal': 4850,
  'Naushera Main Bazar': 5600,
  'Sakesar Road, Naushera': 5800,
  'Mohalla Awan Abad': 4600,
  'Khabaki Road, Soon Valley': 4400,
  'Uchali View, Naushera': 5100,
  'Surraki Road, Soon Valley': 4700,
};

export const AiValuationPage: React.FC = () => {
  const { properties, navigate } = useApp();

  const [city, setCity] = useState('Mohalla Qazian Wala');
  const [type, setType] = useState<PropertyType>('House');
  const [coveredArea, setCoveredArea] = useState(3200);
  const [bedrooms, setBedrooms] = useState(4);
  const [bathrooms, setBathrooms] = useState(4);
  const [condition, setCondition] = useState<'New' | 'Excellent' | 'Good' | 'Needs Renovation'>('Excellent');
  const [solar, setSolar] = useState(true);
  const [corner, setCorner] = useState(false);

  const valuation = useMemo(() => {
    const basePsf = CITY_PSF[city] ?? 5000;
    const typeMult =
      type === 'Villa' ? 1.15 : type === 'Penthouse' ? 1.2 : type === 'Cottage' ? 0.88 : 1;
    const condMult =
      condition === 'New' ? 1.12 : condition === 'Excellent' ? 1.04 : condition === 'Good' ? 0.94 : 0.8;
    const featureAdd = (solar ? 1200000 : 0) + (corner ? 1800000 : 0) + bedrooms * 450000 + bathrooms * 250000;
    const estimate = Math.round(coveredArea * basePsf * typeMult * condMult + featureAdd);
    const low = Math.round(estimate * 0.93);
    const high = Math.round(estimate * 1.07);
    const psf = Math.round(estimate / Math.max(coveredArea, 1));
    const monthlyRent = Math.round(estimate * 0.0032);

    return { estimate, low, high, psf, monthlyRent };
  }, [city, type, coveredArea, bedrooms, bathrooms, condition, solar, corner]);

  const comps = useMemo(() => {
    const exact = properties.filter((p) => p.purpose === 'sale' && p.city === city);
    return (exact.length >= 2 ? exact : properties.filter((p) => p.purpose === 'sale')).slice(0, 3);
  }, [properties, city]);

  const trendData = useMemo(
    () =>
      VALUATION_TREND.map((t) => ({
        year: t.year,
        value: Math.round((valuation.estimate * t.index) / 111),
      })),
    [valuation.estimate]
  );

  return (
    <div className="bg-[#FBF8F1] py-10">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="pb-6 border-b border-[#E6DEC9]">
          <p className="text-sm font-semibold text-[#936E1E]">
            AI Feature 03 · Phase 1 Market Estimate Tool
          </p>
          <h1 className="text-3xl sm:text-4xl font-bold text-[#1C1F1D] mt-1">
            AI Property Valuation
          </h1>
          <p className="text-sm text-[#525954] mt-2 max-w-2xl">
            Enter key property specifications to calculate an estimated market range, rental yield, and nearby comparable listings. Live market APIs connect in Phase 3.
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Form */}
          <div className="lg:col-span-5 bg-[#FEFCF8] rounded-2xl border border-[#E6DEC9] p-6 space-y-4">
            <h2 className="font-bold text-lg text-[#1C1F1D] flex items-center gap-2">
              <Calculator className="w-5 h-5 text-[#936E1E]" />
              Property Details
            </h2>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#525954] mb-1.5">City</label>
                <select
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-[#E6DEC9] bg-[#FBF8F1] text-sm"
                >
                  {CITIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#525954] mb-1.5">Property Type</label>
                <select
                  value={type}
                  onChange={(e) => setType(e.target.value as PropertyType)}
                  className="w-full px-3 py-2.5 rounded-xl border border-[#E6DEC9] bg-[#FBF8F1] text-sm"
                >
                  <option value="House">House</option>
                  <option value="Villa">Villa</option>
                  <option value="Apartment">Apartment</option>
                  <option value="Penthouse">Penthouse</option>
                  <option value="Bungalow">Bungalow</option>
                  <option value="Cottage">Cottage</option>
                </select>
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs font-semibold text-[#525954] mb-1.5">
                <span>Covered Area</span>
                <span className="text-[#0E2B20] tabular-nums">{coveredArea.toLocaleString()} sq ft</span>
              </div>
              <input
                type="range"
                min={800}
                max={6500}
                step={100}
                value={coveredArea}
                onChange={(e) => setCoveredArea(Number(e.target.value))}
                className="w-full accent-[#0E2B20]"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#525954] mb-1.5">Bedrooms</label>
                <input
                  type="number"
                  min={1}
                  max={10}
                  value={bedrooms}
                  onChange={(e) => setBedrooms(Number(e.target.value) || 1)}
                  className="w-full px-3 py-2.5 rounded-xl border border-[#E6DEC9] bg-[#FBF8F1] text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#525954] mb-1.5">Bathrooms</label>
                <input
                  type="number"
                  min={1}
                  max={10}
                  value={bathrooms}
                  onChange={(e) => setBathrooms(Number(e.target.value) || 1)}
                  className="w-full px-3 py-2.5 rounded-xl border border-[#E6DEC9] bg-[#FBF8F1] text-sm tabular-nums"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#525954] mb-1.5">Overall Condition</label>
              <select
                value={condition}
                onChange={(e) => setCondition(e.target.value as typeof condition)}
                className="w-full px-3 py-2.5 rounded-xl border border-[#E6DEC9] bg-[#FBF8F1] text-sm"
              >
                <option value="New">Brand New Construction</option>
                <option value="Excellent">Excellent / Renovated</option>
                <option value="Good">Good / Well Maintained</option>
                <option value="Needs Renovation">Needs Renovation</option>
              </select>
            </div>

            <div className="space-y-2 pt-2">
              <label className="flex items-center gap-2.5 text-sm text-[#2B302D] cursor-pointer">
                <input
                  type="checkbox"
                  checked={solar}
                  onChange={(e) => setSolar(e.target.checked)}
                  className="accent-[#0E2B20] w-4 h-4"
                />
                Installed Solar Panels (+Rs. 12 Lac adjustment)
              </label>
              <label className="flex items-center gap-2.5 text-sm text-[#2B302D] cursor-pointer">
                <input
                  type="checkbox"
                  checked={corner}
                  onChange={(e) => setCorner(e.target.checked)}
                  className="accent-[#0E2B20] w-4 h-4"
                />
                Corner Plot / Hill Facing (+Rs. 18 Lac adjustment)
              </label>
            </div>
          </div>

          {/* Results */}
          <div className="lg:col-span-7 space-y-6">
            {/* Highlight Card */}
            <div className="bg-[#0E2B20] text-[#FBF8F1] rounded-2xl border border-[#C89B3C]/40 p-6 sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#EDD089]">
                <span>Estimated Market Value · {city}, Soon Valley</span>
                <span className="inline-flex items-center gap-1">
                  <TrendingUp className="w-3.5 h-3.5" /> +16% 2-Year Area Trend
                </span>
              </div>
              <div className="text-4xl sm:text-5xl font-bold mt-2 tabular-nums">
                {formatPKR(valuation.estimate)}
              </div>
              <p className="text-sm text-[#FBF8F1]/80 mt-2 tabular-nums">
                Expected range: {formatPKR(valuation.low)} – {formatPKR(valuation.high)}
              </p>

              <div className="mt-6 pt-5 border-t border-[#FBF8F1]/15 grid grid-cols-3 gap-4">
                <div>
                  <div className="text-xs text-[#FBF8F1]/70">Rate / sq ft</div>
                  <div className="text-lg font-bold tabular-nums text-[#DFB75B]">
                    Rs. {valuation.psf.toLocaleString('en-PK')}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-[#FBF8F1]/70">Est. Monthly Rent</div>
                  <div className="text-lg font-bold tabular-nums text-[#DFB75B]">
                    Rs. {valuation.monthlyRent.toLocaleString('en-PK')}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-[#FBF8F1]/70">Est. Gross Yield</div>
                  <div className="text-lg font-bold tabular-nums text-[#DFB75B]">3.8% / yr</div>
                </div>
              </div>
            </div>

            {/* Historical Trend Chart */}
            <div className="bg-[#FEFCF8] rounded-2xl border border-[#E6DEC9] p-6">
              <h2 className="font-bold text-lg text-[#1C1F1D] mb-4">Estimated Historical Value Trend (PKR)</h2>
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={trendData}>
                    <defs>
                      <linearGradient id="valGold" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#C89B3C" stopOpacity={0.35} />
                        <stop offset="95%" stopColor="#C89B3C" stopOpacity={0.02} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E6DEC9" />
                    <XAxis dataKey="year" stroke="#525954" fontSize={12} />
                    <YAxis
                      stroke="#525954"
                      fontSize={12}
                      tickFormatter={(v: number) => `${(v / 10_000_000).toFixed(1)}Cr`}
                    />
                    <Tooltip
                      formatter={(val) => [formatPKR(Number(val ?? 0)), 'Est. Value']}
                    />
                    <Area
                      type="monotone"
                      dataKey="value"
                      stroke="#0E2B20"
                      strokeWidth={2.5}
                      fillOpacity={1}
                      fill="url(#valGold)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Comparable Listings */}
            <div className="bg-[#FEFCF8] rounded-2xl border border-[#E6DEC9] p-6">
              <h2 className="font-bold text-lg text-[#1C1F1D] mb-4">Comparable Active Listings</h2>
              <div className="space-y-3">
                {comps.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => navigate('property-details', { propertyId: c.id })}
                    className="w-full flex items-center gap-4 p-3 rounded-xl border border-[#E6DEC9] bg-[#FBF8F1] hover:border-[#C89B3C] text-left transition-colors"
                  >
                    <div className="w-20 h-14 rounded-lg overflow-hidden shrink-0">
                      <SafeImage src={c.images[0]} alt={c.title} className="w-full h-full object-cover" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="font-bold text-sm text-[#1C1F1D] truncate">{c.title}</div>
                      <div className="text-xs text-[#525954] truncate">
                        {c.location} · {c.bedrooms} Beds · {c.coveredAreaSqft.toLocaleString()} sq ft
                      </div>
                    </div>
                    <div className="text-sm font-bold text-[#0E2B20] tabular-nums shrink-0">
                      {formatPrice(c.price, c.purpose, c.currency)}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
