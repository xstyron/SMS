import { useEffect, useState } from 'react';
import api from '../../services/api';
import PageHeader from '../../components/common/PageHeader';
import { Spinner } from '../../components/common/UIComponents';
import { BarChart3, FileText, AlertCircle, Clock } from 'lucide-react';

const MONTHS = ['', 'January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const formatINR = (amt) => `₹${(parseFloat(amt) || 0).toLocaleString('en-IN')}`;

export default function ReportsPage() {
  const [activeTab, setActiveTab] = useState('collection');
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState(null);
  const now = new Date();
  const [filters, setFilters] = useState({ billing_month: now.getMonth() + 1, billing_year: now.getFullYear() });

  const fetchReport = async (type) => {
    setLoading(true);
    setData(null);
    try {
      const endpoints = {
        collection: '/society/reports/collection',
        outstanding: '/society/reports/outstanding',
        aging: '/society/reports/aging',
      };
      const r = await api.get(endpoints[type], { params: filters });
      setData(r.data.data);
    } finally { setLoading(false); }
  };

  useEffect(() => { fetchReport(activeTab); }, [activeTab, filters]);

  const tabs = [
    { id: 'collection', label: 'Collection Report', icon: BarChart3 },
    { id: 'outstanding', label: 'Outstanding Report', icon: FileText },
    { id: 'aging', label: 'Aging Report', icon: Clock },
  ];

  return (
    <div>
      <PageHeader title="Reports" subtitle="Society billing and collection analytics" />

      {/* Tabs */}
      <div className="flex gap-1 bg-slate-100 rounded-xl p-1 mb-6 flex-wrap">
        {tabs.map(({ id, label, icon: Icon }) => (
          <button key={id} onClick={() => { setActiveTab(id); }}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors flex-1 justify-center ${activeTab === id ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-600 hover:bg-white/60'}`}>
            <Icon size={15} /> {label}
          </button>
        ))}
      </div>

      {/* Filters */}
      {activeTab === 'collection' && (
        <div className="bg-white rounded-xl border border-slate-200 p-4 mb-4 flex gap-3 flex-wrap">
          <select value={filters.billing_month} onChange={(e) => setFilters({ ...filters, billing_month: e.target.value })}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
            {MONTHS.map((m, i) => i > 0 && <option key={i} value={i}>{m}</option>)}
          </select>
          <input type="number" value={filters.billing_year} onChange={(e) => setFilters({ ...filters, billing_year: e.target.value })}
            className="w-24 px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" placeholder="Year" />
        </div>
      )}

      {loading ? <Spinner /> : (
        <>
          {/* Collection Report */}
          {activeTab === 'collection' && data && (
            <div>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
                {[
                  ['Total Bills', data.summary?.total_bills, 'blue'],
                  ['Total Amount', formatINR(data.summary?.total_amount), 'purple'],
                  ['Collected', formatINR(data.summary?.total_collected), 'green'],
                  ['Outstanding', formatINR(data.summary?.total_outstanding), 'red'],
                ].map(([label, value, color]) => (
                  <div key={label} className={`bg-${color}-50 border border-${color}-100 rounded-xl p-4 text-center`}>
                    <p className="text-xs text-slate-500">{label}</p>
                    <p className={`text-xl font-bold text-${color}-600 mt-1`}>{value}</p>
                  </div>
                ))}
              </div>
              <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500 uppercase">
                      {['Bill #', 'Flat', 'Member', 'Total', 'Paid', 'Outstanding', 'Status'].map(h => <th key={h} className="text-left px-4 py-3 font-medium">{h}</th>)}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.bills?.map(b => (
                      <tr key={b.id} className="hover:bg-slate-50">
                        <td className="px-4 py-2.5 font-mono text-xs">{b.bill_number}</td>
                        <td className="px-4 py-2.5">{b.flat?.flat_number}</td>
                        <td className="px-4 py-2.5">{b.member?.name || '—'}</td>
                        <td className="px-4 py-2.5 font-medium">{formatINR(b.total_amount)}</td>
                        <td className="px-4 py-2.5 text-green-600">{formatINR(b.amount_paid)}</td>
                        <td className="px-4 py-2.5 text-red-500">{formatINR(b.outstanding_amount)}</td>
                        <td className="px-4 py-2.5 text-xs capitalize">{b.status}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Outstanding Report */}
          {activeTab === 'outstanding' && data && (
            <div>
              <div className="bg-red-50 border border-red-200 rounded-xl p-4 mb-4">
                <p className="text-sm text-red-600 font-medium">Total Outstanding: <span className="text-xl font-bold">{formatINR(data.total_outstanding)}</span></p>
              </div>
              <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500 uppercase">
                      {['Flat', 'Wing', 'Member', 'Mobile', 'Bill #', 'Period', 'Outstanding', 'Due Date'].map(h => <th key={h} className="text-left px-4 py-3 font-medium">{h}</th>)}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.bills?.map(b => (
                      <tr key={b.id} className="hover:bg-slate-50">
                        <td className="px-4 py-2.5 font-medium">{b.flat?.flat_number}</td>
                        <td className="px-4 py-2.5 text-slate-500">{b.flat?.wing?.name || '—'}</td>
                        <td className="px-4 py-2.5">{b.member?.name || '—'}</td>
                        <td className="px-4 py-2.5 text-slate-500">{b.member?.mobile || '—'}</td>
                        <td className="px-4 py-2.5 font-mono text-xs">{b.bill_number}</td>
                        <td className="px-4 py-2.5">{MONTHS[b.billing_month]} {b.billing_year}</td>
                        <td className="px-4 py-2.5 font-bold text-red-600">{formatINR(b.outstanding_amount)}</td>
                        <td className="px-4 py-2.5 text-slate-500">{b.due_date ? new Date(b.due_date).toLocaleDateString('en-IN') : '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Aging Report */}
          {activeTab === 'aging' && data && (
            <div className="space-y-4">
              {[
                { key: '0_30', label: '0 – 30 Days Overdue', color: 'yellow' },
                { key: '31_60', label: '31 – 60 Days Overdue', color: 'orange' },
                { key: '61_90', label: '61 – 90 Days Overdue', color: 'red' },
                { key: '90_plus', label: '90+ Days Overdue', color: 'red' },
              ].map(({ key, label, color }) => (
                <div key={key} className="bg-white rounded-xl border border-slate-200 shadow-sm">
                  <div className={`flex items-center justify-between px-5 py-3 border-b border-slate-100 bg-${color}-50`}>
                    <h3 className="font-semibold text-slate-700">{label}</h3>
                    <div className="text-sm font-bold text-slate-800">{data.summary?.[key]?.count} bills · {formatINR(data.summary?.[key]?.amount)}</div>
                  </div>
                  {data.aging?.[key]?.length > 0 && (
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <tbody className="divide-y divide-slate-100">
                          {data.aging[key].map(b => (
                            <tr key={b.id} className="hover:bg-slate-50 px-4 py-2">
                              <td className="px-4 py-2.5 font-medium">{b.flat?.flat_number}</td>
                              <td className="px-4 py-2.5 text-slate-500">{b.member?.name || '—'}</td>
                              <td className="px-4 py-2.5 font-bold text-red-600">{formatINR(b.outstanding_amount)}</td>
                              <td className="px-4 py-2.5 text-slate-500">{b.days_overdue} days overdue</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
