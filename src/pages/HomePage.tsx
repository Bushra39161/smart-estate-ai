import React, { useState } from 'react';
import {
  Search,
  MapPin,
  Home as HomeIcon,
  SlidersHorizontal,
  ShieldCheck,
  TrendingUp,
  Headphones,
  ArrowRight,
  Bot,
  Star,
  ChevronLeft,
  ChevronRight,
  Building2,
  Globe2,
  Users,
  Award,
  CheckCircle2,
  ArrowLeftRight,
  Paintbrush,
  Calculator,
} from 'lucide-react';
import { CITIES, HERO_IMAGE, TESTIMONIALS } from '../data/mockData';
import { useApp } from '../context/AppContext';
import { PropertyCard } from '../components/PropertyCard';
import { SafeImage } from '../components/SafeImage';

export const HomePage: React.FC = () => {
  const { properties, navigate } = useApp();
  const [city, setCity] = useState('');
  const [type, setType] = useState('');
  const [priceRange, setPriceRange] = useState('');
  const [testimonialIdx, setTestimonialIdx] = useState(0);

  const featured = properties
    .filter((p) => p.listingStatus === 'Active')
    .sort((a, b) => Number(b.featured) - Number(a.featured))
    .slice(0, 3);

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    navigate('buy', { preset: { city, type, priceRange } });
  };

  const currentTestimonial = TESTIMONIALS[testimonialIdx];
  const prevTestimonial = () =>
    setTestimonialIdx((i) => (i - 1 + TESTIMONIALS.length) % TESTIMONIALS.length);
  const nextTestimonial = () =>
    setTestimonialIdx((i) => (i + 1) % TESTIMONIALS.length);

  return (
    <div className="bg-[#FBF8F1] text-[#1C1F1D]">
      {/* HERO SECTION — Faithful to approved screenshot layout */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#FBF8F1] via-[#F4EFE3] to-[#E5EFEA] pt-8 pb-10 lg:pt-12 lg:pb-14">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-6 items-center">
            {/* Left Copy Column */}
            <div className="lg:col-span-6 relative z-10">
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#0E2B20] mb-4">
                <span className="w-5 h-5 rounded-full bg-[#0E2B20] text-[#DFB75B] flex items-center justify-center">
                  <ShieldCheck className="w-3 h-3" />
                </span>
                <span>AI-Powered Real Estate &amp; Property Management Platform</span>
              </div>

              <h1
                className="font-bold text-[#1C1F1D] tracking-tight leading-[1.08]"
                style={{ fontSize: 'clamp(2.25rem, 4.2vw, 3.75rem)', textWrap: 'balance' }}
              >
                Find Your Dream Home with{' '}
                <span className="text-[#936E1E]">Smart Estate AI</span>
              </h1>

              <p className="mt-4 text-base sm:text-lg text-[#525954] max-w-xl leading-relaxed">
                Explore verified houses, villas, and apartments across prime neighborhoods with side-by-side comparison, visit scheduling, and smart property insights.
              </p>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => navigate('buy')}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#0E2B20] text-[#FBF8F1] text-sm font-semibold hover:bg-[#143A2C] transition-colors"
                >
                  Browse Properties
                  <ArrowRight className="w-4 h-4 text-[#DFB75B]" />
                </button>
                <button
                  type="button"
                  onClick={() => navigate('compare')}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-[#0E2B20]/25 bg-[#FEFCF8] text-[#0E2B20] text-sm font-semibold hover:border-[#C89B3C] transition-colors"
                >
                  <ArrowLeftRight className="w-4 h-4 text-[#936E1E]" />
                  Compare Side by Side
                </button>
              </div>
            </div>

            {/* Right Gold-Rimmed Curved Real House Visual */}
            <div className="lg:col-span-6">
              <div className="p-[6px] gold-curve-border hero-arch-frame shadow-xl">
                <div className="overflow-hidden hero-arch-frame bg-[#0E2B20] aspect-[16/10] lg:aspect-[16/11]">
                  <SafeImage
                    src={HERO_IMAGE}
                    alt="Contemporary luxury stone and concrete residence at twilight"
                    loading="eager"
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Horizontal Floating Search Bar (faithful to approved screenshot) */}
          <form
            onSubmit={handleHeroSearch}
            className="mt-8 lg:-mt-7 relative z-20 max-w-5xl bg-[#FEFCF8] rounded-2xl border border-[#E6DEC9] shadow-lg p-3 sm:p-4"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-center">
              <label className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-[#FBF8F1] border border-[#E6DEC9]/80">
                <MapPin className="w-4 h-4 text-[#936E1E] shrink-0" />
                <select
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full bg-transparent text-sm font-medium text-[#1C1F1D] focus:outline-none"
                  aria-label="Search Location"
                >
                  <option value="">All Locations</option>
                  {CITIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-[#FBF8F1] border border-[#E6DEC9]/80">
                <HomeIcon className="w-4 h-4 text-[#936E1E] shrink-0" />
                <select
                  value={type}
                  onChange={(e) => setType(e.target.value)}
                  className="w-full bg-transparent text-sm font-medium text-[#1C1F1D] focus:outline-none"
                  aria-label="Property Type"
                >
                  <option value="">Any Property Type</option>
                  <option value="House">House</option>
                  <option value="Villa">Villa</option>
                  <option value="Apartment">Apartment</option>
                  <option value="Penthouse">Penthouse</option>
                  <option value="Bungalow">Bungalow</option>
                  <option value="Cottage">Cottage</option>
                </select>
              </label>

              <label className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-[#FBF8F1] border border-[#E6DEC9]/80">
                <SlidersHorizontal className="w-4 h-4 text-[#936E1E] shrink-0" />
                <select
                  value={priceRange}
                  onChange={(e) => setPriceRange(e.target.value)}
                  className="w-full bg-transparent text-sm font-medium text-[#1C1F1D] focus:outline-none"
                  aria-label="Price Range"
                >
                  <option value="">Any Price Range</option>
                  <option value="0-12000000">Under Rs. 1.2 Crore</option>
                  <option value="12000000-25000000">Rs. 1.2 – 2.5 Crore</option>
                  <option value="25000000-999999999">Rs. 2.5 Crore+</option>
                </select>
              </label>

              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#DFB75B] hover:bg-[#C89B3C] text-[#111413] text-sm font-bold transition-colors shadow-sm"
              >
                <Search className="w-4 h-4" />
                Search Properties
              </button>
            </div>
          </form>

          {/* 4-Pillar Feature Strip */}
          <div className="mt-6 bg-[#FEFCF8] rounded-2xl border border-[#E6DEC9] px-5 py-4 shadow-sm">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 lg:divide-x divide-[#E6DEC9]">
              {[
                { icon: SlidersHorizontal, title: 'Smart AI Search', desc: 'Filter homes by exact needs', page: 'ai-finder' as const },
                { icon: TrendingUp, title: 'Market Insights', desc: 'Transparent value estimates', page: 'ai-valuation' as const },
                { icon: ShieldCheck, title: 'Trusted & Secure', desc: 'Verified owner listings', page: 'buy' as const },
                { icon: Headphones, title: '24/7 Support', desc: 'Direct dealer & visit booking', page: 'contact' as const },
              ].map((item, idx) => (
                <button
                  key={item.title}
                  type="button"
                  onClick={() => navigate(item.page)}
                  className={`flex items-center gap-3 text-left group ${idx > 0 ? 'lg:pl-5' : ''}`}
                >
                  <span className="w-10 h-10 rounded-xl bg-[#F4EFE3] text-[#0E2B20] group-hover:bg-[#0E2B20] group-hover:text-[#DFB75B] flex items-center justify-center shrink-0 transition-colors">
                    <item.icon className="w-5 h-5" />
                  </span>
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-[#1C1F1D] truncate">{item.title}</div>
                    <div className="text-xs text-[#525954] truncate">{item.desc}</div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* EXPLORE PREMIUM PROPERTIES + AI ASSISTANT CARD */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
          {/* Left Intro Block */}
          <div className="xl:col-span-3 flex flex-col justify-between bg-[#F4EFE3]/65 rounded-2xl border border-[#E6DEC9] p-6">
            <div>
              <p className="text-sm font-semibold text-[#936E1E]">Curated Listings</p>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#1C1F1D] mt-1.5 leading-tight">
                Explore Premium Properties
              </h2>
              <p className="text-sm text-[#525954] mt-3 leading-relaxed">
                Browse realistic photography of family houses, hillside villas, contemporary apartments, and executive rentals ready for viewing.
              </p>
            </div>
            <div className="mt-6 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => navigate('buy')}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#0E2B20] text-[#FBF8F1] text-sm font-semibold hover:bg-[#143A2C] transition-colors"
              >
                View All Properties
                <ArrowRight className="w-4 h-4 text-[#DFB75B]" />
              </button>
              <button
                type="button"
                onClick={() => navigate('sell')}
                className="w-full px-5 py-2.5 rounded-xl border border-[#E6DEC9] bg-[#FEFCF8] text-[#1C1F1D] text-sm font-medium hover:border-[#0E2B20] transition-colors"
              >
                List Your Property
              </button>
            </div>
          </div>

          {/* Center 3 Featured Property Cards */}
          <div className="xl:col-span-6 grid grid-cols-1 md:grid-cols-3 gap-4 items-stretch">
            {featured.map((prop) => (
              <PropertyCard key={prop.id} property={prop} compact />
            ))}
          </div>

          {/* Right Dark AI Property Assistant Panel */}
          <div className="xl:col-span-3 flex flex-col justify-between rounded-2xl bg-[#0E2B20] text-[#FBF8F1] border border-[#C89B3C]/40 p-6 shadow-lg">
            <div>
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-xl bg-[#143A2C] border border-[#DFB75B]/50 flex items-center justify-center text-[#DFB75B] shrink-0">
                  <Bot className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="font-bold text-lg leading-tight">AI Property Assistant</h3>
                  <p className="text-xs text-[#EDD089]">Available across all listings</p>
                </div>
              </div>

              <div className="mt-5 rounded-xl bg-[#FBF8F1] text-[#1C1F1D] p-3.5 text-sm leading-snug">
                “Hello! Ask me to shortlist homes by budget, compare two neighborhoods, or estimate monthly rent.”
              </div>

              <ul className="mt-5 space-y-2.5 text-sm text-[#FBF8F1]/85">
                {[
                  'Find the right property fast',
                  'Get local market insights',
                  'Compare prices & plot sizes',
                ].map((line) => (
                  <li key={line} className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#DFB75B] shrink-0" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </div>

            <button
              type="button"
              onClick={() => navigate('ai-assistant')}
              className="mt-6 w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#DFB75B] hover:bg-[#C89B3C] text-[#111413] text-sm font-bold transition-colors"
            >
              Chat Now
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Dedicated Quick-Access AI Suite Row */}
        <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-5">
          {[
            {
              icon: SlidersHorizontal,
              title: 'AI Property Finder',
              desc: 'Set budget, bedrooms, city, and must-have amenities to get ranked property matches immediately.',
              action: 'Open Finder',
              page: 'ai-finder' as const,
            },
            {
              icon: Paintbrush,
              title: 'AI Renovation Studio',
              desc: 'Preview modern interior styles, material palettes, and estimated renovation budgets on real home photos.',
              action: 'Try Studio',
              page: 'ai-renovation' as const,
            },
            {
              icon: Calculator,
              title: 'AI Property Valuation',
              desc: 'Calculate estimated market value, price per square foot, and comparable sales across your city.',
              action: 'Estimate Value',
              page: 'ai-valuation' as const,
            },
          ].map((tool) => (
            <div
              key={tool.title}
              className="flex flex-col justify-between p-6 rounded-2xl bg-[#FEFCF8] border border-[#E6DEC9] hover:border-[#C89B3C] transition-colors"
            >
              <div>
                <div className="w-11 h-11 rounded-xl bg-[#E5EFEA] text-[#0E2B20] flex items-center justify-center">
                  <tool.icon className="w-5 h-5" />
                </div>
                <h3 className="font-bold text-lg text-[#1C1F1D] mt-4">{tool.title}</h3>
                <p className="text-sm text-[#525954] mt-2 leading-relaxed">{tool.desc}</p>
              </div>
              <button
                type="button"
                onClick={() => navigate(tool.page)}
                className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#0E2B20] hover:text-[#936E1E] transition-colors"
              >
                {tool.action}
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* BOTTOM STATS BAR & TESTIMONIAL CAROUSEL (faithful to screenshot) */}
      <section className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 pb-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          {/* Dark Forest/Charcoal Metrics Strip */}
          <div className="lg:col-span-8 bg-[#0E2B20] text-[#FBF8F1] rounded-2xl border border-[#C89B3C]/30 px-6 py-8 grid grid-cols-2 sm:grid-cols-4 gap-6 items-center">
            {[
              { icon: Building2, value: `${properties.length}+`, label: 'Properties Listed' },
              { icon: Globe2, value: '7+', label: 'Cities Covered' },
              { icon: Users, value: '5+', label: 'Years Experience' },
              { icon: Award, value: '98%', label: 'Client Satisfaction' },
            ].map((stat) => (
              <div key={stat.label} className="flex items-center gap-3">
                <stat.icon className="w-7 h-7 text-[#DFB75B] shrink-0" />
                <div>
                  <div className="text-2xl font-bold tabular-nums leading-none">{stat.value}</div>
                  <div className="text-xs text-[#FBF8F1]/75 mt-1">{stat.label}</div>
                </div>
              </div>
            ))}
          </div>

          {/* What Our Clients Say */}
          <div className="lg:col-span-4 bg-[#FEFCF8] rounded-2xl border border-[#E6DEC9] p-6 flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2 mb-3">
              <h3 className="font-bold text-base text-[#1C1F1D]">What Our Clients Say</h3>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={prevTestimonial}
                  aria-label="Previous testimonial"
                  className="p-1.5 rounded-lg border border-[#E6DEC9] hover:bg-[#F4EFE3] text-[#1C1F1D]"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={nextTestimonial}
                  aria-label="Next testimonial"
                  className="p-1.5 rounded-lg border border-[#E6DEC9] hover:bg-[#F4EFE3] text-[#1C1F1D]"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="w-11 h-11 rounded-full bg-[#0E2B20] text-[#DFB75B] font-bold text-sm flex items-center justify-center shrink-0">
                {currentTestimonial.initials}
              </div>
              <div className="min-w-0">
                <p className="text-sm text-[#2B302D] leading-relaxed">
                  “{currentTestimonial.quote}”
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-[#525954]">
                  <span className="font-semibold text-[#1C1F1D]">{currentTestimonial.name}</span>
                  <span aria-hidden="true">·</span>
                  <span>{currentTestimonial.role}, {currentTestimonial.city}</span>
                </div>
                <div className="mt-1.5 flex items-center gap-0.5 text-[#C89B3C]">
                  {Array.from({ length: currentTestimonial.rating }).map((_, idx) => (
                    <Star key={idx} className="w-3.5 h-3.5 fill-current" />
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
