import { useState, useEffect, useCallback } from 'react';
import api from '../../services/api';
import toast from 'react-hot-toast';
import { Spinner, Badge } from '../../components/common/UIComponents';
import {
  Mail, Save, RefreshCw, Send, Wifi, WifiOff,
  CheckCircle, XCircle, Clock, Filter, AlertTriangle,
  ArrowUpRight, BarChart3, ChevronLeft, ChevronRight,
} from 'lucide-react';

const MONTHS = ['', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const FULL_MONTHS = ['', 'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'];
const currentYear = new Date().getFullYear();
const YEARS = Array.from({ length: 5 }, (_, i) => currentYear - 2 + i);

// ─── Small Stat Card ─────────────────────────────────────────────────────────
function StatCard({ icon: Icon, label, value, color }) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 p-4 flex items-center gap-4 shadow-sm">
      <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${color}`}>
        <Icon size={20} />
      </div>
      <div>
        <p className="text-xs text-slate-500 font-medium">{label}</p>
        <p className="text-2xl font-bold text-slate-800">{value}</p>
      </div>
    </div>
  );
}

// ─── Status badge ─────────────────────────────────────────────────────────────
function EmailStatusBadge({ status }) {
  if (status === 'sent')    return <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-700"><CheckCircle size={11} /> Sent</span>;
  if (status === 'failed')  return <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-700"><XCircle size={11} /> Failed</span>;
  if (status === 'pending') return <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-100 text-amber-700"><Clock size={11} /> Pending</span>;
  return null;
}

// ─── Placeholder helper pill ──────────────────────────────────────────────────
function Pill({ text }) {
  return (
    <code className="inline-block bg-indigo-50 text-indigo-700 text-[11px] font-mono px-2 py-0.5 rounded border border-indigo-100 mr-1 mb-1 cursor-default select-all">
      {`{{${text}}}`}
    </code>
  );
}

// ─── DEFAULT TEMPLATE TEXT ────────────────────────────────────────────────────
const DEFAULT_SUBJECT = 'Maintenance Bill - {{BillingMonth}} {{BillingYear}}';
const DEFAULT_BODY = `Dear {{MemberName}},

Your maintenance bill for the month of {{BillingMonth}} {{BillingYear}} has been generated.

Invoice No       : {{BillNumber}}
Flat No          : {{FlatNumber}}
Billing Period   : {{BillingMonth}} {{BillingYear}}
Total Payable    : {{TotalAmount}}
Outstanding Amt  : {{OutstandingAmount}}
Due Date         : {{DueDate}}

Please log in to the member portal to view your detailed bill and make the payment.

Regards,
{{SocietyName}}`;

// ─────────────────────────────────────────────────────────────────────────────
export default function EmailSettingsPage() {
  const [activeTab, setActiveTab] = useState('settings');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testingSmtp, setTestingSmtp] = useState(false);
  const [smtpStatus, setSmtpStatus] = useState(null); // null | 'ok' | 'fail'

  const [settings, setSettings] = useState({
    sender_name: '',
    bill_subject: DEFAULT_SUBJECT,
    bill_body: DEFAULT_BODY,
    footer: 'This is an automated email. Please do not reply directly to this message.',
  });

  // Email logs state
  const [logs, setLogs] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalLogs, setTotalLogs] = useState(0);
  const [logFilters, setLogFilters] = useState({ status: '', billing_month: '', billing_year: '' });
  const [logsLoading, setLogsLoading] = useState(false);
  const [resendingId, setResendingId] = useState(null);

  // Summary stats
  const [summary, setSummary] = useState({ sent: 0, failed: 0, pending: 0, total: 0 });

  // Bulk send form
  const [bulkMonth, setBulkMonth] = useState('');
  const [bulkYear, setBulkYear] = useState(String(currentYear));
  const [bulkSending, setBulkSending] = useState(false);

  // ── Fetch settings ──────────────────────────────────────────────────────────
  const fetchSettings = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/society/settings/email');
      if (data.data) {
        setSettings({
          sender_name: data.data.sender_name || '',
          bill_subject: data.data.bill_subject || DEFAULT_SUBJECT,
          bill_body: data.data.bill_body || DEFAULT_BODY,
          footer: data.data.footer || '',
        });
      }
    } catch {
      toast.error('Failed to load email configuration');
    } finally {
      setLoading(false);
    }
  }, []);

  // ── Fetch logs ──────────────────────────────────────────────────────────────
  const fetchLogs = useCallback(async () => {
    setLogsLoading(true);
    try {
      const params = new URLSearchParams({ page, limit: 25 });
      if (logFilters.status) params.append('status', logFilters.status);
      if (logFilters.billing_month) params.append('billing_month', logFilters.billing_month);
      if (logFilters.billing_year) params.append('billing_year', logFilters.billing_year);

      const { data } = await api.get(`/society/email-logs?${params}`);
      setLogs(data.data || []);
      setTotalPages(data.meta?.pages || 1);
      setTotalLogs(data.meta?.total || 0);
    } catch {
      toast.error('Failed to fetch email logs');
    } finally {
      setLogsLoading(false);
    }
  }, [page, logFilters]);

  // ── Fetch summary stats ─────────────────────────────────────────────────────
  const fetchSummary = useCallback(async () => {
    try {
      const { data } = await api.get('/society/email/summary');
      if (data.data) setSummary(data.data);
    } catch { /* silent */ }
  }, []);

  useEffect(() => {
    if (activeTab === 'settings') fetchSettings();
    if (activeTab === 'logs') { fetchLogs(); fetchSummary(); }
  }, [activeTab]);

  useEffect(() => {
    if (activeTab === 'logs') fetchLogs();
  }, [page, logFilters]);

  // ── Save settings ───────────────────────────────────────────────────────────
  const saveSettings = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put('/society/settings/email', settings);
      toast.success('Email settings saved successfully');
    } catch {
      toast.error('Failed to save email settings');
    } finally {
      setSaving(false);
    }
  };

  // ── Test SMTP ───────────────────────────────────────────────────────────────
  const handleTestSmtp = async () => {
    setTestingSmtp(true);
    setSmtpStatus(null);
    try {
      await api.post('/society/email/test-smtp');
      setSmtpStatus('ok');
      toast.success('SMTP connection successful!');
    } catch (err) {
      setSmtpStatus('fail');
      const msg = err.response?.data?.message || 'SMTP connection failed';
      toast.error(msg);
    } finally {
      setTestingSmtp(false);
    }
  };

  // ── Resend single email ─────────────────────────────────────────────────────
  const handleResend = async (billId) => {
    if (!billId) return;
    setResendingId(billId);
    try {
      await api.post('/society/email/resend', { bill_ids: [billId] });
      toast.success('Email queued for resend');
      setTimeout(fetchLogs, 1500); // refresh after a moment
    } catch {
      toast.error('Failed to resend email');
    } finally {
      setResendingId(null);
    }
  };

  // ── Bulk send ───────────────────────────────────────────────────────────────
  const handleBulkSend = async (e) => {
    e.preventDefault();
    if (!bulkMonth || !bulkYear) { toast.error('Select month and year'); return; }
    if (!window.confirm(`Send emails to all members with published bills for ${FULL_MONTHS[bulkMonth]} ${bulkYear}?\n\nMembers who already received an email will be skipped.`)) return;
    setBulkSending(true);
    try {
      const { data } = await api.post('/society/email/send-bulk', {
        billing_month: parseInt(bulkMonth),
        billing_year: parseInt(bulkYear),
      });
      toast.success(data.message || 'Bulk emails queued');
      fetchSummary();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to queue bulk emails');
    } finally {
      setBulkSending(false);
    }
  };

  // ─── RENDER ─────────────────────────────────────────────────────────────────
  return (
    <div className="max-w-6xl mx-auto space-y-6">

      {/* Page header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
          <Mail className="text-indigo-600" size={24} /> Email Notifications
        </h1>
        <p className="text-slate-500 text-sm mt-1">
          Configure automated bill email templates and monitor delivery status.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-200 gap-1">
        {[
          { id: 'settings', label: 'Template & Config' },
          { id: 'logs',     label: 'Delivery Logs' },
          { id: 'bulk',     label: 'Send / Resend' },
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => { setActiveTab(tab.id); setPage(1); }}
            className={`px-5 py-3 text-sm font-medium border-b-2 transition-colors ${
              activeTab === tab.id
                ? 'border-indigo-600 text-indigo-700'
                : 'border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* ══ TAB: Settings ═══════════════════════════════════════════════════ */}
      {activeTab === 'settings' && (
        loading ? <Spinner /> : (
          <form onSubmit={saveSettings} className="space-y-6">

            {/* SMTP Status Banner */}
            <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
              <div className="flex items-center justify-between flex-wrap gap-3">
                <div>
                  <h3 className="font-semibold text-slate-800 text-sm">SMTP Connection</h3>
                  <p className="text-xs text-slate-500 mt-1">
                    Configured via server <code className="bg-slate-100 px-1 rounded">.env</code> variables:
                    <code className="ml-1 text-indigo-600">SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_FROM</code>
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  {smtpStatus === 'ok' && (
                    <span className="flex items-center gap-1.5 text-green-600 text-sm font-medium">
                      <CheckCircle size={16} /> Connected
                    </span>
                  )}
                  {smtpStatus === 'fail' && (
                    <span className="flex items-center gap-1.5 text-red-600 text-sm font-medium">
                      <XCircle size={16} /> Connection Failed
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={handleTestSmtp}
                    disabled={testingSmtp}
                    className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-indigo-700 bg-indigo-50 border border-indigo-200 rounded-lg hover:bg-indigo-100 disabled:opacity-50 transition-colors"
                  >
                    {testingSmtp ? <><RefreshCw size={14} className="animate-spin" /> Testing…</> : <><Wifi size={14} /> Test SMTP</>}
                  </button>
                </div>
              </div>
            </div>

            {/* Email Template Card */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/60">
                <h3 className="font-semibold text-slate-800">Bill Email Template</h3>
                <p className="text-xs text-slate-500 mt-0.5">Customise the email sent to members when a bill is published.</p>
              </div>

              <div className="p-6 space-y-5">
                {/* Sender Name */}
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    Sender Name <span className="text-slate-400 font-normal">(shown in inbox as the From name)</span>
                  </label>
                  <input
                    type="text"
                    value={settings.sender_name}
                    onChange={e => setSettings({ ...settings, sender_name: e.target.value })}
                    className="w-full px-4 py-2.5 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-colors"
                    placeholder="e.g. Sunrise Heights RWA"
                  />
                </div>

                {/* Subject */}
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">Email Subject</label>
                  <input
                    type="text"
                    value={settings.bill_subject}
                    onChange={e => setSettings({ ...settings, bill_subject: e.target.value })}
                    className="w-full px-4 py-2.5 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-colors"
                  />
                </div>

                {/* Body */}
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">Email Body</label>
                  <textarea
                    rows={10}
                    value={settings.bill_body}
                    onChange={e => setSettings({ ...settings, bill_body: e.target.value })}
                    className="w-full px-4 py-2.5 border border-slate-300 rounded-lg text-sm font-mono focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-colors resize-y"
                  />
                </div>

                {/* Footer */}
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">Footer</label>
                  <textarea
                    rows={2}
                    value={settings.footer}
                    onChange={e => setSettings({ ...settings, footer: e.target.value })}
                    className="w-full px-4 py-2.5 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-colors"
                    placeholder="e.g. This is an automated email. Please do not reply."
                  />
                </div>

                {/* Available placeholders */}
                <div className="bg-slate-50 rounded-lg border border-slate-200 p-4">
                  <p className="text-xs font-semibold text-slate-600 mb-2">Available Placeholders</p>
                  <div className="flex flex-wrap gap-1">
                    {['MemberName','FlatNumber','BillingMonth','BillingYear','BillNumber',
                      'TotalAmount','OutstandingAmount','DueDate','SocietyName','PaymentUrl'
                    ].map(p => <Pill key={p} text={p} />)}
                  </div>
                  <p className="text-[11px] text-slate-400 mt-2">
                    <strong>PaymentUrl</strong> links to the member portal bills page and shows a "View Bill & Pay Online" button in the email.
                  </p>
                </div>
              </div>

              <div className="px-6 py-4 border-t border-slate-100 flex justify-end">
                <button
                  type="submit"
                  disabled={saving}
                  className="flex items-center gap-2 px-6 py-2.5 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-700 disabled:opacity-50 transition-colors"
                >
                  <Save size={16} />
                  {saving ? 'Saving…' : 'Save Configuration'}
                </button>
              </div>
            </div>
          </form>
        )
      )}

      {/* ══ TAB: Logs ════════════════════════════════════════════════════════ */}
      {activeTab === 'logs' && (
        <div className="space-y-4">

          {/* Stats row */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <StatCard icon={BarChart3}    label="Total Sent"   value={summary.sent}    color="bg-green-100 text-green-600" />
            <StatCard icon={XCircle}      label="Failed"       value={summary.failed}  color="bg-red-100 text-red-600" />
            <StatCard icon={Clock}        label="Pending"      value={summary.pending} color="bg-amber-100 text-amber-600" />
            <StatCard icon={Mail}         label="Total Emails" value={summary.total}   color="bg-indigo-100 text-indigo-600" />
          </div>

          {/* Filters */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-4 flex flex-wrap gap-3 items-center">
            <Filter size={15} className="text-slate-400" />
            <select
              value={logFilters.status}
              onChange={e => { setLogFilters(f => ({ ...f, status: e.target.value })); setPage(1); }}
              className="px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500"
            >
              <option value="">All Statuses</option>
              <option value="sent">Sent</option>
              <option value="failed">Failed</option>
              <option value="pending">Pending</option>
            </select>
            <select
              value={logFilters.billing_month}
              onChange={e => { setLogFilters(f => ({ ...f, billing_month: e.target.value })); setPage(1); }}
              className="px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500"
            >
              <option value="">All Months</option>
              {MONTHS.map((m, i) => i > 0 && <option key={i} value={i}>{m}</option>)}
            </select>
            <select
              value={logFilters.billing_year}
              onChange={e => { setLogFilters(f => ({ ...f, billing_year: e.target.value })); setPage(1); }}
              className="px-3 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500"
            >
              <option value="">All Years</option>
              {YEARS.map(y => <option key={y} value={y}>{y}</option>)}
            </select>
            <button
              onClick={fetchLogs}
              className="ml-auto flex items-center gap-1.5 text-sm text-indigo-600 font-medium px-3 py-2 rounded-lg hover:bg-indigo-50"
            >
              <RefreshCw size={14} /> Refresh
            </button>
          </div>

          {/* Logs Table */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            {logsLoading ? <Spinner /> : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50 border-b border-slate-200">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wide">Date & Time</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wide">Member</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wide">Bill</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wide">Subject</th>
                      <th className="px-4 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wide">Status</th>
                      <th className="px-4 py-3 text-right text-xs font-semibold text-slate-500 uppercase tracking-wide">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {logs.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-16 text-center text-slate-400">
                          <Mail size={32} className="mx-auto mb-2 text-slate-300" />
                          No email logs found.
                        </td>
                      </tr>
                    ) : logs.map(log => (
                      <tr key={log.id} className="hover:bg-slate-50 transition-colors">
                        <td className="px-4 py-3 text-slate-500 whitespace-nowrap text-xs">
                          {new Date(log.createdAt).toLocaleString('en-IN', {
                            day: '2-digit', month: 'short', year: 'numeric',
                            hour: '2-digit', minute: '2-digit',
                          })}
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-medium text-slate-800 text-sm">{log.member?.name || '—'}</p>
                          <p className="text-xs text-slate-400">{log.recipient_email}</p>
                        </td>
                        <td className="px-4 py-3">
                          {log.bill ? (
                            <>
                              <p className="font-mono text-xs text-indigo-700">{log.bill.bill_number}</p>
                              <p className="text-xs text-slate-400">{MONTHS[log.bill.billing_month]} {log.bill.billing_year}</p>
                            </>
                          ) : <span className="text-slate-400">—</span>}
                        </td>
                        <td className="px-4 py-3 max-w-[200px]">
                          <p className="text-xs text-slate-600 truncate" title={log.subject}>{log.subject || '—'}</p>
                        </td>
                        <td className="px-4 py-3">
                          <EmailStatusBadge status={log.status} />
                          {log.error_message && (
                            <p
                              className="text-[10px] text-red-500 mt-1 max-w-[180px] truncate"
                              title={log.error_message}
                            >
                              {log.error_message}
                            </p>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right">
                          {log.bill_id && (
                            <button
                              onClick={() => handleResend(log.bill_id)}
                              disabled={resendingId === log.bill_id}
                              className="inline-flex items-center gap-1 text-xs text-indigo-600 hover:text-indigo-800 font-medium px-2.5 py-1.5 bg-indigo-50 border border-indigo-100 hover:border-indigo-300 rounded-lg transition-colors disabled:opacity-50"
                            >
                              {resendingId === log.bill_id
                                ? <><RefreshCw size={11} className="animate-spin" /> Sending</>
                                : <><Send size={11} /> Resend</>}
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {/* Pagination */}
            {!logsLoading && totalPages > 1 && (
              <div className="flex items-center justify-between px-5 py-3 border-t border-slate-100 bg-slate-50/60">
                <p className="text-sm text-slate-500">
                  Page {page} of {totalPages} · {totalLogs} total
                </p>
                <div className="flex gap-2">
                  <button
                    disabled={page <= 1}
                    onClick={() => setPage(p => p - 1)}
                    className="p-1.5 rounded border border-slate-300 disabled:opacity-40 hover:bg-slate-100"
                  >
                    <ChevronLeft size={14} />
                  </button>
                  <button
                    disabled={page >= totalPages}
                    onClick={() => setPage(p => p + 1)}
                    className="p-1.5 rounded border border-slate-300 disabled:opacity-40 hover:bg-slate-100"
                  >
                    <ChevronRight size={14} />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ══ TAB: Bulk Send ═══════════════════════════════════════════════════ */}
      {activeTab === 'bulk' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

          {/* Bulk Send Card */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/60">
              <h3 className="font-semibold text-slate-800 flex items-center gap-2">
                <Send size={16} className="text-indigo-600" /> Bulk Send by Period
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Send bill emails to all members with published bills for a given month.
                Members who already received an email are automatically skipped.
              </p>
            </div>
            <form onSubmit={handleBulkSend} className="p-6 space-y-5">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">Billing Month</label>
                  <select
                    value={bulkMonth}
                    onChange={e => setBulkMonth(e.target.value)}
                    required
                    className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="">Select Month</option>
                    {FULL_MONTHS.map((m, i) => i > 0 && <option key={i} value={i}>{m}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">Billing Year</label>
                  <select
                    value={bulkYear}
                    onChange={e => setBulkYear(e.target.value)}
                    className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500"
                  >
                    {YEARS.map(y => <option key={y} value={y}>{y}</option>)}
                  </select>
                </div>
              </div>

              <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 flex gap-2 text-xs text-amber-800">
                <AlertTriangle size={15} className="shrink-0 mt-0.5 text-amber-500" />
                <span>
                  Only bills with status <strong>Published, Overdue, or Partially Paid</strong> will be included.
                  Bills already sent will be skipped to prevent duplicates.
                </span>
              </div>

              <button
                type="submit"
                disabled={bulkSending}
                className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-indigo-600 text-white text-sm font-medium rounded-lg hover:bg-indigo-700 disabled:opacity-50 transition-colors"
              >
                {bulkSending
                  ? <><RefreshCw size={16} className="animate-spin" /> Queuing Emails…</>
                  : <><Send size={16} /> Send Bill Emails</>}
              </button>
            </form>
          </div>

          {/* Info Card */}
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-4">
            <h3 className="font-semibold text-slate-800 flex items-center gap-2">
              <Mail size={16} className="text-slate-500" /> How Email Sending Works
            </h3>
            <ul className="space-y-3">
              {[
                ['Auto-trigger on Publish', 'When you click "Publish Bills", emails are automatically queued for all members with a registered email address.'],
                ['Duplicate Prevention', 'If a bill email has already been sent successfully, it won\'t be sent again unless you explicitly use "Resend".'],
                ['Resend Anytime', 'Use the Delivery Logs tab or Bills List page to resend individual or bulk emails at any time.'],
                ['Missing Email Handling', 'Members without an email address are logged as "Failed" with a clear reason — the publish flow is not blocked.'],
                ['No 3rd-party API', 'Emails are sent directly via Nodemailer using your SMTP server configured in the .env file.'],
              ].map(([title, desc]) => (
                <li key={title} className="flex gap-3">
                  <CheckCircle size={16} className="text-green-500 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-medium text-slate-800">{title}</p>
                    <p className="text-xs text-slate-500 mt-0.5">{desc}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
