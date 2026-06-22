import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../../services/api';
import PageHeader from '../../components/common/PageHeader';
import { Badge, Spinner } from '../../components/common/UIComponents';
import { ArrowLeft, Building2, Users, Home, ToggleLeft } from 'lucide-react';
import toast from 'react-hot-toast';

export default function SocietyDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [society, setSociety] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchSociety = async () => {
    try {
      const r = await api.get(`/super/societies/${id}`);
      setSociety(r.data.data);
    } finally { setLoading(false); }
  };

  useEffect(() => { fetchSociety(); }, [id]);

  const toggleStatus = async () => {
    try {
      const r = await api.patch(`/super/societies/${id}/toggle-status`);
      toast.success(r.data.message);
      fetchSociety();
    } catch { toast.error('Failed to update status'); }
  };

  if (loading) return <Spinner />;
  if (!society) return <div>Society not found</div>;

  return (
    <div>
      <PageHeader title={society.name} subtitle={society.address}
        actions={
          <div className="flex items-center gap-2">
            <button onClick={() => navigate('/super/societies')}
              className="flex items-center gap-2 px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-600 hover:bg-slate-50">
              <ArrowLeft size={16} /> Back
            </button>
            <button onClick={toggleStatus}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium ${society.status === 'active' ? 'bg-red-50 text-red-600 border border-red-200 hover:bg-red-100' : 'bg-green-50 text-green-600 border border-green-200 hover:bg-green-100'}`}>
              <ToggleLeft size={16} /> {society.status === 'active' ? 'Deactivate' : 'Activate'}
            </button>
          </div>
        }
      />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center gap-3 mb-1"><Home size={18} className="text-blue-500" /><span className="text-2xl font-bold">{society.flat_count || 0}</span></div>
          <p className="text-sm text-slate-500">Total Flats</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center gap-3 mb-1"><Users size={18} className="text-green-500" /><span className="text-2xl font-bold">{society.member_count || 0}</span></div>
          <p className="text-sm text-slate-500">Total Members</p>
        </div>
        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center gap-3 mb-1"><Building2 size={18} className="text-purple-500" /><Badge status={society.status} /></div>
          <p className="text-sm text-slate-500 mt-1">Society Status</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
          <h3 className="font-semibold text-slate-800 mb-4 pb-2 border-b">Society Info</h3>
          <dl className="space-y-3 text-sm">
            {[
              ['Registration No.', society.registration_number],
              ['City', society.city],
              ['State', society.state],
              ['Pincode', society.pincode],
              ['GST', society.gst_number || '—'],
              ['PAN', society.pan_number || '—'],
              ['Billing Cycle Day', society.billing_cycle_day],
              ['Due Days', society.due_days],
              ['Late Fee', society.late_fee_enabled ? `₹${society.late_fee_amount} (${society.late_fee_type})` : 'Disabled'],
            ].map(([k, v]) => (
              <div key={k} className="flex justify-between">
                <dt className="text-slate-500">{k}</dt>
                <dd className="font-medium text-slate-800">{v || '—'}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
          <h3 className="font-semibold text-slate-800 mb-4 pb-2 border-b">Admin Accounts</h3>
          {society.admins?.map((admin) => (
            <div key={admin.id} className="flex items-start gap-3 py-3 border-b border-slate-50 last:border-0">
              <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center text-blue-600 font-bold text-sm flex-shrink-0">
                {admin.name?.[0]}
              </div>
              <div>
                <p className="font-medium text-slate-800">{admin.name}</p>
                <p className="text-xs text-slate-500">{admin.mobile} · {admin.email}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
