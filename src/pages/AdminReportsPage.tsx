import React, { useMemo } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { Download } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { MONTHLY_ANALYTICS, formatPKR } from '../data/mockData';
import { AdminShell } from './AdminShell';

const PIE_COLORS = ['#0E2B20', '#C89B3C', '#24634B', '#936E1E', '#525954', '#DFB75B'];

export const AdminReportsPage: React.FC = () => {
  const { properties, users, bookings, showToast } = useApp();

  const byType = useMemo(() => {
    const map: Record<string, number> = {};
    properties.forEach((p) => {
      map[p.type] = (map[p.type] ?? 0) + 1;
    });
    return Object.entries(map).map(([name, value]) => ({ name, value }));
  }, [properties]);

  const byCity = useMemo(() => {
    const map: Record<string, { sale: number; rent: number }> = {};
    properties.forEach((p) => {
      if (!map[p.city]) map[p.city] = { sale: 0, rent: 0 };
      map[p.city][p.purpose] += 1;
    });
    return Object.entries(map).map(([city, counts]) => ({ city, ...counts }));
  }, [properties]);

  const exportCsv = () => {
    const headers = ['ID', 'Title', 'Location', 'Type', 'Purpose', 'Price (PKR)', 'Area(sqft)', 'Status'];
    const rows = properties.map((p) => [
      p.id,
      `"${p.title.replace(/"/g, '""')}"`,
      p.city,
      p.type,
      p.purpose,
      p.price,
      p.coveredAreaSqft,
      p.listingStatus,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'smart-estate-ai-report.csv';
    a.click();
    URL.revokeObjectURL(url);
    showToast('Property analytics exported as CSV.', 'success');
  };

  return (
    <AdminShell
      active="admin-reports"
      title="Reports & Analytics"
      subtitle="Visual performance overview of listings, inquiries, property types, cities, and booking activity."
      actions={
        <button
          type="button"
          onClick={exportCsv}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#0E2B20] text-[#FBF8F1] text-xs font-bold hover:bg-[#143A2C]"
        >
          <Download className="w-4 h-4 text-[#DFB75B]" />
          Export CSV Report
        </button>
      }
    >
      {/* Top Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Portfolio Value', value: formatPKR(properties.filter((p) => p.purpose === 'sale').reduce((s, p) => s + p.price, 0)) },
          { label: 'Avg Monthly Rent', value: formatPKR(Math.round(properties.filter((p) => p.purpose === 'rent').reduce((s, p) => s + p.price, 0) / Math.max(1, properties.filter((p) => p.purpose === 'rent').length))) },
          { label: 'Registered Users', value: `${users.length}` },
          { label: 'Conversion Bookings', value: `${bookings.length}` },
        ].map((item) => (
          <div key={item.label} className="bg-[#FEFCF8] rounded-2xl border border-[#E6DEC9] p-5">
            <div className="text-xs text-[#525954]">{item.label}</div>
            <div className="text-2xl font-bold text-[#0E2B20] tabular-nums mt-1">{item.value}</div>
          </div>
        ))}
      </div>

      {/* Revenue & Growth AreaChart */}
      <div className="bg-[#FEFCF8] rounded-2xl border border-[#E6DEC9] p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-bold text-lg text-[#1C1F1D]">Platform Revenue &amp; Inquiry Volume</h2>
          <span className="text-xs text-[#525954]">Sample Phase 1 trend</span>
        </div>
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={MONTHLY_ANALYTICS}>
              <defs>
                <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#0E2B20" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#0E2B20" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#E6DEC9" />
              <XAxis dataKey="month" stroke="#525954" fontSize={12} />
              <YAxis stroke="#525954" fontSize={12} tickFormatter={(v: number) => `${(v / 100_000).toFixed(0)}L`} />
              <Tooltip formatter={(val) => [formatPKR(Number(val ?? 0)), 'Est. Volume']} />
              <Area type="monotone" dataKey="revenue" stroke="#0E2B20" strokeWidth={2.5} fill="url(#revGrad)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* City Breakdown + Property Types */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-7 bg-[#FEFCF8] rounded-2xl border border-[#E6DEC9] p-6">
          <h2 className="font-bold text-lg text-[#1C1F1D] mb-4">Sale vs Rental Inventory by City</h2>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={byCity}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E6DEC9" />
                <XAxis dataKey="city" stroke="#525954" fontSize={12} />
                <YAxis stroke="#525954" fontSize={12} allowDecimals={false} />
                <Tooltip />
                <Legend />
                <Bar dataKey="sale" name="For Sale" fill="#0E2B20" radius={[6, 6, 0, 0]} />
                <Bar dataKey="rent" name="For Rent" fill="#C89B3C" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="xl:col-span-5 bg-[#FEFCF8] rounded-2xl border border-[#E6DEC9] p-6">
          <h2 className="font-bold text-lg text-[#1C1F1D] mb-4">Listings by Property Type</h2>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={byType} dataKey="value" nameKey="name" innerRadius={52} outerRadius={90} paddingAngle={3}>
                  {byType.map((_, idx) => (
                    <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </AdminShell>
  );
};
