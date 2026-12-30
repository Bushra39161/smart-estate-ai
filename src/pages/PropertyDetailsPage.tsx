import React, { useEffect, useRef, useState } from 'react';
import {
  MapPin,
  BedDouble,
  Bath,
  Maximize2,
  Calendar,
  Car,
  Heart,
  ArrowLeftRight,
  Phone,
  Mail,
  CheckCircle2,
  ChevronLeft,
  MessageSquare,
  Star,
  ExternalLink,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatPrice } from '../data/mockData';
import { SafeImage } from '../components/SafeImage';
import { TEAM_EMAILS, sendToAllTeamEmails, buildTeamMailto } from '../utils/emailService';
import { PropertyCard } from '../components/PropertyCard';
import { PropertyMap } from '../components/PropertyMap';
import { Modal } from '../components/Modal';
import { getPropertyCoordinates } from '../utils/propertyCoordinates';
import {
  ReviewRecord,
  apiFetchReviews,
  apiSubmitReview,
  apiSubmitPropertyInquiryWebhook,
} from '../services/api';

export const PropertyDetailsPage: React.FC = () => {
  const {
    properties,
    selectedPropertyId,
    favorites,
    toggleFavorite,
    navigate,
    addToCompareQuick,
    sendMessage,
    addInquiry,
    currentUser,
    showToast,
  } = useApp();

  const property = properties.find((p) => p.id === selectedPropertyId) ?? properties[0];
  const [activeImg, setActiveImg] = useState(0);
  const [msgOpen, setMsgOpen] = useState(false);
  const [inqName, setInqName] = useState(currentUser?.name ?? '');
  const [inqEmail, setInqEmail] = useState(currentUser?.email ?? '');
  const [inqPhone, setInqPhone] = useState(currentUser?.phone ?? '');
  const [msgBody, setMsgBody] = useState('');
  const [sendingInq, setSendingInq] = useState(false);
  const [inqError, setInqError] = useState('');
  const submittingInqRef = useRef(false);

  const [reviews, setReviews] = useState<ReviewRecord[]>([]);
  const [avgRating, setAvgRating] = useState<number>(0);
  const [reviewName, setReviewName] = useState(currentUser?.name ?? '');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [showNearbyOnMap, setShowNearbyOnMap] = useState(false);

  useEffect(() => {
    if (!property?.id) {
      setReviews([]);
      setAvgRating(0);
      return;
    }
    let active = true;
    const loadExtras = async () => {
      const res = await apiFetchReviews(property.id);
      if (!active || !res.ok || !res.data) return;
      setReviews(res.data.reviews);
      setAvgRating(res.data.averageRating);
    };
    void loadExtras();
    return () => {
      active = false;
    };
  }, [property?.id]);

  if (!property) return null;

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanComment = reviewComment.trim();
    if (!cleanComment) return;
    if (!currentUser) {
      showToast('Please sign in first to submit a verified review.', 'error');
      navigate('login');
      return;
    }

    setSubmittingReview(true);
    const res = await apiSubmitReview(
      property.id,
      reviewRating,
      cleanComment,
      reviewName.trim() || currentUser.name
    );
    setSubmittingReview(false);

    if (!res.ok || !res.data) {
      showToast(res.error || 'Could not submit review.', 'error');
      return;
    }

    setReviews((prev) => [res.data!.review, ...prev]);
    setAvgRating(res.data.averageRating);
    setReviewComment('');
    showToast('Review saved to database. Thank you!', 'success');
  };

  const isSaved = favorites.includes(property.id);
  const related = properties
    .filter((p) => p.id !== property.id && p.purpose === property.purpose)
    .slice(0, 3);

  const safeImgIndex = activeImg < property.images.length ? activeImg : 0;

  const handleSendInquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingInqRef.current || sendingInq) return;

    const cleanBody = msgBody.trim();
    const senderName = (inqName.trim() || currentUser?.name || '').trim();
    const senderEmail = (inqEmail.trim() || currentUser?.email || '').trim();
    const senderPhone = (inqPhone.trim() || currentUser?.phone || '').trim();

    if (!senderName || senderName.length < 2) {
      const msg = 'Please enter your full name (at least 2 characters).';
      setInqError(msg);
      showToast(msg, 'error');
      return;
    }

    if (!senderEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(senderEmail)) {
      const msg = 'Please enter a valid email address.';
      setInqError(msg);
      showToast(msg, 'error');
      return;
    }

    if (!cleanBody || cleanBody.length < 5) {
      const msg = 'Please enter your inquiry message (at least 5 characters).';
      setInqError(msg);
      showToast(msg, 'error');
      return;
    }

    setInqError('');
    submittingInqRef.current = true;
    setSendingInq(true);
    try {
      const priceLabel = formatPrice(property.price, property.purpose, property.currency);
      const webhookRes = await apiSubmitPropertyInquiryWebhook({
        fullName: senderName,
        email: senderEmail,
        phone: senderPhone,
        message: cleanBody,
        propertyId: property.id,
        propertyTitle: property.title,
        location: property.location,
        price: priceLabel,
        purpose: property.purpose,
      });

      if (!webhookRes.ok || !webhookRes.data?.ok) {
        const msg =
          webhookRes.error ||
          'We could not submit your property inquiry right now. Please try again shortly.';
        setInqError(msg);
        showToast(msg, 'error');
        return;
      }

      // Preserve existing SQLite message/inquiry persistence and team email notification
      sendMessage(property.sellerName, property.title, cleanBody);
      addInquiry({
        name: senderName,
        email: senderEmail,
        phone: senderPhone || undefined,
        topic: `Property Inquiry: ${property.title}`,
        message: cleanBody,
        deliveryStatus: 'Emailed',
      });

      void sendToAllTeamEmails({
        subject: `Property Inquiry: ${property.title}`,
        replyTo: senderEmail,
        fields: {
          Form: 'Property Inquiry Modal',
          Property: property.title,
          Location: property.location,
          Price: priceLabel,
          Name: senderName,
          Email: senderEmail,
          Phone: senderPhone || 'Not provided',
          Message: cleanBody,
        },
      });

      showToast('Property inquiry sent and saved successfully!', 'success');
      setMsgBody('');
      setInqError('');
      setMsgOpen(false);
    } catch {
      const msg =
        'Unable to send your inquiry due to a network error. Please check your connection and try again.';
      setInqError(msg);
      showToast(msg, 'error');
    } finally {
      submittingInqRef.current = false;
      setSendingInq(false);
    }
  };

  return (
    <div className="bg-[#FBF8F1] py-8 sm:py-10">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={() => navigate(property.purpose === 'sale' ? 'buy' : 'rent')}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0E2B20] hover:text-[#936E1E] mb-6"
        >
          <ChevronLeft className="w-4 h-4" />
          Back to {property.purpose === 'sale' ? 'Buy Property' : 'Rent Property'}
        </button>

        {/* Top Summary Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-6">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[#525954] mb-2">
              <span className="text-[#936E1E]">
                {property.purpose === 'sale' ? 'For Sale' : 'For Rent'}
              </span>
              <span aria-hidden="true">·</span>
              <span>{property.type}</span>
              <span aria-hidden="true">·</span>
              <span>{property.availability}</span>
              <span aria-hidden="true">·</span>
              <span>Built {property.yearBuilt}</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-bold text-[#1C1F1D]">{property.title}</h1>
            <p className="mt-2 inline-flex items-center gap-1.5 text-sm text-[#525954]">
              <MapPin className="w-4 h-4 text-[#936E1E]" />
              {property.location}
            </p>
          </div>
          <div className="flex flex-col lg:items-end gap-2">
            <div className="text-3xl font-bold text-[#0E2B20] tabular-nums">
              {formatPrice(property.price, property.purpose, property.currency)}
            </div>
            <p className="text-xs text-[#525954] tabular-nums">
              {property.purpose === 'sale'
                ? `Rs. ${Math.round(property.price / Math.max(property.coveredAreaSqft, 1)).toLocaleString('en-PK')} per sq ft`
                : `${property.furnished} · Monthly Lease`}
            </p>
          </div>
        </div>

        {/* Main Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left Gallery + Details */}
          <div className="lg:col-span-8 space-y-6">
            {/* Gallery */}
            <div className="bg-[#FEFCF8] rounded-2xl border border-[#E6DEC9] p-3">
              <div className="aspect-[16/10] rounded-xl overflow-hidden bg-[#111413]">
                <SafeImage
                  src={property.images[safeImgIndex]}
                  alt={`${property.title} view ${safeImgIndex + 1}`}
                  loading="eager"
                  className="w-full h-full object-cover"
                />
              </div>
              {property.images.length > 1 && (
                <div className="mt-3 grid grid-cols-4 gap-3">
                  {property.images.map((img, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setActiveImg(i)}
                      className={`aspect-[4/3] rounded-xl overflow-hidden border-2 transition-all ${
                        safeImgIndex === i ? 'border-[#C89B3C]' : 'border-transparent opacity-75 hover:opacity-100'
                      }`}
                    >
                      <SafeImage src={img} alt={`Thumbnail ${i + 1}`} className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Quick Specifications Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              {[
                { icon: BedDouble, label: 'Bedrooms', value: `${property.bedrooms}` },
                { icon: Bath, label: 'Bathrooms', value: `${property.bathrooms}` },
                { icon: Maximize2, label: 'Covered Area', value: `${property.coveredAreaSqft.toLocaleString()} sq ft` },
                { icon: Car, label: 'Parking', value: `${property.parkingSpaces} cars` },
                { icon: Calendar, label: 'Year Built', value: `${property.yearBuilt}` },
              ].map((spec) => (
                <div key={spec.label} className="bg-[#FEFCF8] rounded-xl border border-[#E6DEC9] p-4">
                  <spec.icon className="w-4 h-4 text-[#936E1E] mb-2" />
                  <div className="text-base font-bold text-[#1C1F1D] tabular-nums">{spec.value}</div>
                  <div className="text-xs text-[#525954]">{spec.label}</div>
                </div>
              ))}
            </div>

            {/* Description & Plot */}
            <div className="bg-[#FEFCF8] rounded-2xl border border-[#E6DEC9] p-6">
              <h2 className="text-xl font-bold text-[#1C1F1D]">Property Overview</h2>
              <p className="mt-3 text-sm sm:text-base text-[#525954] leading-relaxed">
                {property.description}
              </p>
              <div className="mt-5 pt-5 border-t border-[#E6DEC9] grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
                <div>
                  <span className="text-[#6B736D]">Plot Size</span>
                  <div className="font-semibold text-[#1C1F1D] mt-0.5">{property.plotSizeLabel}</div>
                </div>
                <div>
                  <span className="text-[#6B736D]">Furnishing</span>
                  <div className="font-semibold text-[#1C1F1D] mt-0.5">{property.furnished}</div>
                </div>
                <div>
                  <span className="text-[#6B736D]">Availability</span>
                  <div className="font-semibold text-[#0E2B20] mt-0.5">{property.availability}</div>
                </div>
              </div>
            </div>

            {/* Facilities */}
            <div className="bg-[#FEFCF8] rounded-2xl border border-[#E6DEC9] p-6">
              <h2 className="text-xl font-bold text-[#1C1F1D] mb-4">Facilities &amp; Amenities</h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {property.facilities.map((fac) => (
                  <div key={fac} className="flex items-center gap-2 text-sm text-[#2B302D]">
                    <CheckCircle2 className="w-4 h-4 text-[#0E2B20] shrink-0" />
                    <span>{fac}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Interactive OpenStreetMap Location */}
            {(() => {
              const coords = getPropertyCoordinates(property);
              const nearbyList = showNearbyOnMap
                ? [property, ...properties.filter((p) => p.id !== property.id && p.listingStatus !== 'Rejected').slice(0, 6)]
                : [property];
              const osmDirectionsUrl = `https://www.openstreetmap.org/?mlat=${coords.lat}&mlon=${coords.lng}#map=16/${coords.lat}/${coords.lng}`;
              return (
                <div className="bg-[#FEFCF8] rounded-2xl border border-[#E6DEC9] p-6">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                    <div>
                      <h2 className="text-xl font-bold text-[#1C1F1D]">Location &amp; Neighborhood Map</h2>
                      <p className="mt-1 inline-flex items-center gap-1.5 text-sm text-[#525954]">
                        <MapPin className="w-4 h-4 text-[#936E1E] shrink-0" />
                        <span>{property.location}</span>
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setShowNearbyOnMap((v) => !v)}
                        className={`px-3 py-1.5 rounded-xl border text-xs font-semibold transition-colors ${
                          showNearbyOnMap
                            ? 'bg-[#0E2B20] border-[#0E2B20] text-[#DFB75B]'
                            : 'bg-[#FBF8F1] border-[#E6DEC9] text-[#1C1F1D] hover:border-[#C89B3C]'
                        }`}
                      >
                        {showNearbyOnMap ? 'Showing Nearby' : 'Show Nearby Listings'}
                      </button>
                      <a
                        href={osmDirectionsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#DFB75B] text-[#111413] text-xs font-bold hover:bg-[#C89B3C] transition-colors"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        Open in Map
                      </a>
                    </div>
                  </div>

                  <PropertyMap
                    properties={nearbyList}
                    selectedPropertyId={property.id}
                    mode={showNearbyOnMap ? 'list' : 'single'}
                    onOpenDetails={
                      showNearbyOnMap
                        ? (id) => navigate('property-details', { propertyId: id })
                        : undefined
                    }
                    heightClassName="h-[300px] sm:h-[360px]"
                  />

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#525954]">
                    <span>
                      Area: <strong className="text-[#1C1F1D]">{property.neighborhood || property.city}</strong>
                    </span>
                    <span className="tabular-nums">
                      Coordinates: <strong className="text-[#0E2B20]">{coords.lat.toFixed(4)}° N, {coords.lng.toFixed(4)}° E</strong>
                    </span>
                  </div>
                </div>
              );
            })()}

            {/* Reviews & Ratings */}
            <div className="bg-[#FEFCF8] rounded-2xl border border-[#E6DEC9] p-6 space-y-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-xl font-bold text-[#1C1F1D]">Reviews &amp; Ratings</h2>
                <span className="text-xs font-semibold text-[#525954]">
                  {reviews.length > 0 ? `${avgRating} ★ · ` : ''}
                  {reviews.length} {reviews.length === 1 ? 'review' : 'reviews'}
                </span>
              </div>

              <form onSubmit={handleSubmitReview} className="space-y-3 p-4 rounded-xl border border-[#E6DEC9] bg-[#FBF8F1]">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={reviewName}
                    onChange={(e) => setReviewName(e.target.value)}
                    placeholder="Your name"
                    className="w-full px-3.5 py-2 rounded-xl border border-[#E6DEC9] bg-[#FEFCF8] text-sm focus:border-[#C89B3C] focus:outline-none"
                  />
                  <div className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#E6DEC9] bg-[#FEFCF8]">
                    <span className="text-xs font-semibold text-[#525954] mr-1">Rating:</span>
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setReviewRating(star)}
                        aria-label={`Rate ${star} stars`}
                        className="p-0.5"
                      >
                        <Star
                          className={`w-4 h-4 ${
                            star <= reviewRating
                              ? 'fill-[#C89B3C] text-[#C89B3C]'
                              : 'text-[#C8C2B4]'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>
                <textarea
                  rows={2}
                  required
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder="Share your feedback about this property, location, or visit experience..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E6DEC9] bg-[#FEFCF8] text-sm focus:border-[#C89B3C] focus:outline-none"
                />
                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={submittingReview}
                    className="px-4 py-2 rounded-xl bg-[#0E2B20] text-[#FBF8F1] text-xs font-bold hover:bg-[#143A2C] disabled:opacity-60"
                  >
                    {submittingReview ? 'Submitting...' : 'Post Review'}
                  </button>
                </div>
              </form>

              {reviews.length === 0 ? (
                <p className="text-sm text-[#6B736D]">
                  No reviews yet. Be the first to share your thoughts on this property.
                </p>
              ) : (
                <div className="space-y-3">
                  {reviews.map((rev) => (
                    <div
                      key={rev.id}
                      className="p-4 rounded-xl border border-[#E6DEC9] bg-[#FBF8F1]"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="font-semibold text-sm text-[#1C1F1D]">
                          {rev.reviewerName}
                        </div>
                        <div className="flex items-center gap-0.5">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <Star
                              key={star}
                              className={`w-3.5 h-3.5 ${
                                star <= rev.rating
                                  ? 'fill-[#C89B3C] text-[#C89B3C]'
                                  : 'text-[#C8C2B4]'
                              }`}
                            />
                          ))}
                        </div>
                      </div>
                      <p className="mt-1.5 text-sm text-[#525954]">{rev.comment}</p>
                      <div className="mt-1 text-xs text-[#6B736D]">{rev.createdAt}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right Sidebar: Actions & Seller Info */}
          <aside className="lg:col-span-4 space-y-5">
            <div className="bg-[#FEFCF8] rounded-2xl border border-[#E6DEC9] p-6 space-y-3">
              <h2 className="text-lg font-bold text-[#1C1F1D]">Take the Next Step</h2>
              <button
                type="button"
                onClick={() => navigate('book-visit', { propertyId: property.id })}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#0E2B20] text-[#FBF8F1] text-sm font-bold hover:bg-[#143A2C] transition-colors"
              >
                <Calendar className="w-4 h-4 text-[#DFB75B]" />
                Book a Visit
              </button>
              <button
                type="button"
                onClick={() => {
                  addToCompareQuick(property.id);
                  navigate('compare', { compareA: property.id });
                }}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#DFB75B] text-[#111413] text-sm font-bold hover:bg-[#C89B3C] transition-colors"
              >
                <ArrowLeftRight className="w-4 h-4" />
                Compare Side by Side
              </button>
              <button
                type="button"
                onClick={() => toggleFavorite(property.id)}
                className={`w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl border text-sm font-semibold transition-colors ${
                  isSaved
                    ? 'border-[#C89B3C] bg-[#FAF1D8] text-[#1C1F1D]'
                    : 'border-[#E6DEC9] text-[#2B302D] hover:border-[#0E2B20]'
                }`}
              >
                <Heart className={`w-4 h-4 ${isSaved ? 'fill-current text-[#936E1E]' : ''}`} />
                {isSaved ? 'Saved in Favorites' : 'Save Property'}
              </button>
              <button
                type="button"
                onClick={() => navigate('ai-valuation')}
                className="w-full py-2.5 rounded-xl text-sm font-medium text-[#0E2B20] hover:bg-[#E5EFEA] transition-colors"
              >
                Estimate Market Value
              </button>
            </div>

            {/* Seller / Dealer Card */}
            <div className="bg-[#0E2B20] text-[#FBF8F1] rounded-2xl border border-[#C89B3C]/35 p-6">
              <p className="text-xs font-semibold text-[#DFB75B]">Verified Listing Contact</p>
              <div className="mt-3 flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-[#143A2C] border border-[#DFB75B]/50 flex items-center justify-center font-bold text-[#DFB75B]">
                  {property.sellerName.split(' ').map((s) => s[0]).join('').slice(0, 2)}
                </div>
                <div>
                  <div className="font-bold text-base">{property.sellerName}</div>
                  <div className="text-xs text-[#FBF8F1]/75">{property.sellerRole}</div>
                </div>
              </div>

              <div className="mt-5 space-y-2.5 text-sm text-[#FBF8F1]/85">
                <div className="flex items-center gap-2">
                  <Phone className="w-4 h-4 text-[#DFB75B]" />
                  <span className="tabular-nums">{property.sellerPhone}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Mail className="w-4 h-4 text-[#DFB75B]" />
                  <span>{property.sellerEmail}</span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setMsgOpen(true)}
                className="mt-5 w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#DFB75B] text-[#111413] text-sm font-bold hover:bg-[#C89B3C] transition-colors"
              >
                <MessageSquare className="w-4 h-4" />
                Send Message
              </button>
            </div>
          </aside>
        </div>

        {/* Related Properties */}
        <section className="mt-14 pt-10 border-t border-[#E6DEC9]">
          <h2 className="text-2xl font-bold text-[#1C1F1D] mb-6">Similar Properties</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {related.map((item) => (
              <PropertyCard key={item.id} property={item} />
            ))}
          </div>
        </section>
      </div>

      <Modal
        open={msgOpen}
        onClose={() => setMsgOpen(false)}
        title={`Message ${property.sellerName}`}
        subtitle={property.title}
      >
        <form onSubmit={handleSendInquiry} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              required
              value={inqName}
              onChange={(e) => setInqName(e.target.value)}
              placeholder="Your full name"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E6DEC9] bg-[#FBF8F1] text-sm focus:border-[#C89B3C] focus:outline-none"
            />
            <input
              type="email"
              required
              value={inqEmail}
              onChange={(e) => setInqEmail(e.target.value)}
              placeholder="Your email address"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E6DEC9] bg-[#FBF8F1] text-sm focus:border-[#C89B3C] focus:outline-none"
            />
          </div>
          <input
            type="tel"
            value={inqPhone}
            onChange={(e) => setInqPhone(e.target.value)}
            placeholder="Phone / WhatsApp (optional)"
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#E6DEC9] bg-[#FBF8F1] text-sm focus:border-[#C89B3C] focus:outline-none"
          />
          <textarea
            rows={4}
            required
            value={msgBody}
            onChange={(e) => setMsgBody(e.target.value)}
            placeholder="Hi, I am interested in this property and would like to know more about availability and documents."
            className="w-full px-4 py-3 rounded-xl border border-[#E6DEC9] bg-[#FBF8F1] text-sm focus:border-[#C89B3C] focus:outline-none"
          />
          {inqError && (
            <p className="text-xs font-medium text-[#7A2C1E]">{inqError}</p>
          )}
          <p className="text-[11px] text-[#525954]">
            Sent simultaneously to: {TEAM_EMAILS.join(', ')}
          </p>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <a
              href={buildTeamMailto(`Property Inquiry: ${property.title}`, [
                `Property: ${property.title}`,
                `Name: ${inqName || 'Visitor'}`,
                `Email: ${inqEmail || 'Not provided'}`,
                inqPhone ? `Phone: ${inqPhone}` : '',
                '',
                msgBody,
              ])}
              className="text-xs font-semibold text-[#936E1E] hover:underline"
            >
              Or open in Email App
            </a>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setMsgOpen(false)}
                className="px-4 py-2 rounded-lg border border-[#E6DEC9] text-sm font-medium text-[#525954]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={sendingInq}
                className="px-5 py-2 rounded-lg bg-[#0E2B20] text-[#FBF8F1] text-sm font-semibold hover:bg-[#143A2C] disabled:opacity-60"
              >
                {sendingInq ? 'Sending...' : 'Send Inquiry'}
              </button>
            </div>
          </div>
        </form>
      </Modal>
    </div>
  );
};
