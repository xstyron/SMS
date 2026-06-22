import { useEffect, useState } from 'react';
import api from '../../services/api';
import { Spinner } from '../../components/common/UIComponents';
import PageHeader from '../../components/common/PageHeader';
import { Printer } from 'lucide-react';

const formatINR = (amt) => `₹${(parseFloat(amt) || 0).toLocaleString('en-IN')}`;

export default function MyLedgerPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/society/member/ledger').then(r => setData(r.data.data)).finally(() => setLoading(false));
  }, []);

  if (loading) return <Spinner />;

  return (
    <div>
      <PageHeader title="My Ledger" subtitle="Complete account statement for your flat"
        actions={<button onClick={() => window.print()} className="flex items-center gap-2 px-4 py-2 bg-slate-700 text-white rounded-lg text-sm hover:bg-slate-800"><Printer size={14} /> Print</button>}
      />
      {data && (
        <>
          <div className="grid grid-cols-3 gap-4 mb-6">
            <div className="bg-red-50 border border-red-100 rounded-xl p-4 text-center">
              <p className="text-xs text-slate-500">Total Charges</p>
              <p className="text-xl font-bold text-red-600">{formatINR(data.summary?.totalDebit)}</p>
            </div>
            <div className="bg-green-50 border border-green-100 rounded-xl p-4 text-center">
              <p className="text-xs text-slate-500">Total Paid</p>
              <p className="text-xl font-bold text-green-600">{formatINR(data.summary?.totalCredit)}</p>
            </div>
            <div className="bg-orange-50 border border-orange-100 rounded-xl p-4 text-center">
              <p className="text-xs text-slate-500">Balance Due</p>
              <p className="text-xl font-bold text-orange-600">{formatINR(data.summary?.closingBalance)}</p>
            </div>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 border-b text-xs text-slate-500 uppercase">
                  {['Date', 'Description', 'Debit (₹)', 'Credit (₹)', 'Balance (₹)'].map(h => <th key={h} className="text-left px-4 py-3 font-medium">{h}</th>)}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {data.entries?.map(e => (
                  <tr key={e.id} className="hover:bg-slate-50">
                    <td className="px-4 py-2.5 text-slate-500">{new Date(e.entry_date).toLocaleDateString('en-IN')}</td>
                    <td className="px-4 py-2.5 text-slate-700">{e.description}</td>
                    <td className="px-4 py-2.5 text-right text-red-500">{parseFloat(e.debit_amount) > 0 ? formatINR(e.debit_amount) : '—'}</td>
                    <td className="px-4 py-2.5 text-right text-green-600">{parseFloat(e.credit_amount) > 0 ? formatINR(e.credit_amount) : '—'}</td>
                    <td className={`px-4 py-2.5 text-right font-bold ${parseFloat(e.balance) > 0 ? 'text-red-600' : 'text-green-600'}`}>{formatINR(e.balance)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
