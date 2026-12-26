import React, { useState } from 'react';
import { UploadCloud, CheckCircle2, X, AlertCircle } from 'lucide-react';
import { ALL_FACILITIES, CITIES, LIVING_IMG, formatPKR } from '../data/mockData';
import { useApp } from '../context/AppContext';
import { PropertyPurpose, PropertyType } from '../types';
import { TEAM_EMAILS, sendToAllTeamEmails } from '../utils/emailService';
import { apiUploadImages } from '../services/api';
import { getAreaCoordinates } from '../utils/propertyCoordinates';

export const SellPropertyPage: React.FC = () => {
  const { addProperty, currentUser, navigate, showToast } = useApp();

  const [title, setTitle] = useState('');
  const [purpose, setPurpose] = useState<PropertyPurpose>('sale');
  const [type, setType] = useState<PropertyType>('House');
  const [price, setPrice] = useState('');
  const [city, setCity] = useState('Mohalla Qazian Wala');
  const [neighborhood, setNeighborhood] = useState('');
  const [bedrooms, setBedrooms] = useState('4');
  const [bathrooms, setBathrooms] = useState('4');
  const [coveredArea, setCoveredArea] = useState('');
  const [plotLabel, setPlotLabel] = useState('10 Marla (2,722 sq ft)');
  const [yearBuilt, setYearBuilt] = useState('2025');
  const [furnished, setFurnished] = useState<'Furnished' | 'Semi-Furnished' | 'Unfurnished'>('Semi-Furnished');
  const [description, setDescription] = useState('');
  const [facilities, setFacilities] = useState<string[]>(['Car Parking', 'Balcony', 'CCTV Security']);
  const [uploadedPreviews, setUploadedPreviews] = useState<string[]>([]);
  const [uploadedFiles, setUploadedFiles] = useState<File[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submittedId, setSubmittedId] = useState<string | null>(null);
  const [emailSummary, setEmailSummary] = useState('');

  const toggleFacility = (fac: string) => {
    setFacilities((prev) => (prev.includes(fac) ? prev.filter((f) => f !== fac) : [...prev, fac]));
  };

  const handleFiles = (files: FileList | null) => {
    if (!files) return;
    const selected = Array.from(files).slice(0, 6 - uploadedPreviews.length);
    setUploadedFiles((prev) => [...prev, ...selected]);
    selected.forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setUploadedPreviews((prev) => [...prev, reader.result as string]);
        }
      };
      reader.readAsDataURL(file);
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const nextErr: Record<string, string> = {};
    if (title.trim().length < 5) nextErr.title = 'Enter a descriptive title (at least 5 characters).';
    if (!price || Number(price) <= 0) nextErr.price = 'Enter a valid price amount.';
    if (!neighborhood.trim()) nextErr.neighborhood = 'Enter the sector, block, or neighborhood.';
    if (!coveredArea || Number(coveredArea) < 200) nextErr.coveredArea = 'Enter covered area in sq ft.';
    if (description.trim().length < 20) nextErr.description = 'Add a short description (at least 20 characters).';

    setErrors(nextErr);
    if (Object.keys(nextErr).length > 0) {
      showToast('Please fix the highlighted fields.', 'error');
      return;
    }

    setSubmitting(true);
    let finalImages =
      uploadedPreviews.length > 0
        ? uploadedPreviews
        : ['/assets/aistudio/House13_408f2aaa.jpeg', LIVING_IMG];

    if (uploadedFiles.length > 0 && currentUser) {
      const uploadRes = await apiUploadImages(uploadedFiles);
      if (uploadRes.ok && uploadRes.data?.urls?.length) {
        finalImages = uploadRes.data.urls;
      }
    }

    const areaCoords = getAreaCoordinates(city);
    const created = addProperty({
      title: title.trim(),
      purpose,
      price: Number(price),
      currency: 'Rs.',
      location: `${neighborhood.trim() ? neighborhood.trim() + ', ' : ''}${city}, Soon Valley`,
      city,
      neighborhood: neighborhood.trim(),
      latitude: areaCoords.lat,
      longitude: areaCoords.lng,
      type,
      bedrooms: Number(bedrooms),
      bathrooms: Number(bathrooms),
      coveredAreaSqft: Number(coveredArea),
      plotSizeLabel: plotLabel.trim() || `${coveredArea} sq ft`,
      plotSizeSqft: Number(coveredArea),
      yearBuilt: Number(yearBuilt) || 2025,
      parkingSpaces: 2,
      furnished,
      facilities,
      description: description.trim(),
      images: finalImages,
      availability: 'Available',
      listingStatus: 'Pending',
      featured: false,
      sellerId: currentUser?.id ?? 'user-seller-1',
      sellerName: currentUser?.name ?? 'Guest Seller',
      sellerRole: currentUser?.role ?? 'Seller',
      sellerPhone: currentUser?.phone ?? 'Not provided',
      sellerEmail: currentUser?.email ?? 'Not provided',
    });

    const delivery = await sendToAllTeamEmails({
      subject: `New Listing Submitted: ${created.title}`,
      replyTo: currentUser?.email,
      fields: {
        Form: 'Sell / List Property Form',
        Title: created.title,
        Purpose: created.purpose === 'sale' ? 'For Sale' : 'For Rent',
        Price: formatPKR(created.price),
        Location: created.location,
        Type: created.type,
        Bedrooms: created.bedrooms,
        Bathrooms: created.bathrooms,
        Area: `${created.coveredAreaSqft} sq ft`,
        Seller: created.sellerName,
        SellerEmail: created.sellerEmail,
        SellerPhone: created.sellerPhone,
        Description: created.description,
      },
    });
    setSubmitting(false);

    if (delivery.allSent) {
      setEmailSummary(`Sent to all 3 emails: ${TEAM_EMAILS.join(', ')}`);
      showToast('Listing submitted & emailed to all 3 team emails!', 'success');
    } else if (delivery.anySent) {
      setEmailSummary(`Sent to ${delivery.sentEmails.length}/3 emails (${delivery.sentEmails.join(', ')}).`);
      showToast(`Listing saved & emailed to ${delivery.sentEmails.length}/3 emails.`, 'info');
    } else {
      setEmailSummary(`Saved in Admin Queue. Confirm FormSubmit activation in ${TEAM_EMAILS.join(', ')} for auto-email.`);
      showToast('Listing submitted for admin verification!', 'success');
    }

    setSubmittedId(created.id);
  };

  if (submittedId) {
    return (
      <div className="bg-[#FBF8F1] min-h-[70vh] flex items-center justify-center p-6">
        <div className="max-w-lg w-full bg-[#FEFCF8] rounded-2xl border border-[#E6DEC9] p-8 text-center">
          <div className="w-14 h-14 rounded-full bg-[#E5EFEA] text-[#0E2B20] flex items-center justify-center mx-auto mb-4">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-bold text-[#1C1F1D]">Property Listing Submitted</h1>
          <p className="text-sm text-[#525954] mt-3 leading-relaxed">
            Your listing <strong>{title}</strong> has been added to our review queue and is visible inside the Admin Property Management dashboard.
          </p>
          {emailSummary && (
            <p className="text-xs text-[#0E2B20] font-medium mt-3 break-all">{emailSummary}</p>
          )}
          <div className="mt-6 flex flex-col sm:flex-row gap-3 justify-center">
            <button
              type="button"
              onClick={() => navigate('property-details', { propertyId: submittedId })}
              className="px-5 py-2.5 rounded-xl bg-[#0E2B20] text-[#FBF8F1] text-sm font-semibold hover:bg-[#143A2C]"
            >
              Preview Listing
            </button>
            <button
              type="button"
              onClick={() => navigate('admin-properties')}
              className="px-5 py-2.5 rounded-xl border border-[#C89B3C] text-[#1C1F1D] text-sm font-semibold hover:bg-[#FAF1D8]"
            >
              View in Admin Queue
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#FBF8F1] py-10">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="pb-6 border-b border-[#E6DEC9]">
          <p className="text-sm font-semibold text-[#936E1E]">Seller &amp; Dealer Portal</p>
          <h1 className="text-3xl sm:text-4xl font-bold text-[#1C1F1D] mt-1">Sell or List a Property</h1>
          <p className="text-sm text-[#525954] mt-2">
            Provide accurate specifications, select facilities, and attach photos to publish your listing for review.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-8 bg-[#FEFCF8] rounded-2xl border border-[#E6DEC9] p-6 sm:p-8 space-y-6">
          {/* Basic Info */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="md:col-span-2">
              <label className="block text-sm font-semibold text-[#1C1F1D] mb-1.5">Property Title</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., 10 Marla Modern Corner House in F-11"
                className="w-full px-4 py-2.5 rounded-xl border border-[#E6DEC9] bg-[#FBF8F1] text-sm focus:border-[#C89B3C] focus:outline-none"
              />
              {errors.title && (
                <p className="text-xs text-red-700 mt-1 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5" /> {errors.title}
                </p>
              )}
            </div>

            <div>
              <label className="block text-sm font-semibold text-[#1C1F1D] mb-1.5">Listing Purpose</label>
              <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#F4EFE3]">
                {(['sale', 'rent'] as const).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPurpose(p)}
                    className={`py-2 rounded-lg text-sm font-semibold transition-colors ${
                      purpose === p ? 'bg-[#0E2B20] text-[#FBF8F1]' : 'text-[#525954] hover:text-[#1C1F1D]'
                    }`}
                  >
                    {p === 'sale' ? 'For Sale' : 'For Rent'}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-[#1C1F1D] mb-1.5">Property Type</label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as PropertyType)}
                className="w-full px-4 py-2.5 rounded-xl border border-[#E6DEC9] bg-[#FBF8F1] text-sm focus:border-[#C89B3C] focus:outline-none"
              >
                {(['House', 'Villa', 'Apartment', 'Penthouse', 'Bungalow', 'Cottage'] as PropertyType[]).map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold text-[#1C1F1D] mb-1.5">
                {purpose === 'sale' ? 'Asking Price (PKR / Rs.)' : 'Monthly Rent (PKR / Rs.)'}
              </label>
              <input
                type="number"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder={purpose === 'sale' ? '15000000' : '45000'}
                className="w-full px-4 py-2.5 rounded-xl border border-[#E6DEC9] bg-[#FBF8F1] text-sm tabular-nums focus:border-[#C89B3C] focus:outline-none"
              />
              {errors.price && <p className="text-xs text-red-700 mt-1">{errors.price}</p>}
            </div>

            <div>
              <label className="block text-sm font-semibold text-[#1C1F1D] mb-1.5">City</label>
              <select
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-[#E6DEC9] bg-[#FBF8F1] text-sm focus:border-[#C89B3C] focus:outline-none"
              >
                {CITIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold text-[#1C1F1D] mb-1.5">Neighborhood / Sector</label>
              <input
                type="text"
                value={neighborhood}
                onChange={(e) => setNeighborhood(e.target.value)}
                placeholder="e.g., Near Jamia Masjid, Mohalla Qazian Wala"
                className="w-full px-4 py-2.5 rounded-xl border border-[#E6DEC9] bg-[#FBF8F1] text-sm focus:border-[#C89B3C] focus:outline-none"
              />
              {errors.neighborhood && <p className="text-xs text-red-700 mt-1">{errors.neighborhood}</p>}
            </div>

            <div>
              <label className="block text-sm font-semibold text-[#1C1F1D] mb-1.5">Furnishing Status</label>
              <select
                value={furnished}
                onChange={(e) => setFurnished(e.target.value as typeof furnished)}
                className="w-full px-4 py-2.5 rounded-xl border border-[#E6DEC9] bg-[#FBF8F1] text-sm focus:border-[#C89B3C] focus:outline-none"
              >
                <option value="Furnished">Furnished</option>
                <option value="Semi-Furnished">Semi-Furnished</option>
                <option value="Unfurnished">Unfurnished</option>
              </select>
            </div>
          </div>

          {/* Specifications */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t border-[#E6DEC9]">
            <div>
              <label className="block text-sm font-semibold text-[#1C1F1D] mb-1.5">Bedrooms</label>
              <input
                type="number"
                min={1}
                value={bedrooms}
                onChange={(e) => setBedrooms(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-[#E6DEC9] bg-[#FBF8F1] text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-[#1C1F1D] mb-1.5">Bathrooms</label>
              <input
                type="number"
                min={1}
                value={bathrooms}
                onChange={(e) => setBathrooms(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-[#E6DEC9] bg-[#FBF8F1] text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-[#1C1F1D] mb-1.5">Covered Area (sq ft)</label>
              <input
                type="number"
                value={coveredArea}
                onChange={(e) => setCoveredArea(e.target.value)}
                placeholder="3200"
                className="w-full px-3 py-2.5 rounded-xl border border-[#E6DEC9] bg-[#FBF8F1] text-sm tabular-nums"
              />
              {errors.coveredArea && <p className="text-xs text-red-700 mt-1">{errors.coveredArea}</p>}
            </div>
            <div>
              <label className="block text-sm font-semibold text-[#1C1F1D] mb-1.5">Year Built</label>
              <input
                type="number"
                value={yearBuilt}
                onChange={(e) => setYearBuilt(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-[#E6DEC9] bg-[#FBF8F1] text-sm tabular-nums"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-[#1C1F1D] mb-1.5">Plot Size Label</label>
            <input
              type="text"
              value={plotLabel}
              onChange={(e) => setPlotLabel(e.target.value)}
              placeholder="e.g., 10 Marla (2,722 sq ft)"
              className="w-full px-4 py-2.5 rounded-xl border border-[#E6DEC9] bg-[#FBF8F1] text-sm"
            />
          </div>

          {/* Facilities */}
          <div className="pt-4 border-t border-[#E6DEC9]">
            <label className="block text-sm font-semibold text-[#1C1F1D] mb-3">Facilities &amp; Amenities</label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {ALL_FACILITIES.map((fac) => {
                const active = facilities.includes(fac);
                return (
                  <button
                    key={fac}
                    type="button"
                    onClick={() => toggleFacility(fac)}
                    className={`px-3 py-2 rounded-lg border text-xs font-medium text-left transition-colors ${
                      active
                        ? 'bg-[#E5EFEA] border-[#0E2B20] text-[#0E2B20]'
                        : 'bg-[#FBF8F1] border-[#E6DEC9] text-[#525954] hover:border-[#C89B3C]'
                    }`}
                  >
                    {fac}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Description */}
          <div className="pt-4 border-t border-[#E6DEC9]">
            <label className="block text-sm font-semibold text-[#1C1F1D] mb-1.5">Property Description</label>
            <textarea
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the architecture, neighborhood proximity, lighting, kitchen finishes, and special features..."
              className="w-full px-4 py-3 rounded-xl border border-[#E6DEC9] bg-[#FBF8F1] text-sm focus:border-[#C89B3C] focus:outline-none"
            />
            {errors.description && <p className="text-xs text-red-700 mt-1">{errors.description}</p>}
          </div>

          {/* Image Upload */}
          <div className="pt-4 border-t border-[#E6DEC9]">
            <label className="block text-sm font-semibold text-[#1C1F1D] mb-2">Upload Property Photos (up to 6)</label>
            <label className="flex flex-col items-center justify-center border-2 border-dashed border-[#C89B3C]/60 rounded-2xl bg-[#FDF9EE] p-8 cursor-pointer hover:bg-[#FAF1D8]/50 transition-colors">
              <UploadCloud className="w-8 h-8 text-[#936E1E] mb-2" />
              <span className="text-sm font-semibold text-[#1C1F1D]">Click to select real house photographs</span>
              <span className="text-xs text-[#525954] mt-1">JPG or PNG · Stored in browser preview for Phase 1</span>
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={(e) => handleFiles(e.target.files)}
                className="hidden"
              />
            </label>

            {uploadedPreviews.length > 0 && (
              <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-3">
                {uploadedPreviews.map((src, i) => (
                  <div key={i} className="relative rounded-xl overflow-hidden border border-[#E6DEC9] aspect-[4/3]">
                    <img src={src} alt={`Upload ${i + 1}`} className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => {
                        setUploadedPreviews((prev) => prev.filter((_, idx) => idx !== i));
                        setUploadedFiles((prev) => prev.filter((_, idx) => idx !== i));
                      }}
                      aria-label="Remove image"
                      className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-[#111413]/80 text-white flex items-center justify-center"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-4 border-t border-[#E6DEC9]">
            <p className="text-xs text-[#525954]">
              Listings enter <strong>Pending</strong> status until approved by an Admin.
            </p>
            <button
              type="submit"
              disabled={submitting}
              className="w-full sm:w-auto px-8 py-3 rounded-xl bg-[#0E2B20] text-[#FBF8F1] text-sm font-bold hover:bg-[#143A2C] transition-colors disabled:opacity-60"
            >
              {submitting ? 'Submitting & Emailing Team...' : 'Submit Listing for Review'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
