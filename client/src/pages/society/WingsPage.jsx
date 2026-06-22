import { useEffect, useState } from 'react';
import api from '../../services/api';
import PageHeader from '../../components/common/PageHeader';
import { Modal, Spinner } from '../../components/common/UIComponents';
import { Plus, Edit2, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';

export default function WingsPage() {
  const [wings, setWings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState({ open: false, wing: null });
  const [form, setForm] = useState({ name: '', description: '' });
  const [saving, setSaving] = useState(false);

  const fetchWings = async () => {
    setLoading(true);
    try { const r = await api.get('/society/wings'); setWings(r.data.data); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchWings(); }, []);

  const openModal = (wing = null) => {
    setForm(wing ? { name: wing.name, description: wing.description || '' } : { name: '', description: '' });
    setModal({ open: true, wing });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (modal.wing) {
        await api.put(`/society/wings/${modal.wing.id}`, form);
        toast.success('Wing updated');
      } else {
        await api.post('/society/wings', form);
        toast.success('Wing created');
      }
      setModal({ open: false, wing: null });
      fetchWings();
    } catch (err) { toast.error(err.response?.data?.message || 'Failed to save'); }
    finally { setSaving(false); }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this wing?')) return;
    try { await api.delete(`/society/wings/${id}`); toast.success('Wing deleted'); fetchWings(); }
    catch { toast.error('Failed to delete'); }
  };

  return (
    <div>
      <PageHeader title="Wings / Blocks / Towers" subtitle="Manage building sections"
        actions={
          <button onClick={() => openModal()}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700">
            <Plus size={16} /> Add Wing
          </button>
        }
      />

      {loading ? <Spinner /> : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {wings.map((w) => (
            <div key={w.id} className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-semibold text-slate-800 text-lg">{w.name}</h3>
                  <p className="text-sm text-slate-500 mt-0.5">{w.description || 'No description'}</p>
                </div>
                <div className="flex gap-1">
                  <button onClick={() => openModal(w)} className="p-1.5 rounded hover:bg-blue-50 text-blue-600"><Edit2 size={15} /></button>
                  <button onClick={() => handleDelete(w.id)} className="p-1.5 rounded hover:bg-red-50 text-red-500"><Trash2 size={15} /></button>
                </div>
              </div>
            </div>
          ))}
          {wings.length === 0 && (
            <div className="col-span-3 py-16 text-center text-slate-400">
              <p>No wings created yet. Add your first wing to get started.</p>
            </div>
          )}
        </div>
      )}

      <Modal isOpen={modal.open} onClose={() => setModal({ open: false, wing: null })}
        title={modal.wing ? 'Edit Wing' : 'Add Wing'} size="sm">
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Wing Name *</label>
            <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="e.g., Wing A, Tower 1, Block B" />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Description</label>
            <input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Optional description" />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setModal({ open: false, wing: null })}
              className="px-4 py-2 border border-slate-300 rounded-lg text-sm text-slate-600 hover:bg-slate-50">Cancel</button>
            <button type="submit" disabled={saving}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-60">
              {saving ? 'Saving...' : 'Save'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
