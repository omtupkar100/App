import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { Translations } from '../lib/i18n';

interface RowEditorSheetProps {
  open: boolean;
  mode: 'add' | 'edit' | 'headers';
  headers: string[];
  initialValues: string[];
  rowNumber?: number;
  t: Translations;
  onClose: () => void;
  onSubmit: (values: string[]) => void;
}

export function RowEditorSheet({
  open,
  mode,
  headers,
  initialValues,
  rowNumber,
  t,
  onClose,
  onSubmit,
}: RowEditorSheetProps) {
  const [values, setValues] = useState<string[]>([]);
  const [customHeadersText, setCustomHeadersText] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (mode === 'headers') {
      setCustomHeadersText(
        headers.length > 0 ? headers.join(', ') : ''
      );
    } else {
      setValues(headers.map((_, idx) => initialValues[idx] ?? ''));
    }
  }, [open, mode, headers, initialValues]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const title =
    mode === 'headers'
      ? t.setupHeadersAction
      : mode === 'edit'
        ? `${t.editRow}${rowNumber ? ` #${rowNumber}` : ''}`
        : t.addRow;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === 'headers') {
      const parsed = customHeadersText
        .split(',')
        .map((h) => h.trim())
        .filter(Boolean);
      if (parsed.length === 0) {
        setError(t.fieldRequiredError);
        return;
      }
      onSubmit(parsed);
      return;
    }

    const hasAnyValue = values.some((v) => v.trim().length > 0);
    if (!hasAnyValue) {
      setError(t.fieldRequiredError);
      return;
    }
    onSubmit(values);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 backdrop-blur-[2px] p-0 sm:p-4 animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="row-editor-title"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg max-h-[90dvh] flex flex-col bg-white rounded-t-3xl sm:rounded-2xl border border-[#e4e7ec] shadow-xl animate-sheet-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="pt-3 sm:hidden">
          <div className="w-10 h-1 bg-slate-200 rounded-full mx-auto" />
        </div>

        <div className="px-5 sm:px-6 py-4 border-b border-[#e4e7ec] flex items-center justify-between gap-3 shrink-0">
          <h2 id="row-editor-title" className="text-base font-semibold text-slate-900">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="min-h-[40px] min-w-[40px] -mr-2 flex items-center justify-center rounded-xl text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col min-h-0 flex-1">
          <div className="px-5 sm:px-6 py-5 space-y-4 overflow-y-auto flex-1">
            {mode === 'headers' ? (
              <div>
                <label
                  htmlFor="custom-headers-input"
                  className="block text-sm font-medium text-slate-700 mb-1.5"
                >
                  {t.columnsLabel}
                </label>
                <textarea
                  id="custom-headers-input"
                  rows={3}
                  value={customHeadersText}
                  onChange={(e) => {
                    setCustomHeadersText(e.target.value);
                    setError(null);
                  }}
                  placeholder="Date, Item, Category, Amount, Notes"
                  className="w-full rounded-xl border border-[#d0d5dd] bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0f7b55] focus:ring-2 focus:ring-[#0f7b55]/15 focus:outline-none"
                />
                <p className="text-xs text-slate-500 mt-1.5">{t.columnsHint}</p>
              </div>
            ) : (
              headers.map((header, idx) => {
                const inputId = `row-field-${idx}`;
                const labelText = header.trim() || t.colFallback(idx);
                return (
                  <div key={`${labelText}-${idx}`}>
                    <label
                      htmlFor={inputId}
                      className="block text-sm font-medium text-slate-700 mb-1.5"
                    >
                      {labelText}
                    </label>
                    <input
                      id={inputId}
                      type="text"
                      value={values[idx] ?? ''}
                      onChange={(e) => {
                        const next = [...values];
                        next[idx] = e.target.value;
                        setValues(next);
                        setError(null);
                      }}
                      className="w-full min-h-[44px] rounded-xl border border-[#d0d5dd] bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0f7b55] focus:ring-2 focus:ring-[#0f7b55]/15 focus:outline-none tabular-nums"
                    />
                  </div>
                );
              })
            )}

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
              className="min-h-[44px] px-5 rounded-xl border border-[#e4e7ec] bg-white text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
            >
              {t.cancel}
            </button>
            <button
              type="submit"
              className="min-h-[44px] px-5 rounded-xl bg-[#0f7b55] text-white text-sm font-semibold hover:bg-[#0b5e41] active:scale-[0.99] transition-all"
            >
              {mode === 'add' ? t.addRow : t.save}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
