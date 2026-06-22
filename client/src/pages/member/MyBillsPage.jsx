import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import { Spinner, Badge } from '../../components/common/UIComponents';
import PageHeader from '../../components/common/PageHeader';
import { Eye } from 'lucide-react';

const MONTHS = ['', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const formatINR = (amt) => `₹${(parseFloat(amt) || 0).toLocaleString('en-IN')}`;

export default function MyBillsPage() {
  const [bills, setBills] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    api.get('/society/member/bills').then(r => setBills(r.data.data)).finally(() => setLoading(false));
  }, []);

  return (
    <div>
      <PageHeader title="My Bills" subtitle="All maintenance bills for your flat" />
      {loading ? <Spinner /> : (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wide border-b">
                  {['Bill #', 'Period', 'Total', 'Paid', 'Outstanding', 'Due Date', 'Status', ''].map(h => <th key={h} className="text-left px-4 py-3 font-medium whitespace-nowrap">{h}</th>)}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {bills.length === 0 ? <tr><td colSpan={8} className="py-12 text-center text-slate-400">No bills found</td></tr>
                  : bills.map(b => (
                    <tr key={b.id} className="hover:bg-slate-50 cursor-pointer" onClick={() => navigate(`/member/bills/${b.id}`)}>
                      <td className="px-4 py-3 font-mono text-xs">{b.bill_number}</td>
                      <td className="px-4 py-3">{MONTHS[b.billing_month]} {b.billing_year}</td>
                      <td className="px-4 py-3 font-medium">{formatINR(b.total_amount)}</td>
                      <td className="px-4 py-3 text-green-600">{formatINR(b.amount_paid)}</td>
                      <td className="px-4 py-3 text-red-500 font-medium">{formatINR(b.outstanding_amount)}</td>
                      <td className="px-4 py-3 text-slate-500">{b.due_date ? new Date(b.due_date).toLocaleDateString('en-IN') : '—'}</td>
                      <td className="px-4 py-3"><Badge status={b.status} /></td>
                      <td className="px-4 py-3"><Eye size={14} className="text-blue-500" /></td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
