import React, { useMemo, useState } from 'react';
import { Plus, Search, Trash2, ShieldAlert, CheckCircle2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { UserAccount, UserRole } from '../types';
import { AdminShell } from './AdminShell';
import { Modal } from '../components/Modal';

export const AdminUsersPage: React.FC = () => {
  const { users, addUserAdmin, updateUserAdmin, deleteUserAdmin, showToast } = useApp();
  const [query, setQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<'All' | UserRole>('All');
  const [modalOpen, setModalOpen] = useState(false);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('+92 300 0000000');
  const [city, setCity] = useState('Naushera, Soon Valley');
  const [role, setRole] = useState<UserRole>('Buyer');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return users
      .filter((u) => roleFilter === 'All' || u.role === roleFilter)
      .filter(
        (u) =>
          !q ||
          u.name.toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q) ||
          u.city.toLowerCase().includes(q)
      );
  }, [users, query, roleFilter]);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) {
      showToast('Name and email are required.', 'error');
      return;
    }
    addUserAdmin({
      name: name.trim(),
      email: email.trim(),
      phone: phone.trim(),
      city: city.trim() || 'Naushera, Soon Valley',
      role,
      status: 'Active',
      bio: `Added by Admin as ${role}.`,
    });
    setName('');
    setEmail('');
    setModalOpen(false);
  };

  const toggleStatus = (u: UserAccount) => {
    updateUserAdmin(u.id, { status: u.status === 'Active' ? 'Suspended' : 'Active' });
  };

  return (
    <AdminShell
      active="admin-users"
      title="User Management"
      subtitle="Manage Buyer, Seller, Tenant, Property Dealer, and Admin accounts and access statuses."
      actions={
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#0E2B20] text-[#FBF8F1] text-xs font-bold hover:bg-[#143A2C]"
        >
          <Plus className="w-4 h-4 text-[#DFB75B]" />
          Add User
        </button>
      }
    >
      <div className="bg-[#FEFCF8] rounded-2xl border border-[#E6DEC9] p-4 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <label className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[#6B736D] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name, email, or city..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#E6DEC9] bg-[#FBF8F1] text-sm"
          />
        </label>
        <div className="flex gap-1.5 overflow-x-auto">
          {(['All', 'Buyer', 'Seller', 'Tenant', 'Property Dealer', 'Admin'] as const).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRoleFilter(r)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 ${
                roleFilter === r
                  ? 'bg-[#0E2B20] text-[#FBF8F1]'
                  : 'bg-[#FBF8F1] border border-[#E6DEC9] text-[#525954]'
              }`}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-[#FEFCF8] rounded-2xl border border-[#E6DEC9] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-[#F4EFE3] text-xs text-[#525954]">
              <tr className="text-left">
                <th className="py-3 px-4 font-semibold">User</th>
                <th className="py-3 px-4 font-semibold">Role</th>
                <th className="py-3 px-4 font-semibold">City</th>
                <th className="py-3 px-4 font-semibold">Joined</th>
                <th className="py-3 px-4 font-semibold">Status</th>
                <th className="py-3 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6DEC9]">
              {filtered.map((u) => (
                <tr key={u.id} className="hover:bg-[#FBF8F1]">
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-3 min-w-[200px]">
                      <div className="w-9 h-9 rounded-full bg-[#0E2B20] text-[#DFB75B] text-xs font-bold flex items-center justify-center shrink-0">
                        {u.avatarInitials}
                      </div>
                      <div className="min-w-0">
                        <div className="font-bold text-[#1C1F1D] truncate">{u.name}</div>
                        <div className="text-xs text-[#6B736D] truncate">{u.email}</div>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap">
                    <select
                      value={u.role}
                      onChange={(e) => updateUserAdmin(u.id, { role: e.target.value as UserRole })}
                      aria-label={`Change role for ${u.name}`}
                      className="px-2.5 py-1 rounded-lg border border-[#E6DEC9] bg-[#FBF8F1] text-xs font-semibold"
                    >
                      {(['Buyer', 'Seller', 'Tenant', 'Property Dealer', 'Admin'] as UserRole[]).map((r) => (
                        <option key={r} value={r}>{r}</option>
                      ))}
                    </select>
                  </td>
                  <td className="py-3 px-4 text-[#525954] whitespace-nowrap">{u.city}</td>
                  <td className="py-3 px-4 text-[#525954] tabular-nums whitespace-nowrap">{u.joinedDate}</td>
                  <td className="py-3 px-4 whitespace-nowrap">
                    <span
                      className={`text-xs font-bold ${
                        u.status === 'Active'
                          ? 'text-[#0E2B20]'
                          : u.status === 'Suspended'
                            ? 'text-red-700'
                            : 'text-[#936E1E]'
                      }`}
                    >
                      {u.status}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => toggleStatus(u)}
                        title={u.status === 'Active' ? 'Suspend account' : 'Activate account'}
                        className="p-1.5 rounded-lg border border-[#E6DEC9] text-[#2B302D] hover:bg-[#F4EFE3]"
                      >
                        {u.status === 'Active' ? (
                          <ShieldAlert className="w-3.5 h-3.5 text-[#936E1E]" />
                        ) : (
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#0E2B20]" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteUserAdmin(u.id)}
                        title="Delete user"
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

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Add Platform User">
        <form onSubmit={handleAdd} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#525954] mb-1">Full Name</label>
              <input value={name} onChange={(e) => setName(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-[#E6DEC9] bg-[#FBF8F1] text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#525954] mb-1">Email</label>
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-[#E6DEC9] bg-[#FBF8F1] text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#525954] mb-1">Phone</label>
              <input value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-[#E6DEC9] bg-[#FBF8F1] text-sm" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#525954] mb-1">Role</label>
              <select value={role} onChange={(e) => setRole(e.target.value as UserRole)} className="w-full px-3 py-2 rounded-xl border border-[#E6DEC9] bg-[#FBF8F1] text-sm">
                <option value="Buyer">Buyer</option>
                <option value="Seller">Seller</option>
                <option value="Tenant">Tenant</option>
                <option value="Property Dealer">Property Dealer</option>
                <option value="Admin">Admin</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#525954] mb-1">City</label>
            <input value={city} onChange={(e) => setCity(e.target.value)} className="w-full px-3 py-2 rounded-xl border border-[#E6DEC9] bg-[#FBF8F1] text-sm" />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-xl border border-[#E6DEC9] text-sm">Cancel</button>
            <button type="submit" className="px-5 py-2 rounded-xl bg-[#0E2B20] text-[#FBF8F1] text-sm font-semibold">Add User</button>
          </div>
        </form>
      </Modal>
    </AdminShell>
  );
};
