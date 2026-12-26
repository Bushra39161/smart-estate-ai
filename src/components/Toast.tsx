import React from 'react';
import { CheckCircle2, Info, AlertCircle } from 'lucide-react';
import { useApp } from '../context/AppContext';

export const Toast: React.FC = () => {
  const { toast } = useApp();
  if (!toast) return null;

  const palette =
    toast.tone === 'error'
      ? 'bg-[#7F1D1D] text-white border-[#991B1B]'
      : toast.tone === 'info'
        ? 'bg-[#1C1F1D] text-[#FBF8F1] border-[#C89B3C]/50'
        : 'bg-[#0E2B20] text-[#FBF8F1] border-[#C89B3C]';

  return (
    <div className="fixed bottom-5 right-5 z-[100] max-w-sm animate-[fadeIn_0.18s_ease-out]">
      <div className={`flex items-center gap-3 px-4 py-3 rounded-xl border shadow-lg text-sm ${palette}`}>
        {toast.tone === 'error' ? (
          <AlertCircle className="w-4 h-4 shrink-0 text-red-200" />
        ) : toast.tone === 'info' ? (
          <Info className="w-4 h-4 shrink-0 text-[#DFB75B]" />
        ) : (
          <CheckCircle2 className="w-4 h-4 shrink-0 text-[#DFB75B]" />
        )}
        <span className="font-medium leading-snug">{toast.message}</span>
      </div>
    </div>
  );
};
