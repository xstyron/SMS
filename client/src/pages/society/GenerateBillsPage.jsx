import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import api from '../../services/api';
import PageHeader from '../../components/common/PageHeader';
import { Spinner } from '../../components/common/UIComponents';
import { AlertCircle, CheckCircle, Send, ArrowLeft } from 'lucide-react';
import toast from 'react-hot-toast';

const MONTHS = ['', 'January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export default function GenerateBillsPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const [templates, setTemplates] = useState([]);
  const [selectedTemplate, setSelectedTemplate] = useState(location.state?.template_id || '');
  const [generating, setGenerating] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [result, setResult] = useState(null);

  useEffect(() => {
    api.get('/society/billing/templates').then(r => setTemplates(r.data.data.filter(t => t.status === 'draft')));
  }, []);

  const handleGenerate = async () => {
    if (!selectedTemplate) { toast.error('Please select a billing template'); return; }
    setGenerating(true);
    setResult(null);
    try {
      const r = await api.post('/society/billing/generate', { template_id: parseInt(selectedTemplate) });
      setResult({ type: 'success', ...r.data.data, message: r.data.message });
      toast.success(r.data.message);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to generate bills');
      setResult({ type: 'error', message: err.response?.data?.message });
    } finally { setGenerating(false); }
  };

  const handlePublish = async () => {
    if (!selectedTemplate) return;
    if (!confirm('Publishing bills will make them visible to all members. Continue?')) return;
    setPublishing(true);
    try {
      const r = await api.post('/society/billing/publish', { template_id: parseInt(selectedTemplate) });
      toast.success(r.data.message);
      setResult(null);
      navigate('/admin/bills');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to publish bills');
    } finally { setPublishing(false); }
  };

  const selectedTpl = templates.find(t => t.id == selectedTemplate);

  return (
    <div>
      <PageHeader title="Generate Monthly Bills" subtitle="Generate and publish bills for all flats"
        actions={
          <button onClick={() => navigate('/admin/billing/templates')}
            className="flex items-center gap-2 px-3 py-2 border border-slate-300 rounded-lg text-sm text-slate-600 hover:bg-slate-50">
            <ArrowLeft size={16} /> Templates
          </button>
        }
      />

      <div className="max-w-2xl space-y-6">
        {/* Step 1: Select Template */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-7 h-7 bg-blue-100 rounded-full flex items-center justify-center text-blue-600 font-bold text-sm">1</div>
            <h3 className="font-semibold text-slate-800">Select Billing Template</h3>
          </div>
          <select value={selectedTemplate} onChange={(e) => { setSelectedTemplate(e.target.value); setResult(null); }}
            className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
            <option value="">Select a draft template...</option>
            {templates.map(t => <option key={t.id} value={t.id}>{t.name} ({MONTHS[t.billing_month]} {t.billing_year})</option>)}
          </select>
          {templates.length === 0 && (
            <p className="mt-2 text-sm text-orange-600">No draft templates available. <a href="/admin/billing/templates" className="underline">Create a template first.</a></p>
          )}
          {selectedTpl && (
            <div className="mt-4 bg-blue-50 rounded-lg p-3 text-sm">
              <p className="font-medium text-blue-800">{selectedTpl.name}</p>
              <p className="text-blue-600 mt-1">{selectedTpl.items?.length || 0} charge heads · Due: {selectedTpl.due_date ? new Date(selectedTpl.due_date).toLocaleDateString('en-IN') : 'Not set'}</p>
            </div>
          )}
        </div>

        {/* Step 2: Generate */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-7 h-7 bg-blue-100 rounded-full flex items-center justify-center text-blue-600 font-bold text-sm">2</div>
            <h3 className="font-semibold text-slate-800">Generate Bills</h3>
          </div>
          <p className="text-sm text-slate-600 mb-4">Bills will be generated for all active flats. Existing bills for this month will be skipped.</p>
          <button onClick={handleGenerate} disabled={generating || !selectedTemplate}
            className="flex items-center gap-2 px-5 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-60">
            {generating ? <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Generating...</> : <><Send size={16} /> Generate Bills</>}
          </button>

          {result && (
            <div className={`mt-4 p-4 rounded-lg flex items-start gap-3 ${result.type === 'success' ? 'bg-green-50 border border-green-200' : 'bg-red-50 border border-red-200'}`}>
              {result.type === 'success' ? <CheckCircle size={20} className="text-green-600 mt-0.5" /> : <AlertCircle size={20} className="text-red-500 mt-0.5" />}
              <div>
                <p className={`font-medium text-sm ${result.type === 'success' ? 'text-green-800' : 'text-red-700'}`}>{result.message}</p>
                {result.type === 'success' && <p className="text-sm text-green-600 mt-0.5">{result.bills_generated} bills created in draft status.</p>}
              </div>
            </div>
          )}
        </div>

        {/* Step 3: Publish */}
        {result?.type === 'success' && result.bills_generated >= 0 && (
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-7 h-7 bg-green-100 rounded-full flex items-center justify-center text-green-600 font-bold text-sm">3</div>
              <h3 className="font-semibold text-slate-800">Review & Publish</h3>
            </div>
            <p className="text-sm text-slate-600 mb-4">
              Review the generated bills before publishing. Once published, members will be able to see their bills.
            </p>
            <div className="flex gap-3">
              <button onClick={() => navigate('/admin/bills')}
                className="px-4 py-2 border border-blue-300 text-blue-600 rounded-lg text-sm font-medium hover:bg-blue-50">
                Review Bills First
              </button>
              <button onClick={handlePublish} disabled={publishing}
                className="flex items-center gap-2 px-5 py-2 bg-green-600 text-white rounded-lg text-sm font-medium hover:bg-green-700 disabled:opacity-60">
                {publishing ? 'Publishing...' : '✓ Publish All Bills'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
