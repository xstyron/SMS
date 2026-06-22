import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import api from '../../services/api';
import StatCard from '../../components/common/StatCard';
import { Spinner, Badge } from '../../components/common/UIComponents';
import { IndianRupee, FileText, CheckCircle, AlertCircle } from 'lucide-react';

const formatINR = (amt) => `₹${(parseFloat(amt) || 0).toLocaleString('en-IN')}`;
const MONTHS = ['', 'January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export default function MemberDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const { user } = useSelector(s => s.auth);
  const navigate = useNavigate();

  useEffect(() => {
    api.get('/society/member/dashboard').then(r => setData(r.data.data)).finally(() => setLoading(false));
  }, []);

  if (loading) return <Spinner />;

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-xl font-bold text-slate-800">Good {new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 17 ? 'afternoon' : 'evening'}, {user?.name?.split(' ')[0]}!</h1>
        <p className="text-sm text-slate-500 mt-0.5">{data?.flat ? `Flat ${data.flat.flat_number}${data.flat.wing ? ` · ${data.flat.wing.name}` : ''}` : 'Welcome to your resident portal'}</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard icon={FileText} label="Total Bills" value={data?.billSummary?.total || 0} color="blue" />
        <StatCard icon={CheckCircle} label="Paid Bills" value={data?.billSummary?.paid || 0} color="green" />
        <StatCard icon={AlertCircle} label="Pending Bills" value={data?.billSummary?.pending || 0} color="orange" />
        <StatCard icon={IndianRupee} label="Outstanding" value={formatINR(data?.billSummary?.outstanding)} color="red" />
      </div>

      {/* Recent Bills */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm mb-6">
        <div className="flex items-center justify-between p-5 border-b border-slate-100">
          <h2 className="font-semibold text-slate-800">Recent Bills</h2>
          <button onClick={() => navigate('/member/bills')} className="text-sm text-blue-600 hover:underline">View All</button>
        </div>
        <div className="divide-y divide-slate-50">
          {!data?.recentBills?.length ? (
            <p className="text-center text-sm text-slate-400 py-8">No bills yet</p>
          ) : data.recentBills.map((b) => (
            <div key={b.id} className="flex items-center justify-between px-5 py-3 hover:bg-slate-50 cursor-pointer"
              onClick={() => navigate(`/member/bills/${b.id}`)}>
              <div>
                <p className="text-sm font-medium text-slate-800">{MONTHS[b.billing_month]} {b.billing_year}</p>
                <p className="text-xs text-slate-400">{b.bill_number}</p>
              </div>
              <div className="text-right flex items-center gap-3">
                <div>
                  <p className="text-sm font-bold text-slate-800">{formatINR(b.total_amount)}</p>
                  {parseFloat(b.outstanding_amount) > 0 && (
                    <p className="text-xs text-red-500">Due: {formatINR(b.outstanding_amount)}</p>
                  )}
                </div>
                <Badge status={b.status} />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Notices */}
      {data?.notices?.length > 0 && (
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between p-5 border-b border-slate-100">
            <h2 className="font-semibold text-slate-800">Recent Notices</h2>
            <button onClick={() => navigate('/member/notices')} className="text-sm text-blue-600 hover:underline">View All</button>
          </div>
          <div className="divide-y divide-slate-50">
            {data.notices.slice(0, 3).map((n) => (
              <div key={n.id} className="px-5 py-3">
                <div className="flex items-start gap-2">
                  <Badge status={n.priority} />
                  <div>
                    <p className="text-sm font-medium text-slate-800">{n.title}</p>
                    <p className="text-xs text-slate-500 mt-0.5 line-clamp-1">{n.content}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
