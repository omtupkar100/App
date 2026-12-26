import React, { useEffect, useState } from 'react';
import {
  ClipboardList,
  Package,
  Plus,
  SlidersHorizontal,
  Trash2,
  Wallet,
  X,
} from 'lucide-react';
import { AppLang, Translations } from '../lib/i18n';

interface SheetTemplate {
  id: 'expenses' | 'inventory' | 'attendance' | 'custom';
  defaultTitle: Record<AppLang, string>;
  defaultTab: string;
  headers: Record<AppLang, string[]>;
}

const TEMPLATES: SheetTemplate[] = [
  {
    id: 'expenses',
    defaultTitle: { hi: 'दैनिक खर्च हिसाब', en: 'Daily Expenses' },
    defaultTab: 'Expenses',
    headers: {
      hi: ['तारीख', 'आइटम', 'श्रेणी', 'राशि (₹)', 'भुगतान तरीका', 'नोट्स'],
      en: ['Date', 'Item', 'Category', 'Amount', 'Payment Mode', 'Notes'],
    },
  },
  {
    id: 'inventory',
    defaultTitle: { hi: 'दुकान स्टॉक रजिस्टर', en: 'Shop Inventory' },
    defaultTab: 'Stock',
    headers: {
      hi: ['कोड', 'सामान का नाम', 'मात्रा', 'कीमत (₹)', 'सप्लायर', 'तारीख'],
      en: ['Item Code', 'Product', 'Quantity', 'Unit Price', 'Supplier', 'Updated'],
    },
  },
  {
    id: 'attendance',
    defaultTitle: { hi: 'उपस्थिति रजिस्टर', en: 'Attendance Log' },
    defaultTab: 'Attendance',
    headers: {
      hi: ['तारीख', 'नाम', 'पद', 'स्थिति', 'समय', 'टिप्पणी'],
      en: ['Date', 'Name', 'Role', 'Status', 'Check-in', 'Remarks'],
    },
  },
  {
    id: 'custom',
    defaultTitle: { hi: 'मेरी नई शीट', en: 'My New Sheet' },
    defaultTab: 'Data',
    headers: {
      hi: ['तारीख', 'नाम', 'विवरण'],
      en: ['Date', 'Name', 'Details'],
    },
  },
];

interface CreateSheetModalProps {
  open: boolean;
  lang: AppLang;
  t: Translations;
  creating: boolean;
  error: string | null;
  onClose: () => void;
  onCreate: (title: string, tabName: string, columns: string[]) => void;
}

export function CreateSheetModal({
  open,
  lang,
  t,
  creating,
  error,
  onClose,
  onCreate,
}: CreateSheetModalProps) {
  const [selectedTemplate, setSelectedTemplate] = useState<SheetTemplate['id']>('expenses');
  const [sheetTitle, setSheetTitle] = useState(TEMPLATES[0].defaultTitle[lang]);
  const [tabName, setTabName] = useState(TEMPLATES[0].defaultTab);
  const [columns, setColumns] = useState<string[]>(TEMPLATES[0].headers[lang]);

  useEffect(() => {
    if (!open) return;
    const tpl = TEMPLATES.find((item) => item.id === selectedTemplate) ?? TEMPLATES[0];
    setSheetTitle(tpl.defaultTitle[lang]);
    setTabName(tpl.defaultTab);
    setColumns([...tpl.headers[lang]]);
  }, [open, selectedTemplate, lang]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !creating) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, creating, onClose]);

  if (!open) return null;

  const getTemplateIcon = (id: SheetTemplate['id']) => {
    switch (id) {
      case 'expenses':
        return <Wallet className="w-5 h-5" />;
      case 'inventory':
        return <Package className="w-5 h-5" />;
      case 'attendance':
        return <ClipboardList className="w-5 h-5" />;
      case 'custom':
        return <SlidersHorizontal className="w-5 h-5" />;
    }
  };

  const getTemplateLabel = (id: SheetTemplate['id']) => {
    switch (id) {
      case 'expenses':
        return { title: t.templateExpenses, desc: t.templateExpensesDesc };
      case 'inventory':
        return { title: t.templateInventory, desc: t.templateInventoryDesc };
      case 'attendance':
        return { title: t.templateAttendance, desc: t.templateAttendanceDesc };
      case 'custom':
        return { title: t.templateCustom, desc: t.templateCustomDesc };
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedTitle = sheetTitle.trim();
    const cleanCols = columns.map((c) => c.trim()).filter(Boolean);
    if (!trimmedTitle) return;
    onCreate(trimmedTitle, tabName.trim() || 'Sheet1', cleanCols);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 backdrop-blur-[2px] p-0 sm:p-4 animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-sheet-title"
      onClick={() => {
        if (!creating) onClose();
      }}
    >
      <div
        className="w-full sm:max-w-xl max-h-[92dvh] flex flex-col bg-white rounded-t-3xl sm:rounded-2xl border border-[#e4e7ec] shadow-xl animate-sheet-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="pt-3 sm:hidden">
          <div className="w-10 h-1 bg-slate-200 rounded-full mx-auto" />
        </div>

        <div className="px-5 sm:px-6 py-4 border-b border-[#e4e7ec] flex items-center justify-between gap-3 shrink-0">
          <div>
            <h2 id="create-sheet-title" className="text-base font-semibold text-slate-900">
              {t.createNewSheet}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">{t.createSheetSubtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={creating}
            aria-label={t.close}
            className="min-h-[40px] min-w-[40px] -mr-2 flex items-center justify-center rounded-xl text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col min-h-0 flex-1">
          <div className="px-5 sm:px-6 py-5 space-y-5 overflow-y-auto flex-1">
            <div>
              <p className="text-sm font-medium text-slate-700 mb-2.5">{t.templatesTitle}</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {TEMPLATES.map((tpl) => {
                  const active = selectedTemplate === tpl.id;
                  const meta = getTemplateLabel(tpl.id);
                  return (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => setSelectedTemplate(tpl.id)}
                      className={`text-left p-3.5 rounded-xl border transition-all min-h-[44px] flex items-start gap-3 ${
                        active
                          ? 'border-[#0f7b55] bg-[#ecf8f3] text-slate-900'
                          : 'border-[#e4e7ec] bg-white text-slate-700 hover:bg-[#f6f7f9]'
                      }`}
                    >
                      <span
                        className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                          active
                            ? 'bg-[#0f7b55] text-white'
                            : 'bg-[#f6f7f9] text-slate-600'
                        }`}
                      >
                        {getTemplateIcon(tpl.id)}
                      </span>
                      <span className="min-w-0">
                        <span className="block text-sm font-semibold truncate">{meta.title}</span>
                        <span className="block text-xs text-slate-500 mt-0.5 line-clamp-2">
                          {meta.desc}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="new-sheet-title"
                  className="block text-sm font-medium text-slate-700 mb-1.5"
                >
                  {t.sheetTitleLabel}
                </label>
                <input
                  id="new-sheet-title"
                  type="text"
                  required
                  value={sheetTitle}
                  onChange={(e) => setSheetTitle(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-[#d0d5dd] bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-[#0f7b55] focus:ring-2 focus:ring-[#0f7b55]/15 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="new-sheet-tab"
                  className="block text-sm font-medium text-slate-700 mb-1.5"
                >
                  {t.tabNameLabel}
                </label>
                <input
                  id="new-sheet-tab"
                  type="text"
                  required
                  value={tabName}
                  onChange={(e) => setTabName(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-[#d0d5dd] bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-[#0f7b55] focus:ring-2 focus:ring-[#0f7b55]/15 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-slate-700">{t.columnsLabel}</span>
                <button
                  type="button"
                  onClick={() => setColumns((prev) => [...prev, ''])}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#0f7b55] hover:text-[#0b5e41] min-h-[36px] px-2 rounded-lg hover:bg-[#ecf8f3] transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  {t.addColumn}
                </button>
              </div>
              <div className="space-y-2">
                {columns.map((col, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      type="text"
                      value={col}
                      onChange={(e) => {
                        const next = [...columns];
                        next[idx] = e.target.value;
                        setColumns(next);
                      }}
                      placeholder={t.colFallback(idx)}
                      className="flex-1 min-h-[42px] rounded-xl border border-[#d0d5dd] bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#0f7b55] focus:ring-2 focus:ring-[#0f7b55]/15 focus:outline-none"
                    />
                    {columns.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setColumns((prev) => prev.filter((_, i) => i !== idx))}
                        aria-label={t.delete}
                        className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
              <p className="text-xs text-slate-500 mt-2">{t.columnsHint}</p>
            </div>

            {error && (
              <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl px-3.5 py-2.5">
                {error}
              </p>
            )}
          </div>

          <div className="px-5 sm:px-6 py-4 pb-safe border-t border-[#e4e7ec] bg-white rounded-b-2xl flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onClose}
              disabled={creating}
              className="min-h-[44px] px-5 rounded-xl border border-[#e4e7ec] bg-white text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
            >
              {t.cancel}
            </button>
            <button
              type="submit"
              disabled={creating || !sheetTitle.trim()}
              className="min-h-[44px] px-5 rounded-xl bg-[#0f7b55] text-white text-sm font-semibold hover:bg-[#0b5e41] active:scale-[0.99] transition-all disabled:opacity-60"
            >
              {creating ? t.creating : t.createButton}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
