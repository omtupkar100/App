import { useEffect } from 'react';
import { AlertTriangle, CheckCircle2, X } from 'lucide-react';

interface ConfirmModalProps {
  open: boolean;
  title: string;
  description: string;
  previewItems?: Array<{ label: string; value: string }>;
  confirmLabel: string;
  cancelLabel: string;
  destructive?: boolean;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmModal({
  open,
  title,
  description,
  previewItems,
  confirmLabel,
  cancelLabel,
  destructive = false,
  busy = false,
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !busy) {
        onCancel();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, busy, onCancel]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 backdrop-blur-[2px] p-0 sm:p-4 animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
      onClick={() => {
        if (!busy) onCancel();
      }}
    >
      <div
        className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-2xl border border-[#e4e7ec] shadow-xl p-5 sm:p-6 pb-safe animate-sheet-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1 bg-slate-200 rounded-full mx-auto mb-4 sm:hidden" />

        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                destructive ? 'bg-red-50 text-red-700' : 'bg-[#ecf8f3] text-[#0f7b55]'
              }`}
            >
              {destructive ? (
                <AlertTriangle className="w-5 h-5" />
              ) : (
                <CheckCircle2 className="w-5 h-5" />
              )}
            </div>
            <div>
              <h2
                id="confirm-modal-title"
                className="text-base font-semibold text-slate-900 leading-snug"
              >
                {title}
              </h2>
              <p className="text-sm text-slate-600 mt-1 leading-relaxed">{description}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            aria-label={cancelLabel}
            className="min-h-[40px] min-w-[40px] -mr-2 -mt-2 flex items-center justify-center rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors focus-visible:outline-2 focus-visible:outline-[#0f7b55]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {previewItems && previewItems.length > 0 && (
          <div className="mt-4 rounded-xl bg-[#f6f7f9] border border-[#e4e7ec] divide-y divide-[#e4e7ec] max-h-48 overflow-y-auto">
            {previewItems.map((item, idx) => (
              <div
                key={`${item.label}-${idx}`}
                className="px-3.5 py-2.5 flex items-baseline justify-between gap-4 text-sm"
              >
                <span className="text-slate-500 shrink-0 max-w-[42%] truncate">
                  {item.label}
                </span>
                <span className="text-slate-900 font-medium text-right break-words tabular-nums">
                  {item.value || '—'}
                </span>
              </div>
            ))}
          </div>
        )}

        <div className="mt-5 flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            className="min-h-[44px] px-5 rounded-xl border border-[#e4e7ec] bg-white text-sm font-medium text-slate-700 hover:bg-slate-50 active:scale-[0.99] transition-all whitespace-nowrap focus-visible:outline-2 focus-visible:outline-[#0f7b55]"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={busy}
            className={`min-h-[44px] px-5 rounded-xl text-sm font-semibold text-white active:scale-[0.99] transition-all whitespace-nowrap disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 ${
              destructive
                ? 'bg-red-600 hover:bg-red-700 focus-visible:outline-red-600'
                : 'bg-[#0f7b55] hover:bg-[#0b5e41] focus-visible:outline-[#0f7b55]'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
