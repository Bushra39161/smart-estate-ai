import React from 'react';
import { Heart, ArrowLeftRight, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PropertyCard } from '../components/PropertyCard';

export const FavoritesPage: React.FC = () => {
  const { properties, favorites, toggleFavorite, navigate } = useApp();
  const saved = properties.filter((p) => favorites.includes(p.id));

  return (
    <div className="bg-[#FBF8F1] min-h-[75vh] py-10">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#E6DEC9]">
          <div>
            <p className="text-sm font-semibold text-[#936E1E]">Shortlisted Homes</p>
            <h1 className="text-3xl sm:text-4xl font-bold text-[#1C1F1D] mt-1">
              Favorites / Saved Properties
            </h1>
            <p className="text-sm text-[#525954] mt-1.5 tabular-nums">
              {saved.length} saved {saved.length === 1 ? 'property' : 'properties'} ready to compare or book.
            </p>
          </div>
          {saved.length >= 2 && (
            <button
              type="button"
              onClick={() => navigate('compare', { compareA: saved[0].id, compareB: saved[1].id })}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#DFB75B] text-[#111413] text-sm font-bold hover:bg-[#C89B3C]"
            >
              <ArrowLeftRight className="w-4 h-4" />
              Compare Top 2 Saved
            </button>
          )}
        </div>

        {saved.length === 0 ? (
          <div className="mt-10 bg-[#FEFCF8] rounded-2xl border border-[#E6DEC9] p-12 text-center">
            <div className="w-12 h-12 rounded-xl bg-[#F4EFE3] text-[#936E1E] flex items-center justify-center mx-auto mb-4">
              <Heart className="w-6 h-6" />
            </div>
            <h2 className="text-xl font-bold text-[#1C1F1D]">No Saved Properties Yet</h2>
            <p className="text-sm text-[#525954] mt-2 max-w-md mx-auto">
              Tap the heart icon on any listing across Buy Property or Rent Property to shortlist your favorite homes here.
            </p>
            <button
              type="button"
              onClick={() => navigate('buy')}
              className="mt-5 px-6 py-2.5 rounded-xl bg-[#0E2B20] text-[#FBF8F1] text-sm font-semibold"
            >
              Browse Properties
            </button>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {saved.map((p) => (
              <div key={p.id} className="space-y-2">
                <PropertyCard property={p} />
                <button
                  type="button"
                  onClick={() => toggleFavorite(p.id)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#525954] hover:text-red-700 px-1"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Remove from Favorites
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
