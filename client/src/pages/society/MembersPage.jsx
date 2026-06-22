import { useEffect, useState } from 'react';
import api from '../../services/api';
import PageHeader from '../../components/common/PageHeader';
import { Modal, Spinner, Badge } from '../../components/common/UIComponents';
import { Plus, Edit2, Trash2, Search, Key } from 'lucide-react';
import toast from 'react-hot-toast';

export default function MembersPage() {
  const [members, setMembers] = useState([]);
  const [wings, setWings] = useState([]);
  const [flats, setFlats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({});
  const [modal, setModal] = useState({ open: false, type: null, member: null });
  const [form, setForm] = useState({ flat_id: '', name: '', mobile: '', email: '', relation: 'owner', is_primary: true, create_login: false, login_password: '' });
  const [loginForm, setLoginForm] = useState({ mobile: '', password: '' });
  const [saving, setSaving] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [mRes, wRes] = await Promise.all([
        api.get('/society/members', { params: { search, page, limit: 20 } }),
        api.get('/society/wings'),
      ]);
      setMembers(mRes.data.data);
      setPagination(mRes.data.pagination);
      setWings(wRes.data.data);
      const fRes = await api.get('/society/flats', { params: { limit: 200 } });
      setFlats(fRes.data.data);
    } finally { setLoading(false); }
  };

  useEffect(() => { fetchData(); }, [search, page]);

  const openAddModal = () => {
    setForm({ flat_id: '', name: '', mobile: '', email: '', relation: 'owner', is_primary: true, create_login: false, login_password: '' });
    setModal({ open: true, type: 'member', member: null });
  };

  const openEditModal = (m) => {
    setForm({ flat_id: m.flat_id, name: m.name, mobile: m.mobile, email: m.email || '', relation: m.relation, is_primary: m.is_primary, create_login: false, login_password: '' });
    setModal({ open: true, type: 'member', member: m });
  };

  const openLoginModal = (m) => {
    setLoginForm({ mobile: m.mobile, password: '' });
    setModal({ open: true, type: 'login', member: m });
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm({ ...form, [name]: type === 'checkbox' ? checked : value });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (modal.member) {
        await api.put(`/society/members/${modal.member.id}`, form);
        toast.success('Member updated');
      } else {
        await api.post('/society/members', form);
        toast.success('Member created');
      }
      setModal({ open: false, type: null, member: null });
      fetchData();
    } catch (err) { toast.error(err.response?.data?.message || 'Failed to save'); }
    finally { setSaving(false); }
  };

  const handleAssignLogin = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.post(`/society/members/${modal.member.id}/assign-login`, loginForm);
      toast.success('Login credentials assigned');
      setModal({ open: false, type: null, member: null });
    } catch (err) { toast.error(err.response?.data?.message || 'Failed to assign login'); }
    finally { setSaving(false); }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this member?')) return;
    try { await api.delete(`/society/members/${id}`); toast.success('Member deleted'); fetchData(); }
    catch { toast.error('Failed to delete'); }
  };

  return (
    <div>
      <PageHeader title="Members / Residents" subtitle={`${pagination?.total || 0} total members`}
        actions={
          <button onClick={openAddModal}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700">
            <Plus size={16} /> Add Member
          </button>
        }
      />

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm mb-4 p-4">
        <div className="relative max-w-sm">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="pl-9 pr-4 py-2 border border-slate-300 rounded-lg text-sm w-full focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="Search by name or mobile..." />
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm">
        {loading ? <Spinner /> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wide border-b border-slate-200">
                  {['Name', 'Mobile', 'Flat', 'Wing', 'Relation', 'Primary', 'Login?', 'Actions'].map(h => (
                    <th key={h} className="text-left px-4 py-3 font-medium">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {members.length === 0 ? (
                  <tr><td colSpan={8} className="py-12 text-center text-slate-400">No members found</td></tr>
                ) : members.map((m) => (
                  <tr key={m.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-800">{m.name}</p>
                      <p className="text-xs text-slate-400">{m.email || '—'}</p>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{m.mobile}</td>
                    <td className="px-4 py-3 font-medium text-slate-800">{m.flat?.flat_number}</td>
                    <td className="px-4 py-3 text-slate-600">{m.flat?.wing?.name || '—'}</td>
                    <td className="px-4 py-3"><Badge status={m.relation} /></td>
                    <td className="px-4 py-3">
                      {m.is_primary ? <span className="text-green-600 text-xs font-medium">Yes</span> : <span className="text-slate-400 text-xs">No</span>}
                    </td>
                    <td className="px-4 py-3">
                      {m.user_id ? <span className="text-green-500 text-xs font-medium">✓ Active</span> : <span className="text-slate-400 text-xs">—</span>}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1">
                        <button onClick={() => openEditModal(m)} className="p-1.5 rounded hover:bg-blue-50 text-blue-600"><Edit2 size={14} /></button>
                        <button onClick={() => openLoginModal(m)} className="p-1.5 rounded hover:bg-purple-50 text-purple-600" title="Set Login"><Key size={14} /></button>
                        <button onClick={() => handleDelete(m.id)} className="p-1.5 rounded hover:bg-red-50 text-red-500"><Trash2 size={14} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {pagination?.totalPages > 1 && (
          <div className="flex items-center justify-between px-5 py-3 border-t border-slate-100">
            <p className="text-sm text-slate-500">Page {page} of {pagination.totalPages}</p>
            <div className="flex gap-2">
              <button disabled={page <= 1} onClick={() => setPage(p => p - 1)} className="px-3 py-1.5 border border-slate-300 rounded text-sm disabled:opacity-40">Prev</button>
              <button disabled={page >= pagination.totalPages} onClick={() => setPage(p => p + 1)} className="px-3 py-1.5 border border-slate-300 rounded text-sm disabled:opacity-40">Next</button>
            </div>
          </div>
        )}
      </div>

      {/* Member Modal */}
      <Modal isOpen={modal.open && modal.type === 'member'} onClose={() => setModal({ open: false, type: null, member: null })}
        title={modal.member ? 'Edit Member' : 'Add Member'} size="md">
        <form onSubmit={handleSave} className="space-y-3">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Flat *</label>
            <select name="flat_id" value={form.flat_id} onChange={handleChange} required
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
              <option value="">Select Flat</option>
              {flats.map(f => <option key={f.id} value={f.id}>{f.wing?.name ? `${f.wing.name} - ` : ''}{f.flat_number}</option>)}
            </select>
          </div>
          {[['Name', 'name', 'text'], ['Mobile', 'mobile', 'tel'], ['Email', 'email', 'email']].map(([l, n, t]) => (
            <div key={n}>
              <label className="block text-xs font-medium text-slate-700 mb-1">{l}</label>
              <input type={t} name={n} value={form[n]} onChange={handleChange}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" placeholder={l} />
            </div>
          ))}
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Relation</label>
            <select name="relation" value={form.relation} onChange={handleChange}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
              {[['owner', 'Owner'], ['tenant', 'Tenant'], ['family_member', 'Family Member'], ['other', 'Other']].map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </div>
          <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
            <input type="checkbox" name="is_primary" checked={form.is_primary} onChange={handleChange} className="rounded" />
            Primary Member of this Flat
          </label>
          {!modal.member && (
            <>
              <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                <input type="checkbox" name="create_login" checked={form.create_login} onChange={handleChange} className="rounded" />
                Create login account for this member
              </label>
              {form.create_login && (
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Login Password</label>
                  <input type="password" name="login_password" value={form.login_password} onChange={handleChange}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" placeholder="Min 6 characters" />
                </div>
              )}
            </>
          )}
          <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
            <button type="button" onClick={() => setModal({ open: false, type: null, member: null })}
              className="px-4 py-2 border border-slate-300 rounded-lg text-sm text-slate-600">Cancel</button>
            <button type="submit" disabled={saving}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium disabled:opacity-60">
              {saving ? 'Saving...' : 'Save'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Login Modal */}
      <Modal isOpen={modal.open && modal.type === 'login'} onClose={() => setModal({ open: false, type: null, member: null })}
        title="Assign Login Credentials" size="sm">
        <form onSubmit={handleAssignLogin} className="space-y-4">
          <p className="text-sm text-slate-600">Set login credentials for <strong>{modal.member?.name}</strong></p>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Mobile Number *</label>
            <input type="tel" value={loginForm.mobile} onChange={(e) => setLoginForm({ ...loginForm, mobile: e.target.value })} required
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Password *</label>
            <input type="password" value={loginForm.password} onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })} required
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" placeholder="Min 6 characters" />
          </div>
          <p className="text-xs text-orange-600 bg-orange-50 p-2 rounded">Member will be required to change password on first login.</p>
          <div className="flex justify-end gap-3 pt-2 border-t border-slate-100">
            <button type="button" onClick={() => setModal({ open: false, type: null, member: null })}
              className="px-4 py-2 border border-slate-300 rounded-lg text-sm text-slate-600">Cancel</button>
            <button type="submit" disabled={saving}
              className="px-4 py-2 bg-purple-600 text-white rounded-lg text-sm font-medium disabled:opacity-60">
              {saving ? 'Assigning...' : 'Assign Login'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
