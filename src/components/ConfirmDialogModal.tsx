import React from 'react';
import { AlertTriangle, Loader2, X } from 'lucide-react';

export interface ConfirmDialogState {
  title: string;
  description: string;
  details?: string[];
  confirmLabel: string;
  cancelLabel?: string;
  variant?: 'default' | 'danger';
  onConfirm: () => Promise<void> | void;
}

interface ConfirmDialogModalProps {
  dialog: ConfirmDialogState | null;
  isProcessing: boolean;
  onClose: () => void;
}

export const ConfirmDialogModal: React.FC<ConfirmDialogModalProps> = ({
  dialog,
  isProcessing,
  onClose,
}) => {
  if (!dialog) return null;

  const isDanger = dialog.variant === 'danger';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      className="no-print fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-[1px]"
    >
      <div className="w-full max-w-md bg-white border border-[#D6CEBE] rounded-xl shadow-lg p-6 space-y-4 text-black">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div
              className={`p-2 rounded-lg border shrink-0 ${
                isDanger
                  ? 'bg-red-50 border-red-300'
                  : 'bg-[#EEF4EF] border-[#14532D]/30'
              }`}
            >
              <AlertTriangle className="w-4 h-4 text-black" />
            </div>
            <h3
              id="confirm-dialog-title"
              className="font-serif text-lg font-semibold text-black leading-snug"
            >
              {dialog.title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isProcessing}
            aria-label="Tutup dialog"
            className="p-1 text-black hover:bg-[#F3EFE6] rounded-md disabled:opacity-50 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-sm text-black leading-relaxed">{dialog.description}</p>

        {dialog.details && dialog.details.length > 0 && (
          <ul className="bg-[#FBF9F5] border border-[#E5DFD3] rounded-lg px-4 py-3 space-y-1.5 text-xs text-black list-disc list-inside">
            {dialog.details.map((item, idx) => (
              <li key={idx}>{item}</li>
            ))}
          </ul>
        )}

        <div className="pt-2 flex flex-wrap items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            disabled={isProcessing}
            className="px-4 py-2 text-xs font-medium text-black bg-[#FBF9F5] border border-[#D6CEBE] rounded-lg hover:bg-[#F3EFE6] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {dialog.cancelLabel || 'Batal'}
          </button>
          <button
            type="button"
            onClick={() => dialog.onConfirm()}
            disabled={isProcessing}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-black rounded-lg border disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              isDanger
                ? 'bg-red-100 border-red-400 hover:bg-red-200'
                : 'bg-[#DCE9DF] border-[#14532D] hover:bg-[#CBE0D0]'
            }`}
          >
            {isProcessing && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            <span>{isProcessing ? 'Memproses...' : dialog.confirmLabel}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
