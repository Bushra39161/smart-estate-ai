import React from 'react';
import { ShieldCheck, Users, Building2, TrendingUp, ArrowRight } from 'lucide-react';
import { BRAND_LOGO, LIVING_IMG } from '../data/mockData';
import { useApp } from '../context/AppContext';
import { SafeImage } from '../components/SafeImage';

export const AboutPage: React.FC = () => {
  const { navigate } = useApp();

  return (
    <div className="bg-[#FBF8F1] py-12">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 space-y-14">
        {/* Hero Split */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-6 space-y-4">
            <p className="text-sm font-semibold text-[#936E1E]">About Smart Estate AI</p>
            <h1 className="text-3xl sm:text-5xl font-bold text-[#1C1F1D] leading-tight">
              Clearer Property Decisions Built Around Real Homes
            </h1>
            <p className="text-base text-[#525954] leading-relaxed">
              Smart Estate AI brings together buyers, sellers, tenants, property dealers, and platform administrators inside one transparent workflow—combining verified real estate photography, direct side-by-side comparison, visit scheduling, and AI-ready valuation and renovation tools.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <button
                type="button"
                onClick={() => navigate('buy')}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#0E2B20] text-[#FBF8F1] text-sm font-semibold hover:bg-[#143A2C]"
              >
                Explore Properties
                <ArrowRight className="w-4 h-4 text-[#DFB75B]" />
              </button>
              <button
                type="button"
                onClick={() => navigate('contact')}
                className="px-5 py-3 rounded-xl border border-[#E6DEC9] bg-[#FEFCF8] text-[#1C1F1D] text-sm font-semibold hover:border-[#C89B3C]"
              >
                Contact Our Team
              </button>
            </div>
          </div>
          <div className="lg:col-span-6">
            <div className="rounded-2xl overflow-hidden border border-[#E6DEC9] shadow-md aspect-[16/11]">
              <SafeImage src={LIVING_IMG} alt="Modern living room interior" className="w-full h-full object-cover" />
            </div>
          </div>
        </section>

        {/* Mission + Logo */}
        <section className="grid grid-cols-1 md:grid-cols-4 gap-5">
          {[
            { icon: ShieldCheck, title: 'Verified Listings', desc: 'Admin moderation ensures ownership and image details stay trustworthy.' },
            { icon: Building2, title: 'Real Photography', desc: 'Genuine exterior and interior house photos instead of generic templates.' },
            { icon: Users, title: '5 User Roles', desc: 'Tailored workflows for Buyers, Sellers, Tenants, Dealers, and Admins.' },
            { icon: TrendingUp, title: 'AI-Ready Architecture', desc: 'Phase 1 frontend prepares Finder, Assistant, Valuation, and Renovation flows.' },
          ].map((item) => (
            <div key={item.title} className="bg-[#FEFCF8] rounded-2xl border border-[#E6DEC9] p-6">
              <div className="w-11 h-11 rounded-xl bg-[#E5EFEA] text-[#0E2B20] flex items-center justify-center mb-4">
                <item.icon className="w-5 h-5" />
              </div>
              <h2 className="font-bold text-lg text-[#1C1F1D]">{item.title}</h2>
              <p className="text-sm text-[#525954] mt-2 leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </section>

        {/* Development Roadmap Strip */}
        <section className="bg-[#0E2B20] text-[#FBF8F1] rounded-2xl border border-[#C89B3C]/35 p-8 sm:p-10">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-8">
            <div>
              <p className="text-xs font-semibold text-[#DFB75B]">Platform Roadmap</p>
              <h2 className="text-2xl sm:text-3xl font-bold mt-1">Three-Phase Build Plan</h2>
            </div>
            <div className="bg-[#FBF8F1] rounded-xl p-2 border border-[#C89B3C]/50 w-fit">
              <img src={BRAND_LOGO} alt="Smart Estate AI Logo" className="h-12 w-auto object-contain" />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {[
              {
                phase: 'Phase 1 · Current',
                title: 'Complete 23-Page Frontend',
                desc: 'All approved pages, dashboards, side-by-side comparison, realistic sample data, and responsive layouts across mobile, tablet, and desktop.',
              },
              {
                phase: 'Phase 2 · Next',
                title: 'Supabase Database & Auth',
                desc: 'Connect 8 relational tables (Users, Properties, Images, Favorites, Visits, Reviews, Messages, Documents) with RLS security and Storage.',
              },
              {
                phase: 'Phase 3 · Planned',
                title: 'Live AI Intelligence',
                desc: 'Secure server-side AI integration powering Finder recommendations, conversational Assistant, Renovation concepts, and Valuation modeling.',
              },
            ].map((step) => (
              <div key={step.phase} className="rounded-xl bg-[#143A2C] border border-[#C89B3C]/25 p-5">
                <div className="text-xs font-semibold text-[#DFB75B]">{step.phase}</div>
                <h3 className="font-bold text-lg mt-1.5">{step.title}</h3>
                <p className="text-sm text-[#FBF8F1]/80 mt-2 leading-relaxed">{step.desc}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};
