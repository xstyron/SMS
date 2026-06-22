import { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import toast from 'react-hot-toast';
import PageHeader from '../../components/common/PageHeader';
import { Spinner, Badge } from '../../components/common/UIComponents';
import {
  Eye, Mail, CheckCircle, XCircle, Clock,
  RefreshCw, Send, ChevronLeft, ChevronRight
} from 'lucide-react';

const MONTHS = ['', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const formatINR = (amt) => `₹${(parseFloat(amt) || 0).toLocaleString('en-IN')}`;

// Small pill for email send status
function EmailPill({ status }) {
  if (!status) return <span className="text-slate-300 text-xs">—</span>;
  if (status === 'sent')    return <span className="inline-flex items-center gap-1 text-[11px] text-green-700"><CheckCircle size={10} /> Sent</span>;
  if (status === 'failed')  return <span className="inline-flex items-center gap-1 text-[11px] text-red-600"><XCircle size={10} /> Failed</span>;
  if (status === 'pending') return <span className="inline-flex items-center gap-1 text-[11px] text-amber-600"><Clock size={10} /> Pending</span>;
  return null;
}

export default function BillsListPage() {
  const [bills, setBills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({});
  const [filters, setFilters] = useState({ status: '', billing_month: '', billing_year: '' });
  const [selectedBills, setSelectedBills] = useState([]);
  const [sendingEmail, setSendingEmail] = useState(false);
  const [emailStatuses, setEmailStatuses] = useState({}); // billId -> 'sent'|'failed'|'pending'|null
  const navigate = useNavigate();

  const fetchBills = async () => {
    setLoading(true);
    try {
      const r = await api.get('/society/bills', { params: { ...filters, page, limit: 25 } });
      const fetchedBills = r.data.data || [];
      setBills(fetchedBills);
      setPagination(r.data.pagination || r.data.meta || {});
      // Fetch email status for all bill IDs in background
      fetchEmailStatuses(fetchedBills.map(b => b.id));
    } finally {
      setLoading(false);
    }
  };

  // Fetch email send status for multiple bills concurrently
  const fetchEmailStatuses = async (billIds) => {
    if (!billIds.length) return;
    const results = await Promise.allSettled(
      billIds.map(id => api.get(`/society/email/bill-status/${id}`))
    );
    const map = {};
    results.forEach((r, i) => {
      if (r.status === 'fulfilled') {
        map[billIds[i]] = r.value.data.data?.status || null;
      }
    });
    setEmailStatuses(map);
  };

  useEffect(() => { fetchBills(); }, [filters, page]);

  const toggleSelectAll = (e) => {
    setSelectedBills(e.target.checked ? bills.map(b => b.id) : []);
  };

  const toggleSelectRow = (id) => {
    setSelectedBills(prev =>
      prev.includes(id) ? prev.filter(bid => bid !== id) : [...prev, id]
    );
  };

  const handleSendToSelected = async () => {
    if (selectedBills.length === 0) return;
    const count = selectedBills.length;
    if (!window.confirm(`Send / resend emails for ${count} selected bill(s)?`)) return;

    setSendingEmail(true);
    try {
      const { data } = await api.post('/society/email/resend', { bill_ids: selectedBills });
      toast.success(data.message || `${count} email(s) queued for sending. Check Email Logs.`);
      setSelectedBills([]);
      // Re-fetch statuses after a short delay
      setTimeout(() => fetchEmailStatuses(bills.map(b => b.id)), 1500);
    } catch {
      toast.error('Failed to trigger emails.');
    } finally {
      setSendingEmail(false);
    }
  };

  const handleResendSingle = async (billId, e) => {
    e.stopPropagation();
    setSendingEmail(true);
    try {
      await api.post('/society/email/resend', { bill_ids: [billId] });
      toast.success('Email queued for resend');
      setTimeout(() => fetchEmailStatuses(bills.map(b => b.id)), 1500);
    } catch {
      toast.error('Failed to resend email');
    } finally {
      setSendingEmail(false);
    }
  };

  const totalPages = pagination?.totalPages || pagination?.pages || 1;
  const total = pagination?.total || 0;

  return (
    <div>
      <PageHeader title="Bills" subtitle={`${total} total bills`} />

      {/* Filters & Bulk Action Bar */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm mb-4 p-4 flex flex-wrap justify-between items-center gap-3">
        <div className="flex flex-wrap gap-3">
          <select
            value={filters.status}
            onChange={e => { setFilters(f => ({ ...f, status: e.target.value })); setPage(1); }}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="">All Statuses</option>
            {['draft', 'published', 'paid', 'partially_paid', 'overdue'].map(s => (
              <option key={s} value={s}>{s.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())}</option>
            ))}
          </select>

          <select
            value={filters.billing_month}
            onChange={e => { setFilters(f => ({ ...f, billing_month: e.target.value })); setPage(1); }}
            className="px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="">All Months</option>
            {MONTHS.map((m, i) => i > 0 && <option key={i} value={i}>{m}</option>)}
          </select>

          <input
            type="number"
            value={filters.billing_year}
            onChange={e => { setFilters(f => ({ ...f, billing_year: e.target.value })); setPage(1); }}
            placeholder="Year"
            className="w-24 px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <div className="flex items-center gap-2">
          {selectedBills.length > 0 && (
            <button
              onClick={handleSendToSelected}
              disabled={sendingEmail}
              className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 disabled:opacity-50 transition-colors"
            >
              {sendingEmail
                ? <><RefreshCw size={14} className="animate-spin" /> Sending…</>
                : <><Mail size={14} /> Send Email ({selectedBills.length})</>}
            </button>
          )}
        </div>
      </div>

      {/* Bills Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm">
        {loading ? <Spinner /> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wide border-b border-slate-200">
                  <th className="px-4 py-3">
                    <input
                      type="checkbox"
                      onChange={toggleSelectAll}
                      checked={bills.length > 0 && selectedBills.length === bills.length}
                      className="rounded"
                    />
                  </th>
                  {['Bill #', 'Flat', 'Member', 'Period', 'Total', 'Paid', 'Outstanding', 'Status', 'Email', ''].map(h => (
                    <th key={h} className="text-left px-4 py-3 font-medium whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {bills.length === 0 ? (
                  <tr>
                    <td colSpan={11} className="py-12 text-center text-slate-400">
                      <Mail size={32} className="mx-auto mb-2 text-slate-300" />
                      No bills found
                    </td>
                  </tr>
                ) : bills.map(b => {
                  const emailStatus = emailStatuses[b.id];
                  return (
                    <tr key={b.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-4 py-3">
                        <input
                          type="checkbox"
                          onChange={() => toggleSelectRow(b.id)}
                          checked={selectedBills.includes(b.id)}
                          className="rounded"
                        />
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-slate-600">{b.bill_number}</td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-slate-800">{b.flat?.flat_number}</p>
                        {b.flat?.wing && <p className="text-xs text-slate-400">{b.flat.wing.name}</p>}
                      </td>
                      <td className="px-4 py-3 text-slate-600">{b.member?.name || '—'}</td>
                      <td className="px-4 py-3 text-slate-600 whitespace-nowrap">
                        {MONTHS[b.billing_month]} {b.billing_year}
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-800">{formatINR(b.total_amount)}</td>
                      <td className="px-4 py-3 text-green-600 font-medium">{formatINR(b.amount_paid)}</td>
                      <td className="px-4 py-3 text-red-500 font-medium">{formatINR(b.outstanding_amount)}</td>
                      <td className="px-4 py-3"><Badge status={b.status} /></td>
                      <td className="px-4 py-3">
                        <div className="flex flex-col gap-1">
                          <EmailPill status={emailStatus} />
                          {/* Quick resend if failed or not sent */}
                          {(emailStatus === 'failed' || emailStatus === null) && b.status !== 'draft' && (
                            <button
                              onClick={(e) => handleResendSingle(b.id, e)}
                              disabled={sendingEmail}
                              className="text-[10px] text-indigo-600 hover:underline disabled:opacity-50"
                            >
                              <Send size={9} className="inline mr-0.5" />
                              {emailStatus === null ? 'Send' : 'Retry'}
                            </button>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          onClick={() => navigate(`/admin/bills/${b.id}`)}
                          className="p-1.5 rounded hover:bg-blue-50 text-blue-600"
                          title="View Bill"
                        >
                          <Eye size={14} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {!loading && totalPages > 1 && (
          <div className="flex items-center justify-between px-5 py-3 border-t border-slate-100 bg-slate-50/60">
            <p className="text-sm text-slate-500">Page {page} of {totalPages} · {total} bills</p>
            <div className="flex gap-2">
              <button
                disabled={page <= 1}
                onClick={() => setPage(p => p - 1)}
                className="p-1.5 border border-slate-300 rounded disabled:opacity-40 hover:bg-slate-100"
              >
                <ChevronLeft size={14} />
              </button>
              <button
                disabled={page >= totalPages}
                onClick={() => setPage(p => p + 1)}
                className="p-1.5 border border-slate-300 rounded disabled:opacity-40 hover:bg-slate-100"
              >
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
