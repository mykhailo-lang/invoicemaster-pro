
import React, { useState, useCallback } from 'react';
import { Company, InvoiceData, Template, InvoiceItem } from './types';
import { MOCK_COMPANIES, APP_TITLE } from './constants';
import InvoiceForm from './components/InvoiceForm';
import InvoicePreview from './components/InvoicePreview';
import Toast, { ToastData } from './components/Toast';
import PromptDialog from './components/PromptDialog';
import LogoChoiceDialog from './components/LogoChoiceDialog';
import {
  ArrowDownTrayIcon,
  PaintBrushIcon,
  CloudArrowUpIcon,
  SparklesIcon,
  CursorArrowRaysIcon,
  DocumentArrowUpIcon,
  ArrowPathIcon,
  AdjustmentsVerticalIcon,
  AdjustmentsHorizontalIcon,
  DocumentTextIcon,
  BeakerIcon,
  TableCellsIcon
} from '@heroicons/react/24/outline';
import { generatePDF } from './services/pdfService';
import { generateMXL } from './services/mxlService';
import { generateXML } from './services/xmlService';
import { generateAiDesign, processDocumentWithAi, svgToDataUrl } from './services/aiService';

const DEFAULT_INVOICE: InvoiceData = {
  number: '',
  date: new Date().toISOString().split('T')[0],
  dueDate: '',
  companyId: '1',
  status: 'draft',
  // Покупець
  receiverName: '',
  receiverAddress: '',
  receiverVat: '',
  receiverPhone: '',
  receiverEmail: '',
  receiverEdrpou: '',
  // Поставки
  shipperName: '',
  incoterms: '',
  incotermsPlace: '',
  deliveryPlace: '',
  pol: '',
  pod: '',
  blNumber: '',
  blDate: '',
  containerNumber: '',
  // Розрахунки
  contractNumber: '',
  currency: 'USD',
  paymentType: '',
  paymentTerms: '',
  vatRate: 0,
  discount: 0,
  discountType: 'fixed',
  notes: '',
  // Товари
  items: [{ id: '1', name: '', quantity: 1, price: 0, unit: 'pcs', countryOfOrigin: '' }],
};

const DEFAULT_TEMPLATE: Template = {
  id: 't1',
  companyId: '1',
  name: 'Сучасний',
  title: 'INVOICE',
  accentColor: '#111827',
  layoutType: 'standard',
  variables: [],
  elementPositions: {
    logo: { x: 3, y: 2 },
    seller: { x: 18, y: 2 },
    header: { x: 35, y: 14 },
    buyer: { x: 3, y: 20 },
    invoiceDetails: { x: 65, y: 20 },
    table: { x: 3, y: 33 },
    footer: { x: 3, y: 85 },
    stamp: { x: 72, y: 85 },
  },
  design: {
    fontFamily: 'sans',
    baseFontSize: 12,
    lineThickness: 1,
    borderColor: '#000000',
    textColor: '#111827',
    headerColor: '#111827'
  },
  showStamp: true,
  footerText: ''
};

type Tab = 'content' | 'design' | 'ai';

function App() {
  const [activeTab, setActiveTab] = useState<Tab>('content');
  const [invoice, setInvoice] = useState<InvoiceData>(DEFAULT_INVOICE);
  const [template, setTemplate] = useState<Template>(DEFAULT_TEMPLATE);
  const [isSidebarOpen, setSidebarOpen] = useState(true);
  const [designMode, setDesignMode] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [importLoading, setImportLoading] = useState(false);
  const [pdfExporting, setPdfExporting] = useState(false);
  const [companies, setCompanies] = useState<Company[]>(MOCK_COMPANIES);

  // UI state for toast, prompt dialog, logo choice
  const [toast, setToast] = useState<ToastData | null>(null);
  const [promptDialog, setPromptDialog] = useState<{ resolve: (v: string | null) => void } | null>(null);
  const [logoChoice, setLogoChoice] = useState<{
    companyLogoUrl: string;
    detectedLogoDescription: string;
    resolve: (useDetected: boolean) => void;
  } | null>(null);

  const showToast = (message: string, type: ToastData['type'] = 'info') => {
    setToast({ message, type });
  };

  const handleAiAction = async (action: () => Promise<void>) => {
    try {
      await action();
    } catch (error: any) {
      console.error("AI Error:", error);
      const msg = error?.message || "Невідома помилка";
      showToast(`Помилка AI: ${msg.substring(0, 100)}`, 'error');
    }
  };

  const handleExportPDF = async () => {
    setPdfExporting(true);
    const wasInDesignMode = designMode;
    if (wasInDesignMode) setDesignMode(false);
    const result = await generatePDF('invoice-render-area', `invoice_${invoice.number || 'blank'}.pdf`);
    if (wasInDesignMode) setDesignMode(true);
    setPdfExporting(false);
    if (result) {
      showToast('PDF успішно згенеровано!', 'success');
    } else {
      showToast('Помилка при генерації PDF.', 'error');
    }
  };

  const handleExportMXL = () => {
    const activeCompany = companies.find(c => c.id === invoice.companyId) || companies[0];
    try {
      generateMXL(invoice, activeCompany);
      showToast('MXL файл для 1С успішно згенеровано!', 'success');
    } catch (error) {
      console.error("MXL Error:", error);
      showToast('Помилка при генерації MXL.', 'error');
    }
  };

  const handleExportXML = () => {
    const activeCompany = companies.find(c => c.id === invoice.companyId) || companies[0];
    try {
      generateXML(invoice, activeCompany);
      showToast('XML для імпорту в 1С згенеровано!', 'success');
    } catch (error) {
      console.error("XML Error:", error);
      showToast('Помилка при генерації XML.', 'error');
    }
  };

  const handleFileProcess = async (e: React.ChangeEvent<HTMLInputElement>, mode: 'clone_layout' | 'extract_data') => {
    const file = e.target.files?.[0];
    if (!file) return;

    handleAiAction(async () => {
      setImportLoading(true);
      try {
        // Wrap FileReader in Promise for proper error handling
        const base64Data = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result as string);
          reader.onerror = () => reject(reader.error);
          reader.readAsDataURL(file);
        });

        const result = await processDocumentWithAi(base64Data, file.type || 'application/pdf', mode);

        if (mode === 'clone_layout') {
          if (result.templateUpdate || result.companyUpdate) {
            // Build template updates including extracted visual assets
            const logoUrl = result.logoSvg ? svgToDataUrl(result.logoSvg) : undefined;
            const stampUrl = result.stampSvg ? svgToDataUrl(result.stampSvg) : undefined;

            setTemplate(prev => ({
              ...prev,
              ...result.templateUpdate,
              design: {
                ...prev.design,
                ...result.templateUpdate?.design
              },
              elementPositions: {
                ...prev.elementPositions,
                ...result.templateUpdate?.elementPositions
              },
              // Apply extracted logo and stamp if AI found them
              ...(logoUrl ? { customLogoUrl: logoUrl } : {}),
              ...(stampUrl ? { stampUrl: stampUrl, showStamp: true } : {}),
            }));

            if (result.companyUpdate) {
              setCompanies(prev => prev.map(c =>
                c.id === invoice.companyId ? { ...c, ...result.companyUpdate } : c
              ));
            }

            // Reset invoice data — keep only layout (no client data)
            setInvoice({ ...DEFAULT_INVOICE, companyId: invoice.companyId });

            const parts = ["Шаблон клоновано!"];
            if (logoUrl) parts.push("Лого витягнуто.");
            if (stampUrl) parts.push("Печатку витягнуто.");
            showToast(parts.join(" "), 'success');
            setActiveTab('content');
          }
        } else if (result.invoiceData) {
          setInvoice(prev => ({ ...prev, ...result.invoiceData }));
          showToast("Дані успішно імпортовано.", 'success');
          setActiveTab('content');
        }
      } finally {
        setImportLoading(false);
        e.target.value = '';
      }
    });
  };

  const handleAiGeneration = async () => {
    const userRequest = await new Promise<string | null>((resolve) => {
      setPromptDialog({ resolve });
    });
    if (!userRequest) return;
    handleAiAction(async () => {
      setAiLoading(true);
      try {
        const update = await generateAiDesign(userRequest);
        setTemplate(prev => ({ ...prev, ...update }));
        showToast("Стиль згенеровано!", 'success');
      } finally {
        setAiLoading(false);
      }
    });
  };

  const activeCompany = companies.find(c => c.id === invoice.companyId) || companies[0];

  return (
    <div className="min-h-screen flex flex-col bg-[#fcfcfd]">
      <header className="h-20 bg-white/80 backdrop-blur-md border-b border-gray-100 flex items-center justify-between px-8 sticky top-0 z-50 no-print">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-gray-900 rounded-2xl flex items-center justify-center text-white font-black shadow-xl shadow-gray-200 text-xl">ІМ</div>
          <div>
            <h1 className="text-xl font-black text-gray-900 leading-none">{APP_TITLE}</h1>
            <span className="text-[10px] text-gray-400 font-bold uppercase tracking-widest mt-1 block">Precision Clone v2</span>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={handleExportXML} className="px-4 py-2.5 bg-blue-50 text-blue-700 rounded-xl hover:bg-blue-100 transition-all text-sm font-bold border border-blue-200 flex items-center gap-2">
            <DocumentTextIcon className="w-4 h-4" />
            XML (1С)
          </button>
          <button onClick={handleExportMXL} className="px-4 py-2.5 bg-gray-100 text-gray-700 rounded-xl hover:bg-gray-200 transition-all text-sm font-bold border border-gray-200 flex items-center gap-2">
            <TableCellsIcon className="w-4 h-4" />
            MXL
          </button>
          <button onClick={handleExportPDF} disabled={pdfExporting} className="px-6 py-2.5 bg-gray-900 text-white rounded-xl hover:bg-black transition-all text-sm font-bold shadow-lg shadow-gray-200 disabled:opacity-50">
            {pdfExporting ? 'Обробка...' : 'Експорт PDF'}
          </button>
        </div>
      </header>

      <div className="flex-grow flex overflow-hidden">
        <aside className={`w-[480px] bg-white border-r border-gray-100 flex flex-col transition-all duration-500 no-print ${isSidebarOpen ? 'ml-0' : '-ml-[480px]'}`}>
          <nav className="flex border-b border-gray-100">
            {[{ id: 'content', label: 'Дані', icon: DocumentTextIcon }, { id: 'design', label: 'Стиль', icon: PaintBrushIcon }, { id: 'ai', label: 'ШІ Клон', icon: SparklesIcon }].map(tab => (
              <button key={tab.id} onClick={() => setActiveTab(tab.id as Tab)} className={`flex-1 py-4 flex flex-col items-center gap-1 border-b-2 transition-colors ${activeTab === tab.id ? 'border-gray-900 text-gray-900 bg-gray-50' : 'border-transparent text-gray-400 hover:text-gray-600'}`}>
                <tab.icon className="w-5 h-5" />
                <span className="text-[10px] font-black uppercase tracking-widest">{tab.label}</span>
              </button>
            ))}
          </nav>

          <div className="flex-grow overflow-y-auto p-8 space-y-8">
            {activeTab === 'content' && <InvoiceForm data={invoice} setData={setInvoice} companies={companies} />}
            {activeTab === 'design' && (
              <section className="space-y-6">
                <div className="flex items-center justify-between p-6 bg-gray-900 rounded-[2rem] text-white shadow-xl">
                  <div><h4 className="text-xs font-bold uppercase tracking-widest">Ручна верстка</h4><p className="text-[10px] opacity-60">Перетягуйте блоки мишкою на бланку</p></div>
                  <button onClick={() => setDesignMode(!designMode)} className={`p-4 rounded-2xl transition-all ${designMode ? 'bg-white text-gray-900 shadow-inner' : 'bg-white/10'}`}><CursorArrowRaysIcon className="w-6 h-6" /></button>
                </div>

                <div className="p-6 bg-white border border-gray-100 rounded-[2rem] space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Шрифт</label>
                      <select value={template.design.fontFamily} onChange={(e) => setTemplate({ ...template, design: { ...template.design, fontFamily: e.target.value as any }})} className="w-full bg-gray-50 border-none rounded-xl text-sm">
                        <option value="sans">Sans</option>
                        <option value="serif">Serif</option>
                        <option value="mono">Mono</option>
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Розмір</label>
                      <input type="number" value={template.design.baseFontSize} onChange={(e) => setTemplate({ ...template, design: { ...template.design, baseFontSize: parseInt(e.target.value) }})} className="w-full bg-gray-50 border-none rounded-xl text-sm" />
                    </div>
                  </div>
                </div>

                {/* Logo upload */}
                <div className="p-6 bg-white border border-gray-100 rounded-[2rem] space-y-3">
                  <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest block">Логотип</label>
                  <div className="flex items-center gap-4">
                    {(template.customLogoUrl || activeCompany.logoUrl) && (
                      <img src={template.customLogoUrl || activeCompany.logoUrl} alt="Logo" className="w-16 h-12 object-contain rounded border border-gray-200" />
                    )}
                    <div className="flex-1 space-y-2">
                      <label className="flex items-center gap-2 px-3 py-2 bg-gray-50 rounded-xl text-xs font-bold text-gray-600 cursor-pointer hover:bg-gray-100 border border-gray-200 transition-colors">
                        <CloudArrowUpIcon className="w-4 h-4" />
                        Завантажити лого
                        <input type="file" className="hidden" accept="image/*" onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          const reader = new FileReader();
                          reader.onload = () => setTemplate(prev => ({ ...prev, customLogoUrl: reader.result as string }));
                          reader.readAsDataURL(file);
                          e.target.value = '';
                        }} />
                      </label>
                      {template.customLogoUrl && (
                        <button onClick={() => setTemplate(prev => ({ ...prev, customLogoUrl: undefined }))} className="text-[10px] text-red-500 hover:text-red-700 font-bold">
                          ✕ Скинути лого
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Stamp upload */}
                <div className="p-6 bg-white border border-gray-100 rounded-[2rem] space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Печатка / Підпис</label>
                    <button
                      onClick={() => setTemplate(prev => ({ ...prev, showStamp: !prev.showStamp }))}
                      className={`w-10 h-5 rounded-full transition-colors relative ${template.showStamp ? 'bg-green-500' : 'bg-gray-300'}`}
                    >
                      <span className={`absolute top-0.5 w-4 h-4 bg-white rounded-full transition-transform shadow ${template.showStamp ? 'left-5' : 'left-0.5'}`} />
                    </button>
                  </div>
                  {template.showStamp && (
                    <div className="flex items-center gap-4">
                      {template.stampUrl && (
                        <img src={template.stampUrl} alt="Stamp" className="w-16 h-12 object-contain rounded border border-gray-200" />
                      )}
                      <div className="flex-1 space-y-2">
                        <label className="flex items-center gap-2 px-3 py-2 bg-gray-50 rounded-xl text-xs font-bold text-gray-600 cursor-pointer hover:bg-gray-100 border border-gray-200 transition-colors">
                          <CloudArrowUpIcon className="w-4 h-4" />
                          Завантажити печатку
                          <input type="file" className="hidden" accept="image/*" onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (!file) return;
                            const reader = new FileReader();
                            reader.onload = () => setTemplate(prev => ({ ...prev, stampUrl: reader.result as string }));
                            reader.readAsDataURL(file);
                            e.target.value = '';
                          }} />
                        </label>
                        {template.stampUrl && (
                          <button onClick={() => setTemplate(prev => ({ ...prev, stampUrl: undefined }))} className="text-[10px] text-red-500 hover:text-red-700 font-bold">
                            ✕ Скинути печатку
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </section>
            )}
            {activeTab === 'ai' && (
              <section className="space-y-6">
                {/* Step 1: Upload template */}
                <div className="bg-gradient-to-br from-indigo-900 to-black p-8 rounded-[2.5rem] text-white shadow-2xl relative overflow-hidden group">
                  <div className="relative z-10">
                    <div className="flex items-center gap-2 mb-3">
                      <span className="w-7 h-7 bg-white/20 rounded-full flex items-center justify-center text-xs font-black">1</span>
                      <h3 className="text-lg font-bold tracking-tight">Завантажити шаблон</h3>
                    </div>
                    <p className="text-[11px] text-gray-400 mb-6 leading-relaxed">Завантажте заповнений PDF або фото інвойсу. ШІ клонує верстку та очистить дані клієнта — залишиться тільки "скелет" документа.</p>
                    <label className={`flex items-center justify-center gap-3 w-full py-5 bg-white text-black rounded-2xl text-center cursor-pointer transition-all hover:scale-[1.02] shadow-xl font-bold ${importLoading ? 'opacity-50 pointer-events-none' : ''}`}>
                      {importLoading ? <ArrowPathIcon className="w-6 h-6 animate-spin" /> : <DocumentArrowUpIcon className="w-6 h-6" />}
                      <span className="text-sm">{importLoading ? 'Аналіз геометрії...' : 'Вибрати PDF / Фото'}</span>
                      <input type="file" className="hidden" accept="image/*,application/pdf" onChange={(e) => handleFileProcess(e, 'clone_layout')} />
                    </label>
                  </div>
                  <BeakerIcon className="absolute -bottom-8 -right-8 w-40 h-40 opacity-5 group-hover:opacity-10 transition-opacity" />
                </div>

                {/* Step 2: Fill data */}
                <div className="p-6 bg-white border border-gray-100 rounded-[2rem] space-y-3">
                  <div className="flex items-center gap-2">
                    <span className="w-7 h-7 bg-gray-900 text-white rounded-full flex items-center justify-center text-xs font-black">2</span>
                    <h4 className="text-sm font-bold text-gray-800">Заповнити дані</h4>
                  </div>
                  <p className="text-[11px] text-gray-400 leading-relaxed pl-9">Перейдіть на вкладку "Дані" або натисніть синхронізацію з 1С для автоматичного заповнення.</p>
                  <button onClick={() => setActiveTab('content')} className="ml-9 px-4 py-2 bg-gray-50 text-gray-600 rounded-xl text-xs font-bold hover:bg-gray-100 transition-colors border border-gray-200">
                    Перейти до Даних
                  </button>
                </div>

                {/* Step 3: Export */}
                <div className="p-6 bg-white border border-gray-100 rounded-[2rem] space-y-3">
                  <div className="flex items-center gap-2">
                    <span className="w-7 h-7 bg-gray-900 text-white rounded-full flex items-center justify-center text-xs font-black">3</span>
                    <h4 className="text-sm font-bold text-gray-800">Вигрузити</h4>
                  </div>
                  <p className="text-[11px] text-gray-400 leading-relaxed pl-9">Експортуйте готовий інвойс у потрібному форматі.</p>
                  <div className="flex gap-2 pl-9">
                    <button onClick={handleExportXML} className="px-4 py-2 bg-blue-50 text-blue-700 rounded-xl text-xs font-bold hover:bg-blue-100 transition-colors border border-blue-200 flex items-center gap-1.5">
                      <DocumentTextIcon className="w-3.5 h-3.5" />
                      XML для 1С
                    </button>
                    <button onClick={handleExportPDF} disabled={pdfExporting} className="px-4 py-2 bg-gray-900 text-white rounded-xl text-xs font-bold hover:bg-black transition-colors flex items-center gap-1.5 disabled:opacity-50">
                      <ArrowDownTrayIcon className="w-3.5 h-3.5" />
                      {pdfExporting ? 'Обробка...' : 'PDF'}
                    </button>
                  </div>
                </div>
              </section>
            )}
          </div>
        </aside>

        <main className="flex-grow overflow-y-auto bg-[#f8f9fc] p-12 flex justify-center items-start">
          <button onClick={() => setSidebarOpen(!isSidebarOpen)} className="fixed left-4 bottom-4 p-4 bg-white rounded-full shadow-2xl border border-gray-100 z-50 text-gray-400 hover:text-black transition-all no-print hover:scale-110 active:scale-95">
            <AdjustmentsVerticalIcon className={`w-6 h-6 transition-transform duration-500 ${isSidebarOpen ? '' : 'rotate-180'}`} />
          </button>
          <div className="w-full max-w-[850px] transition-all duration-700 animate-in fade-in slide-in-from-bottom-4">
            <InvoicePreview data={invoice} company={activeCompany} template={template} designMode={designMode} onTemplateUpdate={(updates) => setTemplate(prev => ({ ...prev, ...updates }))} onInvoiceUpdate={(updates) => setInvoice(prev => ({ ...prev, ...updates }))} onCompanyUpdate={(updates) => setCompanies(prev => prev.map(c => c.id === activeCompany.id ? { ...c, ...updates } : c))} />
          </div>
        </main>
      </div>

      {/* Toast Notification */}
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      {/* AI Style Prompt Dialog */}
      {promptDialog && (
        <PromptDialog
          title="ШІ Дизайн"
          message="Опишіть бажаний стиль інвойсу і AI згенерує верстку."
          placeholder="напр. 'Швейцарський модернізм', 'Мінімалізм з червоними акцентами'..."
          onConfirm={(value) => { promptDialog.resolve(value); setPromptDialog(null); }}
          onCancel={() => { promptDialog.resolve(null); setPromptDialog(null); }}
        />
      )}

      {/* Logo Choice Dialog */}
      {logoChoice && (
        <LogoChoiceDialog
          companyLogoUrl={logoChoice.companyLogoUrl}
          detectedLogoDescription={logoChoice.detectedLogoDescription}
          onChoice={(useDetected) => { logoChoice.resolve(useDetected); setLogoChoice(null); }}
        />
      )}
    </div>
  );
}

export default App;
