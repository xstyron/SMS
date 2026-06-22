import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../../services/api';
import { Spinner } from '../../components/common/UIComponents';
import { ArrowLeft, Printer, CheckCircle } from 'lucide-react';
import { useSelector } from 'react-redux';
import PrintLayout from '../../components/society/PrintLayout';

const formatINR = (amt) => `₹${(parseFloat(amt) || 0).toLocaleString('en-IN')}`;

export default function ReceiptPage() {
  const { id } = useParams();
  const [payment, setPayment] = useState(null);
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const { user } = useSelector(s => s.auth);

  useEffect(() => {
    Promise.all([
      api.get(`/society/payments/${id}`),
      api.get('/society/settings/print').catch(() => ({ data: { data: {} } }))
    ])
    .then(([payRes, printRes]) => {
      setPayment(payRes.data.data);
      setSettings(printRes.data.data);
    })
    .finally(() => setLoading(false));
  }, [id]);

  if (loading) return <Spinner />;
  if (!payment) return <div className="p-6 text-slate-500">Payment not found</div>;

  const modeLabels = { cash: 'Cash', cheque: 'Cheque', upi: 'UPI', bank_transfer: 'Bank Transfer', other: 'Other' };
  const backPath = user?.role === 'member' ? '/member/ledger' : '/admin/payments';

  return (
    <div>
      <div className="flex items-center justify-between mb-6 no-print">
        <button onClick={() => navigate(backPath)} className="flex items-center gap-2 px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-600 hover:bg-slate-50">
          <ArrowLeft size={16} /> Back
        </button>
        <button onClick={() => window.print()} className="flex items-center gap-2 px-4 py-2 bg-slate-800 text-white rounded-lg text-sm font-medium hover:bg-slate-700 shadow-sm focus:ring-2 focus:ring-slate-400">
          <Printer size={16} /> Print Receipt
        </button>
      </div>

      <div id="receipt-print" className="print:block rounded-none sm:rounded-xl shadow-none sm:shadow-lg max-w-[210mm] mx-auto overflow-hidden">
        <PrintLayout 
          society={payment.flat?.society} 
          settings={settings} 
          title={settings?.receipt_title || 'PAYMENT RECEIPT'}
          headerWidget={
            <div className="absolute top-12 left-12 w-16 h-16 bg-green-100 rounded-full flex items-center justify-center print:border print:border-green-300">
              <CheckCircle size={32} className="text-green-600" />
            </div>
          }
        >
          {/* Receipt grid wrapper */}
          <div className="grid grid-cols-2 gap-8 mb-8">
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-widest mb-2 border-b border-slate-200 pb-1">Received From</p>
              <p className="font-bold text-slate-800 text-lg">{payment.member?.name || payment.flat?.flat_number}</p>
              <p className="text-slate-700 mt-1">Flat: {payment.flat?.flat_number}</p>
              {payment.flat?.wing && <p className="text-slate-700 mt-0.5">{payment.flat.wing.name}</p>}
            </div>
            
            <div className="text-right">
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-widest mb-2 border-b border-slate-200 pb-1">Receipt Details</p>
              <table className="w-full text-sm text-right mt-2">
                <tbody>
                  <tr><td className="text-slate-600 py-1">Receipt No:</td><td className="font-mono font-bold text-slate-800 py-1">{payment.receipt_number}</td></tr>
                  <tr><td className="text-slate-600 py-1">Payment Date:</td><td className="font-medium text-slate-800 py-1">{new Date(payment.payment_date).toLocaleDateString('en-IN')}</td></tr>
                  <tr><td className="text-slate-600 py-1">Payment Mode:</td><td className="font-medium text-slate-800 py-1">{modeLabels[payment.payment_mode]}</td></tr>
                  {payment.reference_number && (
                    <tr><td className="text-slate-600 py-1">Reference No:</td><td className="font-mono text-slate-800 py-1">{payment.reference_number}</td></tr>
                  )}
                  {payment.bank_name && (
                    <tr><td className="text-slate-600 py-1">Bank:</td><td className="font-medium text-slate-800 py-1">{payment.bank_name}</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Amount Box */}
          <div className="flex justify-center mb-8">
            <div className="bg-green-50/50 border-2 border-green-200 rounded-xl px-12 py-6 text-center shadow-inner">
              <p className="text-sm text-green-700 font-bold uppercase tracking-widest mb-2">Amount Received</p>
              <p className="text-5xl font-black text-green-700">{formatINR(payment.amount)}</p>
            </div>
          </div>

          {payment.bill && (
            <div className="grid grid-cols-2 gap-6 max-w-xl mx-auto mb-8 border-t border-slate-200 pt-8">
              <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 text-center">
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">Against Bill {payment.bill.bill_number}</p>
                <p className="font-bold text-slate-800 text-lg">{formatINR(payment.bill.total_amount)}</p>
              </div>
              <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-center">
                <p className="text-xs font-semibold text-red-500 uppercase tracking-wider mb-1">Remaining Outstanding</p>
                <p className="font-bold text-red-600 text-lg">{formatINR(payment.bill.outstanding_amount)}</p>
              </div>
            </div>
          )}

          {payment.notes && (
            <div className="mb-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg text-sm text-yellow-800">
              <span className="font-bold">Note:</span> {payment.notes}
            </div>
          )}
        </PrintLayout>
      </div>
    </div>
  );
}
