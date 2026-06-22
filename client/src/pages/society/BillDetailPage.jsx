import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../../services/api';
import { Spinner, Badge } from '../../components/common/UIComponents';
import { ArrowLeft, Printer, IndianRupee } from 'lucide-react';
import { useSelector } from 'react-redux';
import PrintLayout from '../../components/society/PrintLayout';

const formatINR = (amt) => `₹${(parseFloat(amt) || 0).toLocaleString('en-IN')}`;
const MONTHS = ['', 'January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export default function BillDetailPage() {
  const { id } = useParams();
  const [bill, setBill] = useState(null);
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const { user } = useSelector(s => s.auth);
  useEffect(() => {
    Promise.all([
      api.get(`/society/bills/${id}`),
      api.get('/society/settings/print').catch(() => ({ data: { data: {} } }))
    ])
    .then(([billRes, printRes]) => {
      setBill(billRes.data.data);
      setSettings(printRes.data.data);
    })
    .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <Spinner />;
  if (!bill) return <div className="p-6 text-slate-500">Bill not found</div>;

  const backPath = user?.role === 'member' ? '/member/bills' : '/admin/bills';

  return (
    <div>
      {/* Action bar */}
      <div className="flex items-center justify-between mb-6 no-print">
        <button onClick={() => navigate(backPath)} className="flex items-center gap-2 px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-600 hover:bg-slate-50">
          <ArrowLeft size={16} /> Back
        </button>
        <div className="flex items-center gap-2">
          <Badge status={bill.status} />
          {user?.role === 'society_admin' && bill.status === 'published' && (
            <button onClick={() => navigate('/admin/payments/new', { state: { bill_id: bill.id, flat_id: bill.flat_id, member_id: bill.member_id } })}
              className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg text-sm font-medium hover:bg-green-700">
              <IndianRupee size={14} /> Record Payment
            </button>
          )}
          <button onClick={() => window.print()}
            className="flex items-center gap-2 px-4 py-2 bg-slate-800 text-white rounded-lg text-sm font-medium hover:bg-slate-700 shadow-sm focus:ring-2 focus:ring-slate-400">
            <Printer size={16} /> Print Bill
          </button>
        </div>
      </div>

      {/* Print-ready Bill */}
      <div id="bill-print" className="print:block rounded-none sm:rounded-xl shadow-none sm:shadow-lg max-w-[210mm] mx-auto overflow-hidden">
        <PrintLayout society={bill.flat?.society} settings={settings} title={settings?.invoice_title || 'MAINTENANCE INVOICE'}>
          {/* Bill Info Grid */}
          <div className="grid grid-cols-2 gap-8 mb-8">
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-widest mb-2 border-b border-slate-200 pb-1">Billed To</p>
              <p className="font-bold text-slate-800 text-lg">{bill.member?.name || bill.flat?.flat_number}</p>
              <p className="text-slate-700 mt-1">Flat: {bill.flat?.flat_number}</p>
              {bill.flat?.wing && <p className="text-slate-700 mt-0.5">{bill.flat.wing.name}</p>}
              {bill.member?.mobile && <p className="text-slate-600 mt-0.5">Mobile: {bill.member.mobile}</p>}
            </div>
            <div className="text-right">
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-widest mb-2 border-b border-slate-200 pb-1">Invoice Details</p>
              <table className="w-full text-sm text-right mt-2">
                <tbody>
                  <tr><td className="text-slate-600 py-1">Invoice No:</td><td className="font-mono font-bold text-slate-800 py-1">{bill.bill_number}</td></tr>
                  <tr><td className="text-slate-600 py-1">Period:</td><td className="font-medium text-slate-800 py-1">{MONTHS[bill.billing_month]} {bill.billing_year}</td></tr>
                  <tr><td className="text-slate-600 py-1">Bill Date:</td><td className="font-medium text-slate-800 py-1">{bill.bill_date ? new Date(bill.bill_date).toLocaleDateString('en-IN') : '—'}</td></tr>
                  <tr><td className="text-slate-600 py-1">Due Date:</td><td className="font-bold text-red-600 py-1">{bill.due_date ? new Date(bill.due_date).toLocaleDateString('en-IN') : '—'}</td></tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Charge Breakdown */}
          <table className="w-full text-sm mb-8 border border-slate-200">
            <thead>
              <tr className="bg-slate-100 text-slate-700">
                <th className="text-left py-3 px-4 font-bold border-b border-slate-300">Description</th>
                <th className="text-right py-3 px-4 font-bold border-b border-slate-300">Qty</th>
                <th className="text-right py-3 px-4 font-bold border-b border-slate-300">Rate</th>
                <th className="text-right py-3 px-4 font-bold border-b border-slate-300">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {bill.items?.sort((a, b) => a.display_order - b.display_order).map((item, i) => (
                <tr key={i}>
                  <td className="py-3 px-4 text-slate-800">{item.charge_head_name}</td>
                  <td className="py-3 px-4 text-right text-slate-600">{parseFloat(item.quantity).toLocaleString('en-IN')}</td>
                  <td className="py-3 px-4 text-right text-slate-600">₹{parseFloat(item.rate).toLocaleString('en-IN')}</td>
                  <td className="py-3 px-4 text-right font-medium text-slate-800">{formatINR(item.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Totals Section */}
          <div className="flex justify-end mb-12">
            <div className="w-full sm:w-1/2">
              <div className="border-t-2 border-slate-800 pt-4 space-y-2">
                {[
                  ['Previous Balance', bill.previous_balance, parseFloat(bill.previous_balance) > 0 ? 'text-red-500 font-bold' : 'text-slate-800 font-medium'],
                  ['Current Charges', bill.current_charges, 'text-slate-800 font-medium'],
                  parseFloat(bill.late_fee) > 0 && ['Late Fee', bill.late_fee, 'text-red-500 font-bold'],
                ].filter(Boolean).map(([label, value, cls]) => (
                  <div key={label} className="flex justify-between text-sm py-1">
                    <span className="text-slate-600">{label}</span>
                    <span className={cls}>{formatINR(value)}</span>
                  </div>
                ))}
                
                <div className="flex justify-between items-center py-4 border-t-2 border-slate-800 mt-2">
                  <span className="font-bold text-slate-900 uppercase tracking-widest">Total Payable</span>
                  <span className="text-2xl font-black text-slate-900">{formatINR(bill.total_amount)}</span>
                </div>
                
                <div className="flex justify-between text-sm py-2">
                  <span className="text-slate-500">Amount Paid</span>
                  <span className="font-bold text-green-600">{formatINR(bill.amount_paid)}</span>
                </div>
                
                {parseFloat(bill.outstanding_amount) > 0 && (
                  <div className="flex justify-between items-center py-2 border-t border-red-200 bg-red-50/50 px-2 rounded -mx-2">
                    <span className="font-bold text-red-600 uppercase tracking-wider text-xs">Outstanding</span>
                    <span className="text-lg font-bold text-red-600">{formatINR(bill.outstanding_amount)}</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {bill.notes && (
            <div className="mb-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg text-sm text-yellow-800">
              <span className="font-bold">Note:</span> {bill.notes}
            </div>
          )}
        </PrintLayout>
      </div>
    </div>
  );
}
