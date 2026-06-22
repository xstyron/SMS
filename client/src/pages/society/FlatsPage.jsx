import { useEffect, useState } from 'react';
import api from '../../services/api';
import PageHeader from '../../components/common/PageHeader';
import { Modal, Spinner, Badge, EmptyState } from '../../components/common/UIComponents';
import { Plus, Edit2, Trash2, Search, Home } from 'lucide-react';
import toast from 'react-hot-toast';

const FLAT_TYPES = ['1BHK', '2BHK', '3BHK', '4BHK', 'Studio', 'Penthouse', 'Duplex', 'Other'];

export default function FlatsPage() {
  const [flats, setFlats] = useState([]);
  const [wings, setWings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [modal, setModal] = useState({ open: false, flat: null });
  const [form, setForm] = useState({
    wing_id: '', flat_number: '', floor: 0, flat_type: '2BHK', area_sqft: '',
    ownership_status: 'owner', occupancy_status: 'occupied',
    num_two_wheelers: 0, num_four_wheelers: 0, parking_slots: '', opening_balance: 0,
  });
  const [saving, setSaving] = useState(false);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({});

  const fetchData = async () => {
    setLoading(true);
    try {
      const [flatsRes, wingsRes] = await Promise.all([
        api.get('/society/flats', { params: { search, page, limit: 20 } }),
        api.get('/society/wings'),
      ]);
      setFlats(flatsRes.data.data);
      setPagination(flatsRes.data.pagination);
      setWings(wingsRes.data.data);
    } finally { setLoading(false); }
  };

  useEffect(() => { fetchData(); }, [search, page]);

  const openModal = (flat = null) => {
    if (flat) {
      setForm({
        wing_id: flat.wing_id || '', flat_number: flat.flat_number, floor: flat.floor || 0,
        flat_type: flat.flat_type || '2BHK', area_sqft: flat.area_sqft || '',
        ownership_status: flat.ownership_status || 'owner', occupancy_status: flat.occupancy_status || 'occupied',
        num_two_wheelers: flat.num_two_wheelers || 0, num_four_wheelers: flat.num_four_wheelers || 0,
        parking_slots: flat.parking_slots || '', opening_balance: flat.opening_balance || 0,
      });
    } else {
      setForm({ wing_id: '', flat_number: '', floor: 0, flat_type: '2BHK', area_sqft: '', ownership_status: 'owner', occupancy_status: 'occupied', num_two_wheelers: 0, num_four_wheelers: 0, parking_slots: '', opening_balance: 0 });
    }
    setModal({ open: true, flat });
  };

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (modal.flat) {
        await api.put(`/society/flats/${modal.flat.id}`, form);
        toast.success('Flat updated');
      } else {
        await api.post('/society/flats', form);
        toast.success('Flat created');
      }
      setModal({ open: false, flat: null });
      fetchData();
    } catch (err) { toast.error(err.response?.data?.message || 'Failed to save'); }
    finally { setSaving(false); }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this flat? This will also remove associated data.')) return;
    try { await api.delete(`/society/flats/${id}`); toast.success('Flat deleted'); fetchData(); }
    catch { toast.error('Failed to delete'); }
  };

  const SelectField = ({ label, name, options, value }) => (
    <div>
      <label className="block text-xs font-medium text-slate-700 mb-1">{label}</label>
      <select name={name} value={value || form[name]} onChange={handleChange}
        className="w-full px-2.5 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
        {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
    </div>
  );

  const InputField = ({ label, name, type = 'text', placeholder }) => (
    <div>
      <label className="block text-xs font-medium text-slate-700 mb-1">{label}</label>
      <input type={type} name={name} value={form[name]} onChange={handleChange} placeholder={placeholder || label}
        className="w-full px-2.5 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
    </div>
  );

  return (
    <div>
      <PageHeader title="Flats / Units" subtitle={`${pagination?.total || 0} total flats`}
        actions={
          <button onClick={() => openModal()}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700">
            <Plus size={16} /> Add Flat
          </button>
        }
      />

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm mb-4 p-4 flex gap-3 flex-wrap">
        <div className="relative flex-1 min-w-48">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="pl-9 pr-4 py-2 border border-slate-300 rounded-lg text-sm w-full focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="Search flat number..." />
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm">
        {loading ? <Spinner /> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wide border-b border-slate-200">
                  {['Flat No.', 'Wing', 'Floor', 'Type', 'Area (sqft)', 'Ownership', 'Occupancy', '2W', '4W', 'Primary Member', 'Actions'].map(h => (
                    <th key={h} className="text-left px-4 py-3 font-medium whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {flats.length === 0 ? (
                  <tr><td colSpan={11} className="py-12 text-center text-slate-400">No flats found</td></tr>
                ) : flats.map((f) => (
                  <tr key={f.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3 font-semibold text-slate-800">{f.flat_number}</td>
                    <td className="px-4 py-3 text-slate-600">{f.wing?.name || '—'}</td>
                    <td className="px-4 py-3 text-slate-600">{f.floor}</td>
                    <td className="px-4 py-3 text-slate-600">{f.flat_type}</td>
                    <td className="px-4 py-3 text-slate-600">{f.area_sqft}</td>
                    <td className="px-4 py-3"><Badge status={f.ownership_status} /></td>
                    <td className="px-4 py-3"><Badge status={f.occupancy_status} /></td>
                    <td className="px-4 py-3 text-center">{f.num_two_wheelers || 0}</td>
                    <td className="px-4 py-3 text-center">{f.num_four_wheelers || 0}</td>
                    <td className="px-4 py-3 text-slate-600">
                      {f.members?.[0]?.name || <span className="text-slate-300">—</span>}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1">
                        <button onClick={() => openModal(f)} className="p-1.5 rounded hover:bg-blue-50 text-blue-600"><Edit2 size={14} /></button>
                        <button onClick={() => handleDelete(f.id)} className="p-1.5 rounded hover:bg-red-50 text-red-500"><Trash2 size={14} /></button>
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
              <button disabled={page <= 1} onClick={() => setPage(page - 1)}
                className="px-3 py-1.5 border border-slate-300 rounded text-sm disabled:opacity-40 hover:bg-slate-50">Prev</button>
              <button disabled={page >= pagination.totalPages} onClick={() => setPage(page + 1)}
                className="px-3 py-1.5 border border-slate-300 rounded text-sm disabled:opacity-40 hover:bg-slate-50">Next</button>
            </div>
          </div>
        )}
      </div>

      <Modal isOpen={modal.open} onClose={() => setModal({ open: false, flat: null })}
        title={modal.flat ? 'Edit Flat' : 'Add Flat'} size="lg">
        <form onSubmit={handleSave}>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            <div className="col-span-2 md:col-span-1">
              <label className="block text-xs font-medium text-slate-700 mb-1">Wing</label>
              <select name="wing_id" value={form.wing_id} onChange={handleChange}
                className="w-full px-2.5 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                <option value="">No Wing</option>
                {wings.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
              </select>
            </div>
            <InputField label="Flat Number *" name="flat_number" />
            <InputField label="Floor" name="floor" type="number" />
            <SelectField label="Flat Type" name="flat_type" options={FLAT_TYPES.map(t => [t, t])} value={form.flat_type} />
            <InputField label="Area (sqft)" name="area_sqft" type="number" />
            <InputField label="Opening Balance (₹)" name="opening_balance" type="number" />
            <SelectField label="Ownership" name="ownership_status" options={[['owner', 'Owner'], ['tenant', 'Tenant'], ['vacant', 'Vacant']]} value={form.ownership_status} />
            <SelectField label="Occupancy" name="occupancy_status" options={[['occupied', 'Occupied'], ['vacant', 'Vacant']]} value={form.occupancy_status} />
            <InputField label="2-Wheelers" name="num_two_wheelers" type="number" />
            <InputField label="4-Wheelers" name="num_four_wheelers" type="number" />
            <InputField label="Parking Slots" name="parking_slots" placeholder="e.g., B-12" />
          </div>
          <div className="flex justify-end gap-3 mt-5 pt-4 border-t border-slate-100">
            <button type="button" onClick={() => setModal({ open: false, flat: null })}
              className="px-4 py-2 border border-slate-300 rounded-lg text-sm text-slate-600 hover:bg-slate-50">Cancel</button>
            <button type="submit" disabled={saving}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-60">
              {saving ? 'Saving...' : 'Save Flat'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
