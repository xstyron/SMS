export default function PrintLayout({ society, settings, title, headerWidget, children }) {
  return (
    <div className="bg-white w-[210mm] min-h-[297mm] shadow-xl border border-slate-200 p-10 font-sans mx-auto relative flex flex-col print:p-0 print:border-none print:shadow-none print:w-full print:bg-transparent">
      {headerWidget}
      {/* Header */}
      <div className="text-center border-b-2 border-slate-800 pb-6 mb-8 mt-4">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900 uppercase">
          {society?.name || 'Society Name'}
        </h1>
        <p className="text-slate-600 mt-2 font-medium">
          {society?.address || ''}
        </p>
        <p className="text-slate-600 mt-0.5">
          {[society?.city, society?.state].filter(Boolean).join(', ')} {(society?.city || society?.state) && society?.pincode ? '-' : ''} {society?.pincode || ''}
        </p>
        {settings?.show_registration_number && (society?.registration_number || true) && (
          <p className="text-slate-500 text-sm mt-1">Reg No: {society?.registration_number || 'REG-12345/XXXX'}</p>
        )}
        
        <div className="mt-8 mb-2">
          <span className="bg-slate-800 text-white text-xl font-bold py-2.5 px-8 inline-block tracking-widest uppercase rounded">
            {title || 'DOCUMENT'}
          </span>
        </div>
        {settings?.header_note && (
          <p className="text-slate-600 font-medium mt-4 whitespace-pre-wrap">{settings.header_note}</p>
        )}
      </div>

      {/* Body */}
      {children}

      {/* Spacer to push footer to bottom */}
      <div className="flex-1 min-h-[50px]"></div>

      {/* Footer */}
      <div className="mt-8 border-t border-slate-200 pt-8 flex justify-between items-end">
        <div className="w-2/3 pr-8">
          {settings?.terms_conditions && (
            <div className="mb-6">
              <p className="text-xs font-bold text-slate-800 uppercase tracking-widest mb-2">Terms & Conditions</p>
              <p className="text-[11px] text-slate-600 leading-relaxed whitespace-pre-wrap">{settings.terms_conditions}</p>
            </div>
          )}
        </div>
        <div className="w-1/3 text-center">
          <div className="h-16 flex items-end justify-center mb-2">
            <span className="text-slate-300 italic text-sm">Signature</span>
          </div>
          <div className="border-t border-slate-400 pt-2 lg:mx-0 mx-4">
            <p className="text-xs font-bold text-slate-800">{settings?.authorized_signatory_text || 'Authorized Signatory'}</p>
            <p className="text-[10px] text-slate-500 mt-1 uppercase">For {society?.name || 'Society'}</p>
          </div>
        </div>
      </div>

      {settings?.footer_note && (
        <div className="mt-8 pt-4 border-t border-slate-200 text-center">
          <p className="text-[11px] text-slate-500 italic whitespace-pre-wrap">{settings.footer_note}</p>
        </div>
      )}
    </div>
  );
}
