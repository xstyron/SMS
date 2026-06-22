import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import StatCard from '../../components/common/StatCard';
import PageHeader from '../../components/common/PageHeader';
import { Spinner } from '../../components/common/UIComponents';
import { Building2, Users, Home, IndianRupee, Plus, Eye } from 'lucide-react';
import { Badge } from '../../components/common/UIComponents';

export default function SuperDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    api.get('/super/societies/dashboard').then(r => setData(r.data.data)).finally(() => setLoading(false));
  }, []);

  if (loading) return <Spinner />;

  return (
    <div>
      <PageHeader
        title="Super Admin Dashboard"
        subtitle="Platform overview across all societies"
        actions={
          <button onClick={() => navigate('/super/societies/add')}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors">
            <Plus size={16} /> Add Society
          </button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard icon={Building2} label="Total Societies" value={data?.totalSocieties || 0} color="blue" />
        <StatCard icon={Building2} label="Active Societies" value={data?.activeSocieties || 0} color="green" />
        <StatCard icon={Home} label="Total Flats" value={data?.totalFlats || 0} color="purple" />
        <StatCard icon={Users} label="Total Members" value={data?.totalMembers || 0} color="orange" />
      </div>

      {/* Recent Societies */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm">
        <div className="flex items-center justify-between p-5 border-b border-slate-100">
          <h2 className="font-semibold text-slate-800">Recent Societies</h2>
          <button onClick={() => navigate('/super/societies')} className="text-sm text-blue-600 hover:underline flex items-center gap-1">
            <Eye size={14} /> View All
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wide">
                <th className="text-left px-5 py-3 font-medium">Society Name</th>
                <th className="text-left px-5 py-3 font-medium">City</th>
                <th className="text-left px-5 py-3 font-medium">Contact</th>
                <th className="text-left px-5 py-3 font-medium">Status</th>
                <th className="text-left px-5 py-3 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {data?.recentSocieties?.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-5 py-3 font-medium text-slate-800">{s.name}</td>
                  <td className="px-5 py-3 text-slate-600">{s.city}, {s.state}</td>
                  <td className="px-5 py-3 text-slate-600">{s.contact_mobile}</td>
                  <td className="px-5 py-3"><Badge status={s.status} /></td>
                  <td className="px-5 py-3">
                    <button onClick={() => navigate(`/super/societies/${s.id}`)}
                      className="text-blue-600 hover:underline text-xs font-medium">View</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
