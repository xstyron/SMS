import { useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { updateUser } from '../../store/slices/authSlice';
import api from '../../services/api';
import PageHeader from '../../components/common/PageHeader';
import toast from 'react-hot-toast';
import { User, Lock, Eye, EyeOff } from 'lucide-react';

export default function MyProfilePage() {
  const { user } = useSelector(s => s.auth);
  const dispatch = useDispatch();
  const [showPass, setShowPass] = useState(false);
  const [pwForm, setPwForm] = useState({ current_password: '', new_password: '', confirm_password: '' });
  const [saving, setSaving] = useState(false);

  const changePassword = async (e) => {
    e.preventDefault();
    if (pwForm.new_password !== pwForm.confirm_password) { toast.error('Passwords do not match'); return; }
    if (pwForm.new_password.length < 6) { toast.error('Password must be at least 6 characters'); return; }
    setSaving(true);
    try {
      await api.put('/auth/change-password', { current_password: pwForm.current_password, new_password: pwForm.new_password });
      toast.success('Password changed successfully!');
      setPwForm({ current_password: '', new_password: '', confirm_password: '' });
      dispatch(updateUser({ is_first_login: false }));
    } catch (err) { toast.error(err.response?.data?.message || 'Failed to change password'); }
    finally { setSaving(false); }
  };

  return (
    <div>
      <PageHeader title="My Profile" subtitle="Your account information" />
      <div className="max-w-2xl space-y-6">
        {/* Profile Info */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
          <div className="flex items-center gap-4 mb-5">
            <div className="w-14 h-14 bg-green-600 rounded-2xl flex items-center justify-center text-white text-2xl font-bold">
              {user?.name?.[0]?.toUpperCase()}
            </div>
            <div>
              <h2 className="text-lg font-semibold text-slate-800">{user?.name}</h2>
              <p className="text-sm text-slate-500 capitalize">{user?.role?.replace(/_/g, ' ')}</p>
            </div>
          </div>
          <dl className="grid grid-cols-2 gap-4 text-sm">
            {[
              ['Mobile', user?.mobile],
              ['Email', user?.email || '—'],
              ['Society', user?.society?.name || '—'],
            ].map(([k, v]) => (
              <div key={k}>
                <dt className="text-xs text-slate-400 font-medium uppercase">{k}</dt>
                <dd className="font-medium text-slate-700 mt-0.5">{v}</dd>
              </div>
            ))}
          </dl>
        </div>

        {/* Change Password */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
          <div className="flex items-center gap-2 mb-5">
            <Lock size={18} className="text-slate-500" />
            <h3 className="font-semibold text-slate-800">Change Password</h3>
          </div>
          <form onSubmit={changePassword} className="space-y-4">
            {[
              ['Current Password', 'current_password'],
              ['New Password', 'new_password'],
              ['Confirm New Password', 'confirm_password'],
            ].map(([label, key]) => (
              <div key={key}>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">{label}</label>
                <div className="relative">
                  <input type={showPass ? 'text' : 'password'} value={pwForm[key]}
                    onChange={(e) => setPwForm({ ...pwForm, [key]: e.target.value })}
                    className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 pr-10" />
                  <button type="button" onClick={() => setShowPass(!showPass)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                    {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>
            ))}
            <button type="submit" disabled={saving}
              className="px-5 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-60">
              {saving ? 'Updating...' : 'Update Password'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
