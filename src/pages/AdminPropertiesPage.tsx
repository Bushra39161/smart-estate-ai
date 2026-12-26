import React, { useMemo, useState } from 'react';
import { Plus, Search, Check, X, Trash2, Edit3 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CITIES, LIVING_IMG, formatPrice } from '../data/mockData';
import { ListingStatus, Property, PropertyPurpose, PropertyType } from '../types';
import { AdminShell } from './AdminShell';
import { Modal } from '../components/Modal';
import { SafeImage } from '../components/SafeImage';

export const AdminPropertiesPage: React.FC = () => {
  const { properties, addProperty, updateProperty, updatePropertyStatus, deleteProperty, showToast } =
    useApp();

  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | ListingStatus>('All');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Property | null>(null);

  // Modal Form state
  const [title, setTitle] = useState('');
  const [city, setCity] = useState('Mohalla Qazian Wala');
  const [neighborhood, setNeighborhood] = useState('');
  const [purpose, setPurpose] = useState<PropertyPurpose>('sale');
  const [type, setType] = useState<PropertyType>('House');
  const [price, setPrice] = useState('18500000');
  const [bedrooms, setBedrooms] = useState('4');
  const [bathrooms, setBathrooms] = useState('4');
  const [area, setArea] = useState('2800');
  const [listingStatus, setListingStatus] = useState<ListingStatus>('Active');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return properties
      .filter((p) => statusFilter === 'All' || p.listingStatus === statusFilter)
      .filter(
        (p) =>
          !q ||
          p.title.toLowerCase().includes(q) ||
          p.location.toLowerCase().includes(q) ||
          p.sellerName.toLowerCase().includes(q)
      );
  }, [properties, query, statusFilter]);

  const openAdd = () => {
    setEditing(null);
    setTitle('');
    setCity('Mohalla Qazian Wala');
    setNeighborhood('Mohalla Qazian Wala');
    setPurpose('sale');
    setType('House');
    setPrice('18500000');
    setBedrooms('4');
    setBathrooms('4');
    setArea('2800');
    setListingStatus('Active');
    setModalOpen(true);
  };

  const openEdit = (p: Property) => {
    setEditing(p);
    setTitle(p.title);
    setCity(p.city);
    setNeighborhood(p.neighborhood);
    setPurpose(p.purpose);
    setType(p.type);
    setPrice(String(p.price));
    setBedrooms(String(p.bedrooms));
    setBathrooms(String(p.bathrooms));
    setArea(String(p.coveredAreaSqft));
    setListingStatus(p.listingStatus);
    setModalOpen(true);
  };

  const saveForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !price) {
      showToast('Enter title and price.', 'error');
      return;
    }
    if (editing) {
      updateProperty(editing.id, {
        title: title.trim(),
        city,
        neighborhood: neighborhood.trim() || city,
        location: `${neighborhood.trim() || city}, ${city}`,
        purpose,
        type,
        price: Number(price),
        bedrooms: Number(bedrooms) || 3,
        bathrooms: Number(bathrooms) || 3,
        coveredAreaSqft: Number(area) || 2200,
        listingStatus,
      });
    } else {
      addProperty({
        title: title.trim(),
        city,
        neighborhood: neighborhood.trim() || city,
        location: `${neighborhood.trim() || city}, ${city}`,
        purpose,
        type,
        price: Number(price),
        currency: 'Rs.',
        bedrooms: Number(bedrooms) || 3,
        bathrooms: Number(bathrooms) || 3,
        coveredAreaSqft: Number(area) || 2200,
        plotSizeLabel: `${Number(area) || 2200} sq ft`,
        plotSizeSqft: Number(area) || 2200,
        yearBuilt: 2025,
        parkingSpaces: 2,
        furnished: 'Semi-Furnished',
        facilities: ['Car Parking', 'CCTV Security', 'Balcony', 'Modular Kitchen'],
        description: 'Verified listing created via Smart Estate AI Admin Property Management.',
        images: ['/assets/aistudio/House13_408f2aaa.jpeg', LIVING_IMG],
        availability: 'Available',
        listingStatus,
        featured: false,
        sellerId: 'user-admin-1',
        sellerName: 'Smart Estate Admin',
        sellerRole: 'Admin',
        sellerPhone: '+92 51 840 2290',
        sellerEmail: 'admin@smartestate.ai',
      });
      showToast('New property added to catalog.', 'success');
    }
    setModalOpen(false);
  };

  return (
    <AdminShell
      active="admin-properties"
      title="Property Management"
      subtitle="View, add, edit, approve, reject, or remove property listings across the entire platform."
      actions={
        <button
          type="button"
          onClick={openAdd}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#0E2B20] text-[#FBF8F1] text-xs font-bold hover:bg-[#143A2C]"
        >
          <Plus className="w-4 h-4 text-[#DFB75B]" />
          Add Property
        </button>
      }
    >
      {/* Filters */}
      <div className="bg-[#FEFCF8] rounded-2xl border border-[#E6DEC9] p-4 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <label className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[#6B736D] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search property, city, or seller..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#E6DEC9] bg-[#FBF8F1] text-sm"
          />
        </label>
        <div className="flex gap-1.5 overflow-x-auto">
          {(['All', 'Active', 'Pending', 'Sold', 'Rejected'] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 ${
                statusFilter === st
                  ? 'bg-[#0E2B20] text-[#FBF8F1]'
                  : 'bg-[#FBF8F1] border border-[#E6DEC9] text-[#525954]'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Data Table */}
      <div className="bg-[#FEFCF8] rounded-2xl border border-[#E6DEC9] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-[#F4EFE3] text-xs text-[#525954]">
              <tr className="text-left">
                <th className="py-3 px-4 font-semibold">Property</th>
                <th className="py-3 px-4 font-semibold">Type</th>
                <th className="py-3 px-4 font-semibold">City</th>
                <th className="py-3 px-4 font-semibold text-right">Price</th>
                <th className="py-3 px-4 font-semibold">Status</th>
                <th className="py-3 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6DEC9]">
              {filtered.map((p) => (
                <tr key={p.id} className="hover:bg-[#FBF8F1]">
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-3 min-w-[220px]">
                      <div className="w-12 h-9 rounded-lg overflow-hidden shrink-0">
                        <SafeImage src={p.images[0]} alt={p.title} className="w-full h-full object-cover" />
                      </div>
                      <div className="min-w-0">
                        <div className="font-bold text-[#1C1F1D] truncate">{p.title}</div>
                        <div className="text-xs text-[#6B736D] truncate">{p.sellerName}</div>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-4 text-[#525954] whitespace-nowrap">
                    {p.type} · {p.purpose === 'sale' ? 'Sale' : 'Rent'}
                  </td>
                  <td className="py-3 px-4 text-[#525954] whitespace-nowrap">{p.city}</td>
                  <td className="py-3 px-4 text-right font-bold text-[#0E2B20] tabular-nums whitespace-nowrap">
                    {formatPrice(p.price, p.purpose, p.currency)}
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap">
                    <span
                      className={`text-xs font-bold ${
                        p.listingStatus === 'Active'
                          ? 'text-[#0E2B20]'
                          : p.listingStatus === 'Pending'
                            ? 'text-[#936E1E]'
                            : p.listingStatus === 'Rejected'
                              ? 'text-red-700'
                              : 'text-[#525954]'
                      }`}
                    >
                      {p.listingStatus}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center justify-end gap-1.5">
                      {p.listingStatus !== 'Active' && (
                        <button
                          type="button"
                          onClick={() => updatePropertyStatus(p.id, 'Active')}
                          title="Approve listing"
                          className="p-1.5 rounded-lg bg-[#E5EFEA] text-[#0E2B20] hover:bg-[#0E2B20] hover:text-white"
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                      )}
                      {p.listingStatus === 'Pending' && (
                        <button
                          type="button"
                          onClick={() => updatePropertyStatus(p.id, 'Rejected')}
                          title="Reject listing"
                          className="p-1.5 rounded-lg bg-red-50 text-red-700 hover:bg-red-700 hover:text-white"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => openEdit(p)}
                        title="Edit property"
                        className="p-1.5 rounded-lg border border-[#E6DEC9] text-[#2B302D] hover:bg-[#F4EFE3]"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteProperty(p.id)}
                        title="Delete property"
                        className="p-1.5 rounded-lg border border-[#E6DEC9] text-red-700 hover:bg-red-50"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Property Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Property Listing' : 'Add New Property'}
      >
        <form onSubmit={saveForm} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-[#1C1F1D] mb-1">Property Title</label>
            <input value={title} onChange={(e) => setTitle(e.target.value)} className="w-full px-3.5 py-2.5 rounded-xl border border-[#E6DEC9] bg-[#FBF8F1] text-sm" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#525954] mb-1">City</label>
              <select value={city} onChange={(e) => setCity(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-[#E6DEC9] bg-[#FBF8F1] text-sm">
                {CITIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#525954] mb-1">Neighborhood</label>
              <input value={neighborhood} onChange={(e) => setNeighborhood(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-[#E6DEC9] bg-[#FBF8F1] text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#525954] mb-1">Purpose</label>
              <select value={purpose} onChange={(e) => setPurpose(e.target.value as PropertyPurpose)} className="w-full px-3 py-2 rounded-xl border border-[#E6DEC9] bg-[#FBF8F1] text-sm">
                <option value="sale">For Sale</option>
                <option value="rent">For Rent</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#525954] mb-1">Property Type</label>
              <select value={type} onChange={(e) => setType(e.target.value as PropertyType)} className="w-full px-3 py-2 rounded-xl border border-[#E6DEC9] bg-[#FBF8F1] text-sm">
                <option value="House">House</option>
                <option value="Villa">Villa</option>
                <option value="Apartment">Apartment</option>
                <option value="Penthouse">Penthouse</option>
                <option value="Bungalow">Bungalow</option>
                <option value="Cottage">Cottage</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#525954] mb-1">Price (PKR / Rs.)</label>
              <input type="number" value={price} onChange={(e) => setPrice(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-[#E6DEC9] bg-[#FBF8F1] text-sm tabular-nums" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#525954] mb-1">Listing Status</label>
              <select value={listingStatus} onChange={(e) => setListingStatus(e.target.value as ListingStatus)} className="w-full px-3 py-2 rounded-xl border border-[#E6DEC9] bg-[#FBF8F1] text-sm">
                <option value="Active">Active</option>
                <option value="Pending">Pending</option>
                <option value="Sold">Sold</option>
                <option value="Rented">Rented</option>
                <option value="Rejected">Rejected</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#525954] mb-1">Bedrooms</label>
              <input type="number" value={bedrooms} onChange={(e) => setBedrooms(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-[#E6DEC9] bg-[#FBF8F1] text-sm tabular-nums" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#525954] mb-1">Covered Area (sqft)</label>
              <input type="number" value={area} onChange={(e) => setArea(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-[#E6DEC9] bg-[#FBF8F1] text-sm tabular-nums" />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-xl border border-[#E6DEC9] text-sm font-medium">Cancel</button>
            <button type="submit" className="px-5 py-2 rounded-xl bg-[#0E2B20] text-[#FBF8F1] text-sm font-semibold">
              {editing ? 'Save Changes' : 'Create Listing'}
            </button>
          </div>
        </form>
      </Modal>
    </AdminShell>
  );
};
