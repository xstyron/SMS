import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../../services/api';
import PageHeader from '../../components/common/PageHeader';
import { Spinner } from '../../components/common/UIComponents';
import { ArrowLeft, Printer, Plus } from 'lucide-react';
import { useSelector } from 'react-redux';
import toast from 'react-hot-toast';

const formatINR = (amt) => `₹${(parseFloat(amt) || 0).toLocaleString('en-IN')}`;
const ENTRY_TYPES = { opening_balance: 'Opening Balance', bill: 'Bill', payment: 'Payment Received', late_fee: 'Late Fee', adjustment: 'Adjustment', credit_note: 'Credit Note' };

export default function LedgerPage() {
  const { flatId } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [addModal, setAddModal] = useState(false);
  const [entry, setEntry] = useState({ entry_date: new Date().toISOString().split('T')[0], entry_type: 'adjustment', description: '', debit_amount: 0, credit_amount: 0 });
  const navigate = useNavigate();
  const { user } = useSelector(s => s.auth);

  const fetchLedger = async () => {
    setLoading(true);
    try { const r = await api.get(`/society/ledger/${flatId}`); setData(r.data.data); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchLedger(); }, [flatId]);

  const addEntry = async (e) => {
    e.preventDefault();
    try {
      await api.post('/society/ledger/manual-entry', { flat_id: parseInt(flatId), ...entry });
      toast.success('Entry added');
      setAddModal(false);
      fetchLedger();
    } catch (err) { toast.error(err.response?.data?.message || 'Failed to add entry'); }
  };

  if (loading) return <Spinner />;
  if (!data) return <div className="p-6 text-slate-500">Ledger not found</div>;

  const { flat, entries, summary } = data;

  return (
    <div>
      <PageHeader
        title={`Ledger — ${flat?.flat_number}`}
        subtitle={`${flat?.wing?.name || ''} · ${flat?.flat_type || ''} · ${flat?.area_sqft || 0} sqft`}
        actions={
          <div className="flex gap-2">
            <button onClick={() => navigate('/admin/flats')} className="flex items-center gap-2 px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-600 hover:bg-slate-50">
              <ArrowLeft size={16} /> Back
            </button>
            {user?.role === 'society_admin' && (
              <button onClick={() => setAddModal(true)} className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700">
                <Plus size={16} /> Add Entry
              </button>
            )}
            <button onClick={() => window.print()} className="flex items-center gap-2 px-4 py-2 bg-slate-700 text-white rounded-lg text-sm font-medium hover:bg-slate-800">
              <Printer size={14} /> Print
            </button>
          </div>
        }
      />

      {/* Summary Cards */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        <div className="bg-red-50 border border-red-100 rounded-xl p-4 text-center">
          <p className="text-xs text-slate-500 mb-0.5">Total Debits</p>
          <p className="text-xl font-bold text-red-600">{formatINR(summary?.totalDebit)}</p>
        </div>
        <div className="bg-green-50 border border-green-100 rounded-xl p-4 text-center">
          <p className="text-xs text-slate-500 mb-0.5">Total Credits</p>
          <p className="text-xl font-bold text-green-600">{formatINR(summary?.totalCredit)}</p>
        </div>
        <div className={`${summary?.closingBalance > 0 ? 'bg-orange-50 border-orange-100' : 'bg-blue-50 border-blue-100'} border rounded-xl p-4 text-center`}>
          <p className="text-xs text-slate-500 mb-0.5">Balance Due</p>
          <p className={`text-xl font-bold ${summary?.closingBalance > 0 ? 'text-orange-600' : 'text-blue-600'}`}>{formatINR(summary?.closingBalance)}</p>
        </div>
      </div>

      {/* Ledger Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wide border-b border-slate-200">
                <th className="text-left px-4 py-3 font-medium">Date</th>
                <th className="text-left px-4 py-3 font-medium">Type</th>
                <th className="text-left px-4 py-3 font-medium">Description</th>
                <th className="text-right px-4 py-3 font-medium">Debit (₹)</th>
                <th className="text-right px-4 py-3 font-medium">Credit (₹)</th>
                <th className="text-right px-4 py-3 font-medium">Balance (₹)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {entries.length === 0 ? (
                <tr><td colSpan={6} className="py-12 text-center text-slate-400">No ledger entries found</td></tr>
              ) : entries.map((e) => (
                <tr key={e.id} className={`hover:bg-slate-50 ${e.entry_type === 'payment' ? 'bg-green-50/40' : ''}`}>
                  <td className="px-4 py-3 text-slate-600 whitespace-nowrap">{new Date(e.entry_date).toLocaleDateString('en-IN')}</td>
                  <td className="px-4 py-3">
                    <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                      e.entry_type === 'payment' ? 'bg-green-100 text-green-700' :
                      e.entry_type === 'bill' ? 'bg-blue-100 text-blue-700' :
                      e.entry_type === 'late_fee' ? 'bg-red-100 text-red-700' : 'bg-slate-100 text-slate-600'
                    }`}>
                      {ENTRY_TYPES[e.entry_type] || e.entry_type}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-slate-700">{e.description}</td>
                  <td className="px-4 py-3 text-right font-medium text-red-500">{parseFloat(e.debit_amount) > 0 ? formatINR(e.debit_amount) : '—'}</td>
                  <td className="px-4 py-3 text-right font-medium text-green-600">{parseFloat(e.credit_amount) > 0 ? formatINR(e.credit_amount) : '—'}</td>
                  <td className={`px-4 py-3 text-right font-bold ${parseFloat(e.balance) > 0 ? 'text-red-600' : 'text-green-600'}`}>{formatINR(e.balance)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Entry Modal */}
      {addModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50" onClick={() => setAddModal(false)} />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-md p-6">
            <h2 className="text-lg font-semibold mb-4">Add Manual Ledger Entry</h2>
            <form onSubmit={addEntry} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Date</label>
                <input type="date" value={entry.entry_date} onChange={(e) => setEntry({ ...entry, entry_date: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Entry Type</label>
                <select value={entry.entry_type} onChange={(e) => setEntry({ ...entry, entry_type: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                  {Object.entries(ENTRY_TYPES).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Description</label>
                <input value={entry.description} onChange={(e) => setEntry({ ...entry, description: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Debit Amount (₹)</label>
                  <input type="number" value={entry.debit_amount} onChange={(e) => setEntry({ ...entry, debit_amount: parseFloat(e.target.value) || 0 })} step="0.01"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Credit Amount (₹)</label>
                  <input type="number" value={entry.credit_amount} onChange={(e) => setEntry({ ...entry, credit_amount: parseFloat(e.target.value) || 0 })} step="0.01"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
              </div>
              <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
                <button type="button" onClick={() => setAddModal(false)} className="px-4 py-2 border border-slate-300 rounded-lg text-sm text-slate-600">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium">Save Entry</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
