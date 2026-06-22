import { useState, useEffect } from 'react';
import api from '../../services/api';
import PageHeader from '../../components/common/PageHeader';
import { Spinner } from '../../components/common/UIComponents';
import { Save, Printer, Eye, Upload } from 'lucide-react';
import toast from 'react-hot-toast';
import { useSelector } from 'react-redux';
import PrintLayout from '../../components/society/PrintLayout';

export default function PrintDesignerPage() {
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const { user } = useSelector(s => s.auth);

  useEffect(() => {
    api.get('/society/settings/print')
      .then(r => {
        if (r.data?.data) {
          setSettings(r.data.data);
        } else {
          throw new Error('No data');
        }
      })
      .catch((err) => {
        toast.error('Could not load specific settings. Loading default template.');
        setSettings({
          invoice_title: 'MAINTENANCE INVOICE',
          receipt_title: 'PAYMENT RECEIPT',
          header_note: '',
          footer_note: 'Thank you for your timely payment.',
          terms_conditions: '1. Payment is expected within 15 days of bill generation.\n2. Late fees will be applied as per society rules.',
          authorized_signatory_text: 'Authorized Signatory',
          show_registration_number: true,
        });
      })
      .finally(() => setLoading(false));
  }, []);

  const handleChange = (field, value) => {
    setSettings(prev => ({ ...prev, [field]: value }));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await api.put('/society/settings/print', settings);
      toast.success('Print settings saved successfully');
    } catch (err) {
      toast.error('Failed to save print settings');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Spinner />;
  if (!settings) return null;

  return (
    <div className="max-w-[1600px] mx-auto pb-10">
      <PageHeader
        title="Print Designer"
        subtitle="Customize your society's invoice and receipt layouts"
        actions={
          <button onClick={handleSave} disabled={saving}
            className="flex items-center gap-2 px-4 py-2.5 bg-blue-600/90 hover:bg-blue-700 text-white rounded-lg text-sm font-semibold transition-all shadow-sm disabled:opacity-70">
            <Save size={18} /> {saving ? 'Saving...' : 'Save Settings'}
          </button>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Editor Form */}
        <div className="lg:col-span-4 flex flex-col gap-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
            <h3 className="text-sm font-bold text-slate-800 mb-4 uppercase tracking-wider">Document Labels</h3>
            <div className="space-y-4 text-sm">
              <div>
                <label className="block text-slate-700 font-medium mb-1.5">Invoice Title</label>
                <input type="text" value={settings.invoice_title} onChange={e => handleChange('invoice_title', e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/50" />
              </div>
              <div>
                <label className="block text-slate-700 font-medium mb-1.5">Receipt Title</label>
                <input type="text" value={settings.receipt_title} onChange={e => handleChange('receipt_title', e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/50" />
              </div>
              <label className="flex items-center gap-2 mt-4 cursor-pointer text-slate-700 font-medium">
                <input type="checkbox" checked={settings.show_registration_number} 
                  onChange={e => handleChange('show_registration_number', e.target.checked)}
                  className="w-4 h-4 text-blue-600 rounded border-slate-300 focus:ring-blue-500" />
                Show Registration Number on Print
              </label>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5">
            <h3 className="text-sm font-bold text-slate-800 mb-4 uppercase tracking-wider">Content Blocks</h3>
            <div className="space-y-4 text-sm">
              <div>
                <label className="block text-slate-700 font-medium mb-1.5">Header Note (Appears under title)</label>
                <textarea rows={2} value={settings.header_note || ''} onChange={e => handleChange('header_note', e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/50 resize-y"
                  placeholder="e.g. For the period of April 2026 - March 2027" />
              </div>
              <div>
                <label className="block text-slate-700 font-medium mb-1.5">Footer Note (Appears at bottom)</label>
                <textarea rows={2} value={settings.footer_note || ''} onChange={e => handleChange('footer_note', e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/50 resize-y"
                  placeholder="e.g. This is a computer generated invoice." />
              </div>
              <div>
                <label className="block text-slate-700 font-medium mb-1.5">Terms & Conditions</label>
                <textarea rows={4} value={settings.terms_conditions || ''} onChange={e => handleChange('terms_conditions', e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/50 resize-y" />
              </div>
              <div>
                <label className="block text-slate-700 font-medium mb-1.5">Authorized Signatory Label</label>
                <input type="text" value={settings.authorized_signatory_text || ''} onChange={e => handleChange('authorized_signatory_text', e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/50" />
              </div>
            </div>
          </div>
        </div>

        {/* Live Preview */}
        <div className="lg:col-span-8">
          <div className="bg-slate-200/50 rounded-xl p-4 sm:p-8 flex items-center justify-center border border-slate-300 shadow-inner overflow-x-auto min-h-[800px]">
            <div className="transform scale-[0.6] sm:scale-75 lg:scale-90 xl:scale-100 origin-top flex flex-col">
              <PrintLayout society={user?.society} settings={settings} title={settings.invoice_title}>
                
                {/* Preview Body (Mock Data) */}
                <div className="grid grid-cols-2 gap-8 mb-8">
                  <div>
                    <p className="text-xs font-semibold text-slate-500 uppercase tracking-widest mb-2 border-b border-slate-200 pb-1">Billed To</p>
                    <p className="font-bold text-slate-800 text-lg">John Doe</p>
                    <p className="text-slate-700 mt-1">Flat: A-101 (A Wing)</p>
                    <p className="text-slate-600 mt-0.5">Mobile: +91 9876543210</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs font-semibold text-slate-500 uppercase tracking-widest mb-2 border-b border-slate-200 pb-1">Invoice Details</p>
                    <table className="w-full text-sm text-right mt-2">
                      <tbody>
                        <tr><td className="text-slate-600 py-1">Invoice No:</td><td className="font-mono font-bold text-slate-800 py-1">INV-2026-001</td></tr>
                        <tr><td className="text-slate-600 py-1">Date:</td><td className="font-medium text-slate-800 py-1">01 Apr 2026</td></tr>
                        <tr><td className="text-slate-600 py-1">Due Date:</td><td className="font-bold text-red-600 py-1">15 Apr 2026</td></tr>
                        <tr><td className="text-slate-600 py-1">Period:</td><td className="font-medium text-slate-800 py-1">April 2026</td></tr>
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Preview Mock Table */}
                <table className="w-full text-sm mb-8 border border-slate-200">
                  <thead>
                    <tr className="bg-slate-100 text-slate-700">
                      <th className="text-left py-3 px-4 font-bold border-b border-slate-300">Description</th>
                      <th className="text-right py-3 px-4 font-bold border-b border-slate-300">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    <tr><td className="py-3 px-4 text-slate-800">Maintenance Charges</td><td className="text-right py-3 px-4 text-slate-800">₹3,500.00</td></tr>
                    <tr><td className="py-3 px-4 text-slate-800">Sinking Fund</td><td className="text-right py-3 px-4 text-slate-800">₹500.00</td></tr>
                    <tr><td className="py-3 px-4 text-slate-800">Water Charges</td><td className="text-right py-3 px-4 text-slate-800">₹300.00</td></tr>
                  </tbody>
                </table>

                {/* Preview Totals */}
                <div className="flex justify-end mb-12">
                  <div className="w-1/2">
                    <div className="flex justify-between text-sm py-2">
                      <span className="text-slate-600 font-medium">Subtotal</span>
                      <span className="text-slate-800 font-bold">₹4,300.00</span>
                    </div>
                    <div className="flex justify-between text-sm py-2 border-t border-slate-100">
                      <span className="text-slate-600 font-medium">Previous Arrears</span>
                      <span className="text-slate-800 font-bold">₹0.00</span>
                    </div>
                    <div className="flex justify-between items-center py-3 border-t-2 border-slate-800 mt-2">
                      <span className="font-bold text-slate-900 uppercase tracking-widest">Total Payable</span>
                      <span className="text-2xl font-black text-slate-900">₹4,300.00</span>
                    </div>
                  </div>
                </div>
              </PrintLayout>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
