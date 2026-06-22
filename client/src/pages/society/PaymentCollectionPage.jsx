import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import api from '../../services/api';
import PageHeader from '../../components/common/PageHeader';
import { ArrowLeft, Save, IndianRupee } from 'lucide-react';
import toast from 'react-hot-toast';

const formatINR = (amt) => `₹${(parseFloat(amt) || 0).toLocaleString('en-IN')}`;

export default function PaymentCollectionPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const [flats, setFlats] = useState([]);
  const [members, setMembers] = useState([]);
  const [bills, setBills] = useState([]);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    flat_id: location.state?.flat_id || '',
    member_id: location.state?.member_id || '',
    bill_id: location.state?.bill_id || '',
    payment_date: new Date().toISOString().split('T')[0],
    amount: '',
    payment_mode: 'cash',
    reference_number: '',
    bank_name: '',
    notes: '',
  });

  useEffect(() => {
    api.get('/society/flats', { params: { limit: 200 } }).then(r => setFlats(r.data.data));
  }, []);

  useEffect(() => {
    if (form.flat_id) {
      api.get('/society/members', { params: { flat_id: form.flat_id } }).then(r => setMembers(r.data.data));
      api.get('/society/bills', { params: { flat_id: form.flat_id, status: 'published,partially_paid', limit: 50 } }).then(r => setBills(r.data.data));
    } else {
      setMembers([]);
      setBills([]);
    }
  }, [form.flat_id]);

  useEffect(() => {
    if (form.bill_id) {
      const bill = bills.find(b => b.id == form.bill_id);
      if (bill) setForm(f => ({ ...f, amount: parseFloat(bill.outstanding_amount) || '' }));
    }
  }, [form.bill_id]);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.flat_id) { toast.error('Please select a flat'); return; }
    if (!form.amount || parseFloat(form.amount) <= 0) { toast.error('Please enter a valid amount'); return; }
    setSaving(true);
    try {
      const r = await api.post('/society/payments', { ...form, amount: parseFloat(form.amount) });
      toast.success('Payment recorded successfully!');
      navigate(`/admin/payments/${r.data.data.id}/receipt`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to record payment');
    } finally { setSaving(false); }
  };

  const selectedBill = bills.find(b => b.id == form.bill_id);

  return (
    <div>
      <PageHeader title="Record Payment" subtitle="Manually record society maintenance payment"
        actions={
          <button onClick={() => navigate('/admin/payments')} className="flex items-center gap-2 px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-600 hover:bg-slate-50">
            <ArrowLeft size={16} /> Back
          </button>
        }
      />

      <div className="max-w-2xl">
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-4">
            <h3 className="font-semibold text-slate-800 pb-2 border-b border-slate-100">Payment Information</h3>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Flat / Unit *</label>
              <select name="flat_id" value={form.flat_id} onChange={handleChange} required
                className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                <option value="">Select Flat</option>
                {flats.map(f => <option key={f.id} value={f.id}>{f.wing?.name ? `${f.wing.name} - ` : ''}{f.flat_number}</option>)}
              </select>
            </div>

            {members.length > 0 && (
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Member</label>
                <select name="member_id" value={form.member_id} onChange={handleChange}
                  className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                  <option value="">Select Member (optional)</option>
                  {members.map(m => <option key={m.id} value={m.id}>{m.name} - {m.mobile}</option>)}
                </select>
              </div>
            )}

            {bills.length > 0 && (
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Against Bill</label>
                <select name="bill_id" value={form.bill_id} onChange={handleChange}
                  className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                  <option value="">On Account (not linked to specific bill)</option>
                  {bills.map(b => <option key={b.id} value={b.id}>{b.bill_number} — Outstanding: {formatINR(b.outstanding_amount)}</option>)}
                </select>
                {selectedBill && (
                  <p className="mt-1 text-xs text-orange-600">Outstanding amount: {formatINR(selectedBill.outstanding_amount)}</p>
                )}
              </div>
            )}

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Payment Date *</label>
                <input type="date" name="payment_date" value={form.payment_date} onChange={handleChange} required
                  className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Amount (₹) *</label>
                <input type="number" name="amount" value={form.amount} onChange={handleChange} required step="0.01"
                  className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="0.00" />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Payment Mode *</label>
              <div className="grid grid-cols-3 md:grid-cols-5 gap-2">
                {[['cash', 'Cash'], ['cheque', 'Cheque'], ['upi', 'UPI'], ['bank_transfer', 'Bank Transfer'], ['other', 'Other']].map(([v, l]) => (
                  <button key={v} type="button" onClick={() => setForm({ ...form, payment_mode: v })}
                    className={`py-2 px-3 rounded-lg text-sm font-medium border transition-colors ${form.payment_mode === v ? 'bg-blue-600 text-white border-blue-600' : 'border-slate-300 text-slate-600 hover:bg-slate-50'}`}>
                    {l}
                  </button>
                ))}
              </div>
            </div>

            {['cheque', 'upi', 'bank_transfer'].includes(form.payment_mode) && (
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">Reference Number</label>
                  <input type="text" name="reference_number" value={form.reference_number} onChange={handleChange}
                    className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder={form.payment_mode === 'upi' ? 'UPI Ref ID' : 'Cheque/Bank Ref'} />
                </div>
                {form.payment_mode === 'cheque' && (
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1.5">Bank Name</label>
                    <input type="text" name="bank_name" value={form.bank_name} onChange={handleChange}
                      className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                  </div>
                )}
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Notes</label>
              <textarea name="notes" value={form.notes} onChange={handleChange} rows={2}
                className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Optional notes" />
            </div>
          </div>

          <div className="flex justify-end gap-3">
            <button type="button" onClick={() => navigate('/admin/payments')}
              className="px-5 py-2.5 border border-slate-300 rounded-lg text-sm text-slate-600 hover:bg-slate-50">Cancel</button>
            <button type="submit" disabled={saving}
              className="flex items-center gap-2 px-5 py-2.5 bg-green-600 text-white rounded-lg text-sm font-medium hover:bg-green-700 disabled:opacity-60">
              <IndianRupee size={16} /> {saving ? 'Recording...' : 'Record Payment & Print Receipt'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
