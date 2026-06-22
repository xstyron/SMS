import { useState, useEffect } from 'react';
import api from '../../services/api';
import PageHeader from '../../components/common/PageHeader';
import { Spinner } from '../../components/common/UIComponents';
import { Save, Building2, MapPin, Receipt, Upload } from 'lucide-react';
import toast from 'react-hot-toast';
import { useDispatch } from 'react-redux';
import { updateUser } from '../../store/slices/authSlice';

export default function SocietyProfilePage() {
  const dispatch = useDispatch();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    name: '', registration_number: '',
    address: '', city: '', state: '', pincode: '',
    contact_email: '', contact_mobile: '',
    gst_number: '', pan_number: '', logo_url: '',
    billing_cycle_day: 1, due_days: 15,
  });

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      const { data } = await api.get('/society/profile');
      if (data.success) {
        setFormData(data.data);
      }
    } catch (err) {
      toast.error('Failed to load society profile');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.put('/society/profile', formData);
      toast.success('Society details updated successfully');
      
      // Important: Overwrite Redux & local storage with the new society data 
      // so that components relying on user.society (like Print Designer preview) work.
      if (res.data?.data) {
        dispatch(updateUser({ society: res.data.data }));
      }
      
      setTimeout(() => window.location.reload(), 1500);
      
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update details');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Spinner />;

  return (
    <div className="max-w-4xl mx-auto pb-10">
      <PageHeader 
        title="Society Profile" 
        subtitle="Manage your society's primary information, address, and legal details used across all documents."
      />

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Core Info */}
        <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex items-center gap-2">
            <Building2 size={18} className="text-slate-500" />
            <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider">General Information</h2>
          </div>
          <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Society Name *</label>
              <input type="text" name="name" required value={formData.name || ''} onChange={handleChange}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/50" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Registration Number</label>
              <input type="text" name="registration_number" value={formData.registration_number || ''} onChange={handleChange}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/50" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Contact Email</label>
              <input type="email" name="contact_email" value={formData.contact_email || ''} onChange={handleChange}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/50" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Contact Mobile</label>
              <input type="text" name="contact_mobile" value={formData.contact_mobile || ''} onChange={handleChange}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/50" />
            </div>
          </div>
        </div>

        {/* Location Info */}
        <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex items-center gap-2">
            <MapPin size={18} className="text-slate-500" />
            <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider">Location & Address</h2>
          </div>
          <div className="p-6 grid grid-cols-1 md:grid-cols-6 gap-6">
            <div className="md:col-span-6">
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Full Address</label>
              <textarea name="address" rows="2" value={formData.address || ''} onChange={handleChange}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/50" />
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-slate-700 mb-1.5">City</label>
              <input type="text" name="city" value={formData.city || ''} onChange={handleChange}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/50" />
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-slate-700 mb-1.5">State</label>
              <input type="text" name="state" value={formData.state || ''} onChange={handleChange}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/50" />
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Pincode</label>
              <input type="text" name="pincode" value={formData.pincode || ''} onChange={handleChange}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/50" />
            </div>
          </div>
        </div>

        {/* Legal & Billing Setting */}
        <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex items-center gap-2">
            <Receipt size={18} className="text-slate-500" />
            <h2 className="text-sm font-bold text-slate-800 uppercase tracking-wider">Legal & Default Configs</h2>
          </div>
          <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">PAN Number</label>
              <input type="text" name="pan_number" value={formData.pan_number || ''} onChange={handleChange}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/50 uppercase" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">GST Number</label>
              <input type="text" name="gst_number" value={formData.gst_number || ''} onChange={handleChange}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/50 uppercase" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Default Cycle Date (1-28)</label>
              <input type="number" min="1" max="28" name="billing_cycle_day" value={formData.billing_cycle_day || 1} onChange={handleChange}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/50" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Default Due Days After Cycle</label>
              <input type="number" min="1" max="30" name="due_days" value={formData.due_days || 15} onChange={handleChange}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/50" />
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-4">
          <button type="submit" disabled={saving} className="flex items-center gap-2 px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-medium transition-colors shadow-sm focus:ring-2 focus:ring-indigo-500/50 disabled:opacity-70 disabled:cursor-not-allowed">
            <Save size={18} /> {saving ? 'Saving...' : 'Update Society Profile'}
          </button>
        </div>
      </form>
    </div>
  );
}
