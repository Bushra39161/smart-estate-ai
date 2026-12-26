import React from 'react';
import { Heart, MapPin, BedDouble, Bath, Maximize2, ArrowLeftRight } from 'lucide-react';
import { Property } from '../types';
import { formatPrice } from '../data/mockData';
import { useApp } from '../context/AppContext';
import { SafeImage } from './SafeImage';

interface PropertyCardProps {
  property: Property;
  compact?: boolean;
  onView?: (id: string) => void;
}

export const PropertyCard: React.FC<PropertyCardProps> = ({ property, compact = false, onView }) => {
  const { favorites, toggleFavorite, navigate, addToCompareQuick, compareLeftId, compareRightId } =
    useApp();

  const isSaved = favorites.includes(property.id);
  const inCompare = compareLeftId === property.id || compareRightId === property.id;

  const openDetails = () => {
    if (onView) {
      onView(property.id);
    } else {
      navigate('property-details', { propertyId: property.id });
    }
  };

  return (
    <article className="group flex flex-col h-full bg-[#FEFCF8] rounded-2xl border border-[#E6DEC9] overflow-hidden transition-all duration-200 hover:border-[#C89B3C] hover:shadow-lg">
      {/* Image Section */}
      <div className={`relative overflow-hidden cursor-pointer ${compact ? 'aspect-[4/3]' : 'aspect-[16/11]'}`} onClick={openDetails}>
        <SafeImage
          src={property.images[0]}
          alt={property.title}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#111413]/75 via-[#111413]/15 to-transparent" />

        {/* Purpose label */}
        <span
          className={`absolute top-3 left-3 px-2.5 py-1 rounded-md text-xs font-semibold tracking-wide ${
            property.purpose === 'sale'
              ? 'bg-[#C89B3C] text-[#111413]'
              : 'bg-[#0E2B20] text-[#FBF8F1]'
          }`}
        >
          {property.purpose === 'sale' ? 'For Sale' : 'For Rent'}
        </span>

        {/* Save button */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            toggleFavorite(property.id);
          }}
          aria-label={isSaved ? 'Remove from favorites' : 'Save to favorites'}
          className={`absolute top-3 right-3 w-9 h-9 rounded-full flex items-center justify-center transition-colors shadow-sm ${
            isSaved
              ? 'bg-[#C89B3C] text-[#111413]'
              : 'bg-[#FEFCF8]/95 text-[#1C1F1D] hover:bg-[#FEFCF8]'
          }`}
        >
          <Heart className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
        </button>

        {/* Price overlay */}
        <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between gap-2">
          <div className="px-3 py-1 rounded-lg bg-[#111413]/85 text-[#FBF8F1] font-bold text-base tabular-nums">
            {formatPrice(property.price, property.purpose, property.currency)}
          </div>
          {!compact && property.availability !== 'Available' && (
            <span className="px-2 py-0.5 rounded bg-[#FEFCF8]/90 text-[#1C1F1D] text-xs font-medium">
              {property.availability}
            </span>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="flex flex-col flex-1 p-4">
        <button
          type="button"
          onClick={openDetails}
          className="text-left focus-visible:underline"
        >
          <h3 className="font-bold text-[#1C1F1D] text-base leading-snug line-clamp-1 group-hover:text-[#0E2B20] transition-colors">
            {property.title}
          </h3>
        </button>

        <div className="flex items-center gap-1.5 text-xs text-[#525954] mt-1.5 line-clamp-1">
          <MapPin className="w-3.5 h-3.5 shrink-0 text-[#936E1E]" />
          <span className="truncate">{property.location}</span>
        </div>

        <div className="flex items-center justify-between gap-2 mt-4 pt-3 border-t border-[#E6DEC9] text-xs text-[#2B302D] tabular-nums">
          <span className="inline-flex items-center gap-1 whitespace-nowrap">
            <BedDouble className="w-3.5 h-3.5 text-[#0E2B20]" />
            {property.bedrooms} Beds
          </span>
          <span className="inline-flex items-center gap-1 whitespace-nowrap">
            <Bath className="w-3.5 h-3.5 text-[#0E2B20]" />
            {property.bathrooms} Baths
          </span>
          <span className="inline-flex items-center gap-1 whitespace-nowrap">
            <Maximize2 className="w-3.5 h-3.5 text-[#0E2B20]" />
            {property.coveredAreaSqft.toLocaleString()} sqft
          </span>
        </div>

        {!compact && (
          <div className="flex items-center gap-2 mt-4">
            <button
              type="button"
              onClick={openDetails}
              className="flex-1 py-2 px-3 rounded-lg bg-[#0E2B20] text-[#FBF8F1] text-xs font-semibold hover:bg-[#143A2C] transition-colors whitespace-nowrap"
            >
              View Details
            </button>
            <button
              type="button"
              onClick={() => {
                addToCompareQuick(property.id);
              }}
              aria-label={`Compare ${property.title}`}
              className={`px-3 py-2 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                inCompare
                  ? 'border-[#C89B3C] bg-[#FAF1D8] text-[#1C1F1D]'
                  : 'border-[#E6DEC9] text-[#2B302D] hover:border-[#0E2B20]'
              }`}
            >
              <ArrowLeftRight className="w-3.5 h-3.5" />
              {inCompare ? 'Added' : 'Compare'}
            </button>
          </div>
        )}
      </div>
    </article>
  );
};
