import { useEffect, useState } from 'react';
import api from '../../services/api';
import PageHeader from '../../components/common/PageHeader';
import { Modal, Spinner, Badge } from '../../components/common/UIComponents';
import { Plus, Edit2, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';

const CHARGE_TYPES = [
  ['fixed', 'Fixed Amount'],
  ['area_based', 'Area Based (per sqft)'],
  ['quantity_based', 'Quantity Based (per vehicle)'],
  ['one_time', 'One-Time Charge'],
  ['recurring', 'Recurring Monthly'],
];

const defaultForm = { name: '', description: '', charge_type: 'fixed', amount: 0, is_taxable: false, tax_percentage: 0, is_mandatory: true, display_order: 0, is_active: true };

export default function ChargeHeadsPage() {
  const [charges, setCharges] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState({ open: false, charge: null });
  const [form, setForm] = useState(defaultForm);
  const [saving, setSaving] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    try { const r = await api.get('/society/charge-heads'); setCharges(r.data.data); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchData(); }, []);

  const openModal = (charge = null) => {
    setForm(charge ? { name: charge.name, description: charge.description || '', charge_type: charge.charge_type, amount: charge.amount, is_taxable: charge.is_taxable, tax_percentage: charge.tax_percentage, is_mandatory: charge.is_mandatory, display_order: charge.display_order, is_active: charge.is_active } : defaultForm);
    setModal({ open: true, charge });
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm({ ...form, [name]: type === 'checkbox' ? checked : value });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (modal.charge) {
        await api.put(`/society/charge-heads/${modal.charge.id}`, form);
        toast.success('Charge head updated');
      } else {
        await api.post('/society/charge-heads', form);
        toast.success('Charge head created');
      }
      setModal({ open: false, charge: null });
      fetchData();
    } catch (err) { toast.error(err.response?.data?.message || 'Failed to save'); }
    finally { setSaving(false); }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this charge head?')) return;
    try { await api.delete(`/society/charge-heads/${id}`); toast.success('Charge head deleted'); fetchData(); }
    catch { toast.error('Failed to delete - it may be in use'); }
  };

  const chargeTypeLabel = (ct) => CHARGE_TYPES.find(([v]) => v === ct)?.[1] || ct;

  return (
    <div>
      <PageHeader title="Charge Heads" subtitle="Define billing components for your society"
        actions={
          <button onClick={() => openModal()} className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700">
            <Plus size={16} /> Add Charge Head
          </button>
        }
      />

      {loading ? <Spinner /> : (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wide border-b border-slate-200">
                  {['Order', 'Name', 'Type', 'Amount', 'Taxable', 'Mandatory', 'Status', 'Actions'].map(h => (
                    <th key={h} className="text-left px-4 py-3 font-medium">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {charges.length === 0 ? (
                  <tr><td colSpan={8} className="py-12 text-center text-slate-400">No charge heads defined yet</td></tr>
                ) : charges.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 text-slate-500">{c.display_order}</td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-800">{c.name}</p>
                      {c.description && <p className="text-xs text-slate-400">{c.description}</p>}
                    </td>
                    <td className="px-4 py-3 text-slate-600 text-xs">{chargeTypeLabel(c.charge_type)}</td>
                    <td className="px-4 py-3 font-medium text-slate-800">
                      ₹{parseFloat(c.amount).toLocaleString('en-IN')}
                      {c.charge_type === 'area_based' && <span className="text-xs text-slate-400">/sqft</span>}
                    </td>
                    <td className="px-4 py-3">{c.is_taxable ? <span className="text-green-600 text-xs">{c.tax_percentage}%</span> : <span className="text-slate-400 text-xs">No</span>}</td>
                    <td className="px-4 py-3">{c.is_mandatory ? <span className="text-blue-600 text-xs font-medium">Yes</span> : <span className="text-slate-400 text-xs">No</span>}</td>
                    <td className="px-4 py-3"><Badge status={c.is_active ? 'active' : 'inactive'} /></td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1">
                        <button onClick={() => openModal(c)} className="p-1.5 rounded hover:bg-blue-50 text-blue-600"><Edit2 size={14} /></button>
                        <button onClick={() => handleDelete(c.id)} className="p-1.5 rounded hover:bg-red-50 text-red-500"><Trash2 size={14} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal isOpen={modal.open} onClose={() => setModal({ open: false, charge: null })}
        title={modal.charge ? 'Edit Charge Head' : 'Add Charge Head'} size="md">
        <form onSubmit={handleSave} className="space-y-3">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Charge Head Name *</label>
            <input name="name" value={form.name} onChange={handleChange} required
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="e.g., Maintenance Charges, Water Charges" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Description</label>
            <textarea name="description" value={form.description} onChange={handleChange} rows={2}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Charge Type *</label>
            <select name="charge_type" value={form.charge_type} onChange={handleChange}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
              {CHARGE_TYPES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Amount (₹) {form.charge_type === 'area_based' ? 'per sqft' : form.charge_type === 'quantity_based' ? 'per vehicle' : ''}
              </label>
              <input type="number" name="amount" value={form.amount} onChange={handleChange} step="0.01"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Display Order</label>
              <input type="number" name="display_order" value={form.display_order} onChange={handleChange}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
          </div>
          <div className="flex gap-6">
            <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
              <input type="checkbox" name="is_taxable" checked={form.is_taxable} onChange={handleChange} className="rounded" /> Taxable
            </label>
            <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
              <input type="checkbox" name="is_mandatory" checked={form.is_mandatory} onChange={handleChange} className="rounded" /> Mandatory
            </label>
            <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
              <input type="checkbox" name="is_active" checked={form.is_active} onChange={handleChange} className="rounded" /> Active
            </label>
          </div>
          {form.is_taxable && (
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Tax Percentage (%)</label>
              <input type="number" name="tax_percentage" value={form.tax_percentage} onChange={handleChange} step="0.01"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
          )}
          <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
            <button type="button" onClick={() => setModal({ open: false, charge: null })}
              className="px-4 py-2 border border-slate-300 rounded-lg text-sm text-slate-600">Cancel</button>
            <button type="submit" disabled={saving}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium disabled:opacity-60">
              {saving ? 'Saving...' : 'Save'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
