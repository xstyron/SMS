import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';
import StatCard from '../../components/common/StatCard';
import PageHeader from '../../components/common/PageHeader';
import { Spinner, Badge } from '../../components/common/UIComponents';
import { Home, Users, IndianRupee, AlertCircle, TrendingUp, CheckCircle, Clock, FileText } from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from 'recharts';

const formatINR = (amt) => `₹${(amt || 0).toLocaleString('en-IN')}`;

export default function SocietyDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    api.get('/society/dashboard').then(r => setData(r.data.data)).finally(() => setLoading(false));
  }, []);

  if (loading) return <Spinner />;

  const chartData = data ? [
    { name: 'Paid', value: data.billing?.paidCount || 0, color: '#22c55e' },
    { name: 'Partial', value: data.billing?.partialCount || 0, color: '#3b82f6' },
    { name: 'Unpaid', value: data.billing?.unpaidCount || 0, color: '#ef4444' },
  ] : [];

  return (
    <div>
      <PageHeader title="Society Dashboard"
        subtitle={`${new Date().toLocaleString('en-IN', { month: 'long', year: 'numeric' })} Overview`}
      />

      {/* Stats Row 1 */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard icon={Home} label="Total Flats" value={data?.totalFlats || 0} color="blue"
          sub={`${data?.occupiedFlats || 0} occupied`} />
        <StatCard icon={Users} label="Members" value={data?.totalMembers || 0} color="green" />
        <StatCard icon={AlertCircle} label="Overdue Bills" value={data?.overdueCount || 0} color="red" />
        <StatCard icon={IndianRupee} label="This Month Billed" value={formatINR(data?.billing?.totalBilled)} color="purple" />
      </div>

      {/* Stats Row 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-6">
        <div className="lg:col-span-2 grid grid-cols-2 gap-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
            <div className="flex items-center gap-2 mb-1">
              <div className="w-8 h-8 bg-green-50 rounded-lg flex items-center justify-center">
                <TrendingUp size={16} className="text-green-600" />
              </div>
            </div>
            <p className="text-xs text-slate-500 mb-0.5">Amount Collected</p>
            <p className="text-2xl font-bold text-green-600">{formatINR(data?.billing?.totalCollected)}</p>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
            <div className="flex items-center gap-2 mb-1">
              <div className="w-8 h-8 bg-red-50 rounded-lg flex items-center justify-center">
                <Clock size={16} className="text-red-500" />
              </div>
            </div>
            <p className="text-xs text-slate-500 mb-0.5">Outstanding Amount</p>
            <p className="text-2xl font-bold text-red-500">{formatINR(data?.billing?.totalOutstanding)}</p>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
            <p className="text-xs text-slate-500 mb-0.5">Bills Fully Paid</p>
            <p className="text-2xl font-bold text-slate-800">{data?.billing?.paidCount || 0}</p>
          </div>
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
            <p className="text-xs text-slate-500 mb-0.5">Pending Bills</p>
            <p className="text-2xl font-bold text-orange-500">{(data?.billing?.unpaidCount || 0) + (data?.billing?.partialCount || 0)}</p>
          </div>
        </div>

        {/* Pie Chart */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
          <h3 className="text-sm font-semibold text-slate-700 mb-3">Bill Status (This Month)</h3>
          {chartData.every(d => d.value === 0) ? (
            <div className="flex items-center justify-center h-32 text-slate-400 text-sm">No bills this month</div>
          ) : (
            <ResponsiveContainer width="100%" height={160}>
              <PieChart>
                <Pie data={chartData} cx="50%" cy="50%" innerRadius={40} outerRadius={65} dataKey="value" paddingAngle={3}>
                  {chartData.map((entry) => <Cell key={entry.name} fill={entry.color} />)}
                </Pie>
                <Tooltip formatter={(val, name) => [val, name]} />
                <Legend iconSize={10} iconType="circle" />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Recent Payments */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm">
        <div className="flex items-center justify-between p-5 border-b border-slate-100">
          <h2 className="font-semibold text-slate-800">Recent Payments</h2>
          <button onClick={() => navigate('/admin/payments')} className="text-sm text-blue-600 hover:underline">View All</button>
        </div>
        <div className="divide-y divide-slate-50">
          {!data?.recentPayments?.length ? (
            <p className="text-center text-slate-400 text-sm py-8">No payments recorded yet</p>
          ) : data.recentPayments.map((p) => (
            <div key={p.id} className="flex items-center justify-between px-5 py-3">
              <div>
                <p className="text-sm font-medium text-slate-800">{p.member?.name || '—'}</p>
                <p className="text-xs text-slate-400">
                  {p.flat?.flat_number} · {new Date(p.payment_date).toLocaleDateString('en-IN')} · {p.payment_mode}
                </p>
              </div>
              <div className="text-right">
                <p className="text-sm font-bold text-green-600">{formatINR(p.amount)}</p>
                <p className="text-xs text-slate-400">{p.receipt_number}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
