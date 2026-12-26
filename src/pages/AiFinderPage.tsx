import React, { useMemo, useState } from 'react';
import { SlidersHorizontal, CheckCircle2, RotateCcw, ArrowRight } from 'lucide-react';
import { ALL_FACILITIES, CITIES, formatPKR } from '../data/mockData';
import { useApp } from '../context/AppContext';
import { PropertyCard } from '../components/PropertyCard';

export const AiFinderPage: React.FC = () => {
  const { properties, navigate } = useApp();

  const [purpose, setPurpose] = useState<'sale' | 'rent'>('sale');
  const [city, setCity] = useState('');
  const [type, setType] = useState('');
  const [maxBudget, setMaxBudget] = useState(25000000);
  const [minBeds, setMinBeds] = useState(3);
  const [priorities, setPriorities] = useState<string[]>(['Car Parking', 'Solar Panels', 'Garden / Lawn']);
  const [searched, setSearched] = useState(true);

  const handlePurposeSwitch = (next: 'sale' | 'rent') => {
    setPurpose(next);
    setMaxBudget(next === 'sale' ? 25000000 : 90000);
  };

  const togglePriority = (fac: string) => {
    setPriorities((prev) => (prev.includes(fac) ? prev.filter((f) => f !== fac) : [...prev, fac]));
  };

  const matches = useMemo(() => {
    return properties
      .filter((p) => p.purpose === purpose && p.listingStatus !== 'Rejected')
      .map((p) => {
        let score = 40;
        const reasons: string[] = [];

        if (p.price <= maxBudget) {
          score += 20;
          reasons.push('Within budget');
        }
        if (!city || p.city === city) {
          score += 12;
          if (city) reasons.push(`Located in ${city}`);
        }
        if (!type || p.type === type) {
          score += 10;
          if (type) reasons.push(`${type} match`);
        }
        if (p.bedrooms >= minBeds) {
          score += 10;
          reasons.push(`${p.bedrooms} bedrooms`);
        }
        const matchedFacs = priorities.filter((f) => p.facilities.includes(f));
        if (priorities.length > 0) {
          score += Math.round((matchedFacs.length / priorities.length) * 8);
          if (matchedFacs.length > 0) {
            reasons.push(`${matchedFacs.length}/${priorities.length} must-have amenities`);
          }
        }
        return { property: p, score: Math.min(99, score), reasons };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, 6);
  }, [properties, purpose, city, type, maxBudget, minBeds, priorities]);

  const reset = () => {
    setCity('');
    setType('');
    setMinBeds(3);
    setMaxBudget(purpose === 'sale' ? 25000000 : 90000);
    setPriorities([]);
  };

  return (
    <div className="bg-[#FBF8F1] min-h-screen py-10">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-8 border-b border-[#E6DEC9]">
          <div>
            <p className="text-sm font-semibold text-[#936E1E]">
              Smart Matching · Phase 1 Frontend Preview
            </p>
            <h1 className="text-3xl sm:text-4xl font-bold text-[#1C1F1D] mt-1">
              AI Property Finder
            </h1>
            <p className="text-sm text-[#525954] mt-2 max-w-2xl">
              Enter your budget, preferred city, bedrooms, and lifestyle amenities to rank matching homes instantly. Live AI semantic matching connects in Phase 3.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('ai-assistant')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0E2B20] text-[#FBF8F1] text-sm font-semibold hover:bg-[#143A2C] shrink-0"
          >
            Ask AI Assistant
            <ArrowRight className="w-4 h-4 text-[#DFB75B]" />
          </button>
        </div>

        <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Preferences Form */}
          <div className="lg:col-span-4 bg-[#FEFCF8] rounded-2xl border border-[#E6DEC9] p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-lg text-[#1C1F1D] flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-[#936E1E]" />
                Your Requirements
              </h2>
              <button
                type="button"
                onClick={reset}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#525954] hover:text-[#0E2B20]"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Reset
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#525954] mb-1.5">Purpose</label>
              <div className="grid grid-cols-2 gap-1.5 p-1 bg-[#F4EFE3] rounded-xl">
                {(['sale', 'rent'] as const).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => handlePurposeSwitch(p)}
                    className={`py-2 rounded-lg text-sm font-semibold transition-colors ${
                      purpose === p ? 'bg-[#0E2B20] text-[#FBF8F1]' : 'text-[#525954]'
                    }`}
                  >
                    {p === 'sale' ? 'Buy' : 'Rent'}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#525954] mb-1.5">Preferred City</label>
              <select
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E6DEC9] bg-[#FBF8F1] text-sm"
              >
                <option value="">Any City</option>
                {CITIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#525954] mb-1.5">Property Type</label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E6DEC9] bg-[#FBF8F1] text-sm"
              >
                <option value="">Any Type</option>
                <option value="House">House</option>
                <option value="Villa">Villa</option>
                <option value="Apartment">Apartment</option>
                <option value="Penthouse">Penthouse</option>
                <option value="Bungalow">Bungalow</option>
                <option value="Cottage">Cottage</option>
              </select>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs font-semibold text-[#525954] mb-1.5">
                <span>Maximum Budget</span>
                <span className="text-[#0E2B20] tabular-nums">
                  {formatPKR(maxBudget)}{purpose === 'rent' ? '/mo' : ''}
                </span>
              </div>
              <input
                type="range"
                min={purpose === 'sale' ? 6000000 : 20000}
                max={purpose === 'sale' ? 45000000 : 150000}
                step={purpose === 'sale' ? 500000 : 5000}
                value={maxBudget}
                onChange={(e) => setMaxBudget(Number(e.target.value))}
                className="w-full accent-[#0E2B20]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#525954] mb-1.5">Minimum Bedrooms</label>
              <div className="grid grid-cols-4 gap-2">
                {[2, 3, 4, 5].map((b) => (
                  <button
                    key={b}
                    type="button"
                    onClick={() => setMinBeds(b)}
                    className={`py-2 rounded-lg border text-sm font-semibold tabular-nums ${
                      minBeds === b
                        ? 'bg-[#0E2B20] text-[#FBF8F1] border-[#0E2B20]'
                        : 'bg-[#FBF8F1] text-[#2B302D] border-[#E6DEC9]'
                    }`}
                  >
                    {b}+
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#525954] mb-2">Priority Amenities</label>
              <div className="flex flex-wrap gap-2">
                {ALL_FACILITIES.slice(0, 10).map((fac) => {
                  const active = priorities.includes(fac);
                  return (
                    <button
                      key={fac}
                      type="button"
                      onClick={() => togglePriority(fac)}
                      className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
                        active
                          ? 'bg-[#E5EFEA] border-[#0E2B20] text-[#0E2B20]'
                          : 'bg-[#FBF8F1] border-[#E6DEC9] text-[#525954]'
                      }`}
                    >
                      {fac}
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setSearched(true)}
              className="w-full py-3 rounded-xl bg-[#DFB75B] hover:bg-[#C89B3C] text-[#111413] text-sm font-bold transition-colors"
            >
              Find Best Matches
            </button>
          </div>

          {/* Ranked Results */}
          <div className="lg:col-span-8">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-[#1C1F1D]">
                {searched ? `Top ${matches.length} Recommended Homes` : 'Suggested Homes'}
              </h2>
              <span className="text-xs text-[#525954]">Ranked by requirement fit</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {matches.map(({ property, score, reasons }) => (
                <div key={property.id} className="flex flex-col gap-2">
                  <div className="flex items-center justify-between px-1 text-xs">
                    <span className="font-bold text-[#0E2B20] tabular-nums">{score}% match</span>
                    <span className="text-[#525954] truncate max-w-[75%] inline-flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#936E1E] shrink-0" />
                      {reasons.slice(0, 2).join(' · ') || 'Catalog match'}
                    </span>
                  </div>
                  <PropertyCard property={property} />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
