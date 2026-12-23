import React from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { ToastMessage } from '../types/restaurant';

interface ToastContainerProps {
  toasts: ToastMessage[];
  onDismiss: (id: number) => void;
}

export const ToastContainer: React.FC<ToastContainerProps> = ({ toasts, onDismiss }) => {
  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed bottom-4 right-4 z-[60] flex flex-col gap-2 w-full max-w-sm px-4 sm:px-0 no-print"
      aria-live="polite"
      aria-atomic="false"
    >
      {toasts.map((toast) => {
        const isSuccess = toast.type === 'success';
        const isError = toast.type === 'error';
        return (
          <div
            key={toast.id}
            className={`flex items-start gap-3 rounded-lg border px-4 py-3 shadow-md text-sm transition-opacity duration-150 ${
              isSuccess
                ? 'bg-[#EBF5EF] border-[#B7DBC7] text-[#145335]'
                : isError
                  ? 'bg-[#FEE2E2] border-[#F5B7B7] text-[#8F1D1D]'
                  : 'bg-white border-[#E6DDD0] text-[#231F1A]'
            }`}
          >
            {isSuccess ? (
              <CheckCircle2 className="h-4.5 w-4.5 shrink-0 mt-0.5 text-[#1F7A4D]" />
            ) : isError ? (
              <AlertCircle className="h-4.5 w-4.5 shrink-0 mt-0.5 text-[#B91C1C]" />
            ) : (
              <Info className="h-4.5 w-4.5 shrink-0 mt-0.5 text-[#D95D24]" />
            )}
            <span className="flex-1 font-medium leading-snug">{toast.text}</span>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              className="opacity-70 hover:opacity-100 cursor-pointer shrink-0"
              aria-label="Dismiss notification"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
