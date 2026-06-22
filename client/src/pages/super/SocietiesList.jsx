import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import PageHeader from '../../components/common/PageHeader';
import { Badge, Spinner } from '../../components/common/UIComponents';
import { Building2, Plus, Search, Eye, ToggleLeft } from 'lucide-react';
import toast from 'react-hot-toast';

export default function SocietiesList() {
  const [data, setData] = useState({ data: [], pagination: {} });
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const navigate = useNavigate();

  const fetchSocieties = async () => {
    setLoading(true);
    try {
      const r = await api.get('/super/societies', { params: { search, limit: 20 } });
      setData(r.data);
    } finally { setLoading(false); }
  };

  useEffect(() => { fetchSocieties(); }, [search]);

  const toggleStatus = async (id) => {
    try {
      const r = await api.patch(`/super/societies/${id}/toggle-status`);
      toast.success(r.data.message);
      fetchSocieties();
    } catch { toast.error('Failed to update status'); }
  };

  return (
    <div className="max-w-[1400px] mx-auto">
      <PageHeader
        title="Societies"
        subtitle={`${data?.pagination?.total || 0} societies onboarded`}
        actions={
          <button onClick={() => navigate('/super/societies/add')}
            className="flex items-center gap-2 px-4 py-2.5 bg-blue-600/90 hover:bg-blue-700 text-white rounded-lg text-sm font-semibold transition-all shadow-sm">
            <Plus size={18} /> New Society
          </button>
        }
      />

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
        {/* Toolbar */}
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-white text-sm">
          <div className="relative w-full max-w-sm">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input value={search} onChange={(e) => setSearch(e.target.value)}
              className="pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg w-full focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-colors"
              placeholder="Search societies..." />
          </div>
        </div>

        {/* Table */}
        {loading ? <Spinner /> : (
          <div className="overflow-x-auto custom-scrollbar">
            <table className="w-full text-left border-collapse whitespace-nowrap text-sm">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className="px-5 py-3 font-semibold text-slate-500 text-xs tracking-wider uppercase">Society</th>
                  <th className="px-5 py-3 font-semibold text-slate-500 text-xs tracking-wider uppercase">Location</th>
                  <th className="px-5 py-3 font-semibold text-slate-500 text-xs tracking-wider uppercase">Contact</th>
                  <th className="px-5 py-3 font-semibold text-slate-500 text-xs tracking-wider uppercase text-center">Flats</th>
                  <th className="px-5 py-3 font-semibold text-slate-500 text-xs tracking-wider uppercase text-center">Members</th>
                  <th className="px-5 py-3 font-semibold text-slate-500 text-xs tracking-wider uppercase">Status</th>
                  <th className="px-5 py-3 font-semibold text-slate-500 text-xs tracking-wider uppercase text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data?.data?.length === 0 ? (
                  <tr><td colSpan={7} className="py-12 text-center text-slate-500 font-medium bg-slate-50/50">No societies found</td></tr>
                ) : data?.data?.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-slate-800">{s.name}</p>
                      <p className="text-[13px] text-slate-500 mt-0.5">{s.registration_number}</p>
                    </td>
                    <td className="px-5 py-3.5 text-slate-600">{s.city}, {s.state}</td>
                    <td className="px-5 py-3.5 text-slate-600">{s.contact_mobile}</td>
                    <td className="px-5 py-3.5 text-center font-medium text-slate-700">{s.flat_count || 0}</td>
                    <td className="px-5 py-3.5 text-center font-medium text-slate-700">{s.member_count || 0}</td>
                    <td className="px-5 py-3.5"><Badge status={s.status} /></td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center justify-end gap-2">
                        <button onClick={() => navigate(`/super/societies/${s.id}`)}
                          className="p-1.5 rounded-md hover:bg-slate-100 text-slate-400 hover:text-blue-600 transition-colors" title="View Details">
                          <Eye size={16} />
                        </button>
                        <button onClick={() => toggleStatus(s.id)}
                          className="p-1.5 rounded-md hover:bg-slate-100 text-slate-400 hover:text-orange-600 transition-colors" title="Toggle Status">
                          <ToggleLeft size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
