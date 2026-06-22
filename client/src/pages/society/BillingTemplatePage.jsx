import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import PageHeader from '../../components/common/PageHeader';
import { Modal, Spinner, Badge } from '../../components/common/UIComponents';
import { Plus, Edit2, Trash2, Send, Eye } from 'lucide-react';
import toast from 'react-hot-toast';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export default function BillingTemplatePage() {
  const [templates, setTemplates] = useState([]);
  const [chargeHeads, setChargeHeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState({ open: false, template: null });
  const [form, setForm] = useState({ name: '', billing_month: new Date().getMonth() + 1, billing_year: new Date().getFullYear(), due_date: '', notes: '', items: [] });
  const [saving, setSaving] = useState(false);
  const navigate = useNavigate();

  const fetchData = async () => {
    setLoading(true);
    try {
      const [tRes, chRes] = await Promise.all([
        api.get('/society/billing/templates'),
        api.get('/society/charge-heads'),
      ]);
      setTemplates(tRes.data.data);
      setChargeHeads(chRes.data.data.filter(c => c.is_active));
    } finally { setLoading(false); }
  };

  useEffect(() => { fetchData(); }, []);

  const openModal = (template = null) => {
    if (template) {
      setForm({
        name: template.name,
        billing_month: template.billing_month,
        billing_year: template.billing_year,
        due_date: template.due_date || '',
        notes: template.notes || '',
        items: template.items?.map(i => ({ charge_head_id: i.charge_head_id, charge_type: i.charge_type, amount: i.amount, display_order: i.display_order })) || [],
      });
    } else {
      const now = new Date();
      setForm({
        name: `Maintenance Bill - ${MONTHS[now.getMonth()]} ${now.getFullYear()}`,
        billing_month: now.getMonth() + 1, billing_year: now.getFullYear(),
        due_date: '', notes: '', items: [],
      });
    }
    setModal({ open: true, template });
  };

  const addChargeHead = (ch) => {
    if (form.items.find(i => i.charge_head_id === ch.id)) return;
    setForm({ ...form, items: [...form.items, { charge_head_id: ch.id, charge_type: ch.charge_type, amount: ch.amount, display_order: form.items.length + 1 }] });
  };

  const removeItem = (idx) => setForm({ ...form, items: form.items.filter((_, i) => i !== idx) });
  const updateItem = (idx, field, value) => {
    const items = [...form.items];
    items[idx] = { ...items[idx], [field]: value };
    setForm({ ...form, items });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (form.items.length === 0) { toast.error('Add at least one charge head'); return; }
    setSaving(true);
    try {
      if (modal.template) {
        await api.put(`/society/billing/templates/${modal.template.id}`, form);
        toast.success('Template updated');
      } else {
        await api.post('/society/billing/templates', form);
        toast.success('Template created');
      }
      setModal({ open: false, template: null });
      fetchData();
    } catch (err) { toast.error(err.response?.data?.message || 'Failed to save'); }
    finally { setSaving(false); }
  };

  const getChargeHeadName = (id) => chargeHeads.find(c => c.id === id)?.name || `#${id}`;

  return (
    <div>
      <PageHeader title="Billing Templates" subtitle="Define monthly billing templates for bill generation"
        actions={
          <button onClick={() => openModal()} className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700">
            <Plus size={16} /> New Template
          </button>
        }
      />

      {loading ? <Spinner /> : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {templates.map((t) => (
            <div key={t.id} className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between mb-3">
                <div>
                  <h3 className="font-semibold text-slate-800">{t.name}</h3>
                  <p className="text-sm text-slate-500">{MONTHS[t.billing_month - 1]} {t.billing_year}</p>
                </div>
                <Badge status={t.status} />
              </div>
              <div className="text-sm text-slate-600 mb-3">
                <p>{t.items?.length || 0} charge heads</p>
                {t.due_date && <p>Due: {new Date(t.due_date).toLocaleDateString('en-IN')}</p>}
              </div>
              <div className="flex gap-2">
                {t.status === 'draft' && (
                  <button onClick={() => openModal(t)}
                    className="flex items-center gap-1 px-3 py-1.5 text-xs text-blue-600 border border-blue-200 rounded-lg hover:bg-blue-50">
                    <Edit2 size={12} /> Edit
                  </button>
                )}
                <button onClick={() => navigate('/admin/billing/generate', { state: { template_id: t.id, name: t.name } })}
                  className="flex items-center gap-1 px-3 py-1.5 text-xs text-white bg-blue-600 rounded-lg hover:bg-blue-700">
                  <Send size={12} /> Generate Bills
                </button>
              </div>
            </div>
          ))}
          {templates.length === 0 && (
            <div className="col-span-3 py-16 text-center text-slate-400">No templates created yet.</div>
          )}
        </div>
      )}

      <Modal isOpen={modal.open} onClose={() => setModal({ open: false, template: null })}
        title={modal.template ? 'Edit Template' : 'New Billing Template'} size="xl">
        <form onSubmit={handleSave}>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-5">
            <div className="col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">Template Name *</label>
              <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Month *</label>
              <select value={form.billing_month} onChange={(e) => setForm({ ...form, billing_month: parseInt(e.target.value) })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                {MONTHS.map((m, i) => <option key={i + 1} value={i + 1}>{m}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Year *</label>
              <input type="number" value={form.billing_year} onChange={(e) => setForm({ ...form, billing_year: parseInt(e.target.value) })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div className="col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">Due Date</label>
              <input type="date" value={form.due_date} onChange={(e) => setForm({ ...form, due_date: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
            </div>
            <div className="col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">Notes</label>
              <input value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" placeholder="Optional notes" />
            </div>
          </div>

          <div className="border border-slate-200 rounded-xl p-4 mb-5">
            <h3 className="text-sm font-semibold text-slate-700 mb-3">Charge Heads</h3>
            <div className="flex flex-wrap gap-2 mb-4">
              {chargeHeads.map((ch) => (
                <button key={ch.id} type="button" onClick={() => addChargeHead(ch)}
                  disabled={!!form.items.find(i => i.charge_head_id === ch.id)}
                  className="px-2.5 py-1 text-xs border border-dashed border-blue-400 text-blue-600 rounded-lg hover:bg-blue-50 disabled:opacity-40 disabled:cursor-not-allowed">
                  + {ch.name}
                </button>
              ))}
            </div>

            {form.items.length === 0 ? (
              <p className="text-sm text-slate-400 italic">Click charge heads above to add them to this template.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-xs text-slate-500 border-b border-slate-100">
                      <th className="text-left py-2 font-medium">Charge Head</th>
                      <th className="text-left py-2 font-medium">Type</th>
                      <th className="text-left py-2 font-medium">Rate (₹)</th>
                      <th className="py-2"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {form.items.map((item, idx) => (
                      <tr key={idx} className="border-b border-slate-50">
                        <td className="py-2 font-medium">{getChargeHeadName(item.charge_head_id)}</td>
                        <td className="py-2">
                          <select value={item.charge_type} onChange={(e) => updateItem(idx, 'charge_type', e.target.value)}
                            className="border border-slate-300 rounded px-2 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500">
                            {[['fixed', 'Fixed'], ['area_based', 'Area Based'], ['quantity_based', 'Qty Based'], ['one_time', 'One-Time'], ['recurring', 'Recurring']].map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                          </select>
                        </td>
                        <td className="py-2">
                          <input type="number" value={item.amount} onChange={(e) => updateItem(idx, 'amount', parseFloat(e.target.value))} step="0.01"
                            className="border border-slate-300 rounded px-2 py-1 text-sm w-24 focus:outline-none focus:ring-1 focus:ring-blue-500" />
                        </td>
                        <td className="py-2">
                          <button type="button" onClick={() => removeItem(idx)} className="text-red-400 hover:text-red-600 text-xs">Remove</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="flex justify-end gap-3">
            <button type="button" onClick={() => setModal({ open: false, template: null })}
              className="px-4 py-2 border border-slate-300 rounded-lg text-sm text-slate-600">Cancel</button>
            <button type="submit" disabled={saving}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium disabled:opacity-60">
              {saving ? 'Saving...' : 'Save Template'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
