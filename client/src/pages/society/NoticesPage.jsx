import { useEffect, useState } from 'react';
import api from '../../services/api';
import PageHeader from '../../components/common/PageHeader';
import { Modal, Spinner, Badge } from '../../components/common/UIComponents';
import { Plus, Edit2, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { useSelector } from 'react-redux';

export default function NoticesPage() {
  const [notices, setNotices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState({ open: false, notice: null });
  const [form, setForm] = useState({ title: '', content: '', notice_type: 'general', priority: 'medium', is_published: true, publish_date: new Date().toISOString().split('T')[0] });
  const { user } = useSelector(s => s.auth);

  const fetchNotices = async () => {
    setLoading(true);
    try { const r = await api.get('/society/notices', { params: { limit: 50 } }); setNotices(r.data.data); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchNotices(); }, []);

  const openModal = (notice = null) => {
    setForm(notice ? { title: notice.title, content: notice.content, notice_type: notice.notice_type, priority: notice.priority, is_published: notice.is_published, publish_date: notice.publish_date || '' } : { title: '', content: '', notice_type: 'general', priority: 'medium', is_published: true, publish_date: new Date().toISOString().split('T')[0] });
    setModal({ open: true, notice });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      if (modal.notice) { await api.put(`/society/notices/${modal.notice.id}`, form); toast.success('Notice updated'); }
      else { await api.post('/society/notices', form); toast.success('Notice posted'); }
      setModal({ open: false, notice: null });
      fetchNotices();
    } catch (err) { toast.error(err.response?.data?.message || 'Failed to save notice'); }
  };

  const deleteNotice = async (id) => {
    if (!confirm('Delete this notice?')) return;
    try { await api.delete(`/society/notices/${id}`); toast.success('Notice deleted'); fetchNotices(); }
    catch { toast.error('Failed to delete'); }
  };

  const priorityColors = { high: 'border-red-300 bg-red-50', medium: 'border-orange-300 bg-orange-50', low: 'border-green-300 bg-green-50' };

  return (
    <div>
      <PageHeader title="Notices & Announcements" subtitle="Society-wide announcements for residents"
        actions={user?.role === 'society_admin' && (
          <button onClick={() => openModal()} className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700">
            <Plus size={16} /> Post Notice
          </button>
        )}
      />

      {loading ? <Spinner /> : (
        <div className="space-y-4">
          {notices.length === 0 ? (
            <div className="py-16 text-center text-slate-400">No notices posted yet.</div>
          ) : notices.map((n) => (
            <div key={n.id} className={`bg-white border rounded-xl p-5 shadow-sm ${priorityColors[n.priority] || ''}`}>
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1 flex-wrap">
                    <h3 className="font-semibold text-slate-800">{n.title}</h3>
                    <Badge status={n.priority} />
                    <Badge status={n.notice_type} />
                    {!n.is_published && <span className="text-xs bg-yellow-100 text-yellow-700 px-2 py-0.5 rounded-full">Draft</span>}
                  </div>
                  <p className="text-sm text-slate-600 whitespace-pre-line">{n.content}</p>
                  <p className="text-xs text-slate-400 mt-2">
                    {n.publish_date ? new Date(n.publish_date).toLocaleDateString('en-IN') : ''}
                  </p>
                </div>
                {user?.role === 'society_admin' && (
                  <div className="flex gap-1 flex-shrink-0">
                    <button onClick={() => openModal(n)} className="p-1.5 rounded hover:bg-blue-50 text-blue-600"><Edit2 size={14} /></button>
                    <button onClick={() => deleteNotice(n.id)} className="p-1.5 rounded hover:bg-red-50 text-red-500"><Trash2 size={14} /></button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal isOpen={modal.open} onClose={() => setModal({ open: false, notice: null })}
        title={modal.notice ? 'Edit Notice' : 'Post Notice'} size="lg">
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Title *</label>
            <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Content *</label>
            <textarea value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} required rows={4}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Type</label>
              <select value={form.notice_type} onChange={(e) => setForm({ ...form, notice_type: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                {['general', 'maintenance', 'event', 'emergency', 'billing'].map(t => <option key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Priority</label>
              <select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                {['low', 'medium', 'high'].map(p => <option key={p} value={p}>{p.charAt(0).toUpperCase() + p.slice(1)}</option>)}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Publish Date</label>
              <input type="date" value={form.publish_date} onChange={(e) => setForm({ ...form, publish_date: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div className="flex items-center gap-2 pt-5">
              <input type="checkbox" checked={form.is_published} onChange={(e) => setForm({ ...form, is_published: e.target.checked })} id="pub" className="rounded" />
              <label htmlFor="pub" className="text-sm text-slate-700">Publish immediately</label>
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
            <button type="button" onClick={() => setModal({ open: false, notice: null })} className="px-4 py-2 border border-slate-300 rounded-lg text-sm text-slate-600">Cancel</button>
            <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium">Post Notice</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
