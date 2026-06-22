export default function StatCard({ icon: Icon, label, value, sub, color = 'blue', trend }) {
  const colors = {
    blue: 'bg-blue-50 text-blue-600 border-blue-100',
    green: 'bg-emerald-50 text-emerald-600 border-emerald-100',
    orange: 'bg-orange-50 text-orange-600 border-orange-100',
    red: 'bg-rose-50 text-rose-600 border-rose-100',
    purple: 'bg-indigo-50 text-indigo-600 border-indigo-100',
    slate: 'bg-slate-50 text-slate-600 border-slate-200',
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-5 hover:border-slate-300 transition-all duration-200 shadow-sm hover:shadow relative overflow-hidden group">
      <div className="flex items-start justify-between relative z-10">
        <div className="flex-1 pr-4">
          <p className="text-[13px] font-semibold text-slate-500 uppercase tracking-wide mb-1.5">{label}</p>
          <p className="text-2xl font-bold text-slate-800 leading-tight">{value}</p>
          {sub && <p className="text-xs text-slate-400 mt-1.5 font-medium">{sub}</p>}
        </div>
        <div className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 border ${colors[color]}`}>
          <Icon size={22} className="stroke-[2.5px]" />
        </div>
      </div>
      {trend && (
        <div className={`flex items-center gap-1.5 mt-4 text-xs font-semibold px-2 py-1 rounded inline-flex ${trend.positive ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'}`}>
          <span className="text-[10px]">{trend.positive ? '▲' : '▼'}</span>
          <span>{trend.label}</span>
        </div>
      )}
      {/* Decorative background element */}
      <div className={`absolute -right-6 -bottom-6 w-24 h-24 rounded-full opacity-[0.03] transition-transform duration-500 group-hover:scale-150 ${colors[color].split(' ')[0]}`}></div>
    </div>
  );
}
