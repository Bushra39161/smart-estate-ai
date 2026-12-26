export type PageId =
  | 'home'
  | 'buy'
  | 'rent'
  | 'sell'
  | 'property-details'
  | 'ai-finder'
  | 'compare'
  | 'book-visit'
  | 'about'
  | 'contact'
  | 'ai-assistant'
  | 'ai-renovation'
  | 'ai-valuation'
  | 'login'
  | 'signup'
  | 'dashboard'
  | 'favorites'
  | 'notifications'
  | 'admin'
  | 'admin-properties'
  | 'admin-users'
  | 'admin-bookings'
  | 'admin-reports';

export type UserRole = 'Buyer' | 'Seller' | 'Tenant' | 'Property Dealer' | 'Admin';

export type PropertyPurpose = 'sale' | 'rent';

export type PropertyType = 'House' | 'Villa' | 'Apartment' | 'Penthouse' | 'Bungalow' | 'Cottage';

export type ListingStatus = 'Active' | 'Pending' | 'Sold' | 'Rented' | 'Rejected';

export type AvailabilityStatus = 'Available' | 'Under Offer' | 'Coming Soon' | 'Occupied';

export interface Property {
  id: string;
  title: string;
  purpose: PropertyPurpose;
  price: number; // total price for sale, monthly rent for rent
  currency: string;
  location: string;
  city: string;
  neighborhood: string;
  latitude?: number;
  longitude?: number;
  type: PropertyType;
  bedrooms: number;
  bathrooms: number;
  coveredAreaSqft: number;
  plotSizeLabel: string;
  plotSizeSqft: number;
  yearBuilt: number;
  parkingSpaces: number;
  furnished: 'Furnished' | 'Semi-Furnished' | 'Unfurnished';
  facilities: string[];
  description: string;
  images: string[];
  availability: AvailabilityStatus;
  listingStatus: ListingStatus;
  featured: boolean;
  sellerId: string;
  sellerName: string;
  sellerRole: string;
  sellerPhone: string;
  sellerEmail: string;
  createdAt: string;
}

export interface UserAccount {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  status: 'Active' | 'Suspended' | 'Pending Verification';
  joinedDate: string;
  city: string;
  bio: string;
  avatarInitials: string;
}

export type BookingStatus = 'Pending' | 'Approved' | 'Confirmed' | 'Rejected' | 'Cancelled' | 'Completed';

export interface Booking {
  id: string;
  propertyId: string;
  propertyTitle: string;
  propertyImage: string;
  userId: string;
  visitorName: string;
  visitorEmail: string;
  visitorPhone: string;
  date: string;
  timeSlot: string;
  visitType: 'In-Person' | 'Video Tour';
  notes: string;
  status: BookingStatus;
  createdAt: string;
}

export type NotificationCategory = 'Bookings' | 'Price Alerts' | 'Messages' | 'Approvals' | 'System';

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  category: NotificationCategory;
  time: string;
  read: boolean;
  targetPage?: PageId;
}

export interface DirectMessage {
  id: string;
  senderName: string;
  senderRole: string;
  propertyTitle: string;
  preview: string;
  body: string;
  time: string;
  unread: boolean;
}

export interface Testimonial {
  id: string;
  name: string;
  role: string;
  city: string;
  quote: string;
  rating: number;
  initials: string;
}

export interface FilterPreset {
  search?: string;
  city?: string;
  type?: string;
  priceRange?: string;
}

export interface ContactInquiry {
  id: string;
  name: string;
  email: string;
  phone?: string;
  topic: string;
  message: string;
  deliveryStatus: 'Emailed' | 'Saved Locally';
  createdAt: string;
}

