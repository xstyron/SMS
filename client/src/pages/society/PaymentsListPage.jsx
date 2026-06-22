import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import PageHeader from '../../components/common/PageHeader';
import { Spinner, Badge } from '../../components/common/UIComponents';
import { Eye, XCircle } from 'lucide-react';
import toast from 'react-hot-toast';

const formatINR = (amt) => `₹${(parseFloat(amt) || 0).toLocaleString('en-IN')}`;

export default function PaymentsListPage() {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({});
  const navigate = useNavigate();

  const fetchPayments = async () => {
    setLoading(true);
    try {
      const r = await api.get('/society/payments', { params: { page, limit: 20 } });
      setPayments(r.data.data);
      setPagination(r.data.pagination);
    } finally { setLoading(false); }
  };

  useEffect(() => { fetchPayments(); }, [page]);

  const cancelPayment = async (id) => {
    if (!confirm('Cancel this payment? This will reverse the ledger entry.')) return;
    try { await api.patch(`/society/payments/${id}/cancel`); toast.success('Payment cancelled'); fetchPayments(); }
    catch (err) { toast.error(err.response?.data?.message || 'Failed to cancel'); }
  };

  return (
    <div>
      <PageHeader title="Receipts / Payments" subtitle={`${pagination?.total || 0} total payments`} />

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm">
        {loading ? <Spinner /> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wide border-b border-slate-200">
                  {['Receipt #', 'Date', 'Flat', 'Member', 'Amount', 'Mode', 'Reference', 'Status', 'Actions'].map(h => (
                    <th key={h} className="text-left px-4 py-3 font-medium whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {payments.length === 0 ? (
                  <tr><td colSpan={9} className="py-12 text-center text-slate-400">No payments recorded</td></tr>
                ) : payments.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-mono text-xs">{p.receipt_number}</td>
                    <td className="px-4 py-3 text-slate-600 whitespace-nowrap">{new Date(p.payment_date).toLocaleDateString('en-IN')}</td>
                    <td className="px-4 py-3 font-medium text-slate-800">{p.flat?.flat_number}</td>
                    <td className="px-4 py-3 text-slate-600">{p.member?.name || '—'}</td>
                    <td className="px-4 py-3 font-bold text-green-600">{formatINR(p.amount)}</td>
                    <td className="px-4 py-3"><Badge status={p.payment_mode} /></td>
                    <td className="px-4 py-3 text-slate-500 font-mono text-xs">{p.reference_number || '—'}</td>
                    <td className="px-4 py-3"><Badge status={p.status} /></td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1">
                        <button onClick={() => navigate(`/admin/payments/${p.id}/receipt`)} className="p-1.5 rounded hover:bg-blue-50 text-blue-600"><Eye size={14} /></button>
                        {p.status === 'active' && (
                          <button onClick={() => cancelPayment(p.id)} className="p-1.5 rounded hover:bg-red-50 text-red-500" title="Cancel"><XCircle size={14} /></button>
                        )}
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
    </div>
  );
}
