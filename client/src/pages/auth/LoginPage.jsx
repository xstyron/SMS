import { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { login, clearError } from '../../store/slices/authSlice';
import { Building2, Eye, EyeOff, Lock, Phone } from 'lucide-react';
import toast from 'react-hot-toast';

export default function LoginPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user, loading, error } = useSelector((s) => s.auth);

  const [form, setForm] = useState({ mobile: '', password: '' });
  const [showPass, setShowPass] = useState(false);

  useEffect(() => {
    if (user) {
      if (user.is_first_login) { navigate('/change-password'); return; }
      const map = { super_admin: '/super/dashboard', society_admin: '/admin/dashboard', member: '/member/dashboard' };
      navigate(map[user.role] || '/login');
    }
  }, [user, navigate]);

  useEffect(() => {
    if (error) { toast.error(error); dispatch(clearError()); }
  }, [error, dispatch]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.mobile || !form.password) { toast.error('Please fill all fields'); return; }
    dispatch(login(form));
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 font-sans">
      <div className="w-full max-w-md">
        {/* Logo Section */}
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-blue-600 rounded-xl flex items-center justify-center mx-auto mb-4 shadow-md shadow-blue-500/20">
            <Building2 size={32} className="text-white" />
          </div>
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Society Management</h1>
          <p className="text-slate-500 text-sm mt-2 font-medium">Integrated Housing Society Portal</p>
        </div>

        {/* Card */}
        <div className="bg-white border border-slate-200 rounded-xl shadow-sm p-8">
          <h2 className="text-2xl font-semibold text-slate-800 mb-6">Welcome back</h2>
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">Mobile Number</label>
              <div className="relative flex items-center">
                <div className="absolute left-4 text-slate-400 flex items-center justify-center pointer-events-none">
                  <Phone size={18} />
                </div>
                <input
                  type="tel"
                  value={form.mobile}
                  onChange={(e) => setForm({ ...form, mobile: e.target.value })}
                  className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition-all placeholder:text-slate-400"
                  placeholder="Enter your mobile number"
                  maxLength={10}
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">Password</label>
              <div className="relative flex items-center">
                <div className="absolute left-4 text-slate-400 flex items-center justify-center pointer-events-none">
                  <Lock size={18} />
                </div>
                <input
                  type={showPass ? 'text' : 'password'}
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  className="w-full pl-11 pr-12 py-3 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition-all placeholder:text-slate-400"
                  placeholder="Enter your password"
                />
                <button 
                  type="button" 
                  onClick={() => setShowPass(!showPass)}
                  className="absolute right-4 text-slate-400 hover:text-slate-600 focus:outline-none flex items-center justify-center"
                >
                  {showPass ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white py-3 rounded-lg font-semibold text-sm transition-all shadow-sm shadow-blue-600/20 disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center gap-2 mt-2"
            >
              {loading ? (
                <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Signing in...</>
              ) : 'Sign In'}
            </button>
          </form>

          {/* Demo credentials hint */}
          <div className="mt-8 p-4 bg-slate-50 rounded-lg border border-slate-100">
            <p className="text-xs font-semibold text-slate-700 mb-2 uppercase tracking-wide">Demo Credentials</p>
            <div className="space-y-1.5">
              <p className="text-xs text-slate-600 flex justify-between"><span className="font-medium text-slate-500">Super:</span> <span className="font-mono bg-slate-100 px-1 rounded">9999999999 / Admin@123</span></p>
              <p className="text-xs text-slate-600 flex justify-between"><span className="font-medium text-slate-500">Admin:</span> <span className="font-mono bg-slate-100 px-1 rounded">9876543210 / Admin@123</span></p>
              <p className="text-xs text-slate-600 flex justify-between"><span className="font-medium text-slate-500">Member:</span> <span className="font-mono bg-slate-100 px-1 rounded">9111111111 / Member@123</span></p>
            </div>
          </div>
        </div>

        <p className="text-center text-slate-400 text-xs mt-8">
          © 2026 Society Management Software.<br/>All rights reserved.
        </p>
      </div>
    </div>
  );
}
