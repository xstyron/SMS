import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { updateUser } from '../../store/slices/authSlice';
import api from '../../services/api';
import toast from 'react-hot-toast';
import { Lock, Eye, EyeOff, ShieldCheck } from 'lucide-react';

export default function ChangePasswordPage() {
  const { user } = useSelector((s) => s.auth);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [form, setForm] = useState({ current_password: '', new_password: '', confirm_password: '' });
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.new_password !== form.confirm_password) { toast.error('Passwords do not match'); return; }
    if (form.new_password.length < 6) { toast.error('Password must be at least 6 characters'); return; }
    setLoading(true);
    try {
      await api.put('/auth/change-password', { current_password: form.current_password, new_password: form.new_password });
      dispatch(updateUser({ is_first_login: false }));
      toast.success('Password changed successfully!');
      const map = { super_admin: '/super/dashboard', society_admin: '/admin/dashboard', member: '/member/dashboard' };
      navigate(map[user?.role] || '/login');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to change password');
    } finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 font-sans">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-blue-600 rounded-xl flex items-center justify-center mx-auto mb-4 shadow-md shadow-blue-500/20">
            <ShieldCheck size={32} className="text-white" />
          </div>
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Security Update</h1>
          <p className="text-slate-500 text-sm mt-2 font-medium">You must change your password to continue</p>
        </div>
        
        <div className="bg-white border border-slate-200 rounded-xl shadow-sm p-8">
          <form onSubmit={handleSubmit} className="space-y-6">
            {[
              { label: 'Current Password', key: 'current_password' },
              { label: 'New Password', key: 'new_password' },
              { label: 'Confirm New Password', key: 'confirm_password' },
            ].map(({ label, key }) => (
              <div key={key}>
                <label className="block text-sm font-semibold text-slate-700 mb-2">{label}</label>
                <div className="relative flex items-center">
                  <div className="absolute left-4 text-slate-400 flex items-center justify-center pointer-events-none">
                    <Lock size={18} />
                  </div>
                  <input
                    type={showPass ? 'text' : 'password'}
                    value={form[key]}
                    onChange={(e) => setForm({ ...form, [key]: e.target.value })}
                    className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition-all placeholder:text-slate-400"
                    placeholder={label}
                  />
                </div>
              </div>
            ))}
            
            <div className="flex items-center justify-between pt-2">
              <label className="flex items-center gap-2.5 text-sm font-medium text-slate-600 cursor-pointer select-none">
                <input 
                  type="checkbox" 
                  checked={showPass}
                  onChange={(e) => setShowPass(e.target.checked)} 
                  className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500/50" 
                />
                Show passwords
              </label>
            </div>
            
            <button 
              type="submit" 
              disabled={loading}
              className="w-full bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white py-3 rounded-lg font-semibold text-sm transition-all shadow-sm shadow-blue-600/20 disabled:opacity-70 disabled:cursor-not-allowed flex justify-center items-center gap-2 mt-2"
            >
              {loading ? (
                <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Updating...</>
              ) : 'Update Password'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
