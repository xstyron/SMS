import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import PageHeader from '../../components/common/PageHeader';
import toast from 'react-hot-toast';
import { ArrowLeft, Save } from 'lucide-react';

const Field = ({ label, name, value, onChange, type = 'text', required, placeholder, className = '' }) => (
  <div className={className}>
    <label className="block text-sm font-medium text-slate-700 mb-1.5">
      {label} {required && <span className="text-red-500">*</span>}
    </label>
    <input type={type} name={name} value={value} onChange={onChange} required={required}
      placeholder={placeholder || label}
      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
    />
  </div>
);

export default function AddSociety() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    name: '', registration_number: '', address: '', city: '', state: '', pincode: '',
    contact_mobile: '', contact_email: '', gst_number: '', pan_number: '',
    billing_cycle_day: 1, due_days: 15, late_fee_enabled: false, late_fee_type: 'fixed', late_fee_amount: 0,
    admin_name: '', admin_mobile: '', admin_email: '', admin_password: '',
  });

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm({ ...form, [name]: type === 'checkbox' ? checked : value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post('/super/societies', form);
      toast.success('Society created successfully!');
      navigate('/super/societies');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create society');
    } finally { setLoading(false); }
  };

  return (
    <div>
      <PageHeader title="Add New Society" subtitle="Onboard a new housing society"
        actions={
          <button onClick={() => navigate('/super/societies')} className="flex items-center gap-2 px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-600 hover:bg-slate-50">
            <ArrowLeft size={16} /> Back
          </button>
        }
      />

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Society Info */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
          <h2 className="text-base font-semibold text-slate-800 mb-4 pb-3 border-b border-slate-100">Society Information</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Field label="Society Name" name="name" value={form.name} onChange={handleChange} required />
            <Field label="Registration Number" name="registration_number" value={form.registration_number} onChange={handleChange} />
            <Field label="City" name="city" value={form.city} onChange={handleChange} required />
            <Field label="State" name="state" value={form.state} onChange={handleChange} required />
            <Field label="Pincode" name="pincode" value={form.pincode} onChange={handleChange} />
            <Field label="Contact Mobile" name="contact_mobile" value={form.contact_mobile} onChange={handleChange} />
            <Field label="Contact Email" name="contact_email" type="email" value={form.contact_email} onChange={handleChange} />
            <Field label="GST Number" name="gst_number" value={form.gst_number} onChange={handleChange} />
            <Field label="PAN Number" name="pan_number" value={form.pan_number} onChange={handleChange} />
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Address</label>
              <textarea name="address" value={form.address} onChange={handleChange} rows={2}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Full address" />
            </div>
          </div>
        </div>

        {/* Billing Settings */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
          <h2 className="text-base font-semibold text-slate-800 mb-4 pb-3 border-b border-slate-100">Billing Settings</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Billing Cycle Day</label>
              <input type="number" name="billing_cycle_day" value={form.billing_cycle_day} onChange={handleChange}
                min={1} max={28} className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <Field label="Due Days (after billing)" name="due_days" type="number" value={form.due_days} onChange={handleChange} />
            <div className="flex items-center gap-2 pt-6">
              <input type="checkbox" name="late_fee_enabled" checked={form.late_fee_enabled} onChange={handleChange}
                id="late_fee" className="w-4 h-4 rounded text-blue-600" />
              <label htmlFor="late_fee" className="text-sm font-medium text-slate-700">Enable Late Fee</label>
            </div>
            {form.late_fee_enabled && (
              <>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">Late Fee Type</label>
                  <select name="late_fee_type" value={form.late_fee_type} onChange={handleChange}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                    <option value="fixed">Fixed Amount</option>
                    <option value="percentage">Percentage</option>
                  </select>
                </div>
                <Field label="Late Fee Amount (₹)" name="late_fee_amount" type="number" value={form.late_fee_amount} onChange={handleChange} />
              </>
            )}
          </div>
        </div>

        {/* Society Admin */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
          <h2 className="text-base font-semibold text-slate-800 mb-4 pb-3 border-b border-slate-100">Society Admin Account</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Field label="Admin Name" name="admin_name" value={form.admin_name} onChange={handleChange} required />
            <Field label="Admin Mobile" name="admin_mobile" value={form.admin_mobile} onChange={handleChange} required />
            <Field label="Admin Email" name="admin_email" type="email" value={form.admin_email} onChange={handleChange} />
            <Field label="Admin Password" name="admin_password" type="password" value={form.admin_password} onChange={handleChange} required />
          </div>
        </div>

        <div className="flex justify-end gap-3">
          <button type="button" onClick={() => navigate('/super/societies')}
            className="px-5 py-2.5 border border-slate-300 rounded-lg text-sm text-slate-600 hover:bg-slate-50">Cancel</button>
          <button type="submit" disabled={loading}
            className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-60">
            <Save size={16} /> {loading ? 'Creating...' : 'Create Society'}
          </button>
        </div>
      </form>
    </div>
  );
}
