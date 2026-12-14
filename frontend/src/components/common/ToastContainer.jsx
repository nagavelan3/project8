import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import { useApp } from '../../context/AppContext';

function Toast({ toast }) {
  const { removeToast } = useApp();
  const configs = {
    success: 'bg-emerald-50 border-emerald-400 text-emerald-800',
    error:   'bg-red-50 border-red-400 text-red-800',
    warning: 'bg-yellow-50 border-yellow-400 text-yellow-800',
    info:    'bg-blue-50 border-blue-400 text-blue-800',
  };
  const cls = configs[toast.type] || configs.info;
  return (
    <div className={`slide-in flex items-start gap-3 p-4 rounded-lg border shadow-lg max-w-sm ${cls}`}>
      <p className="text-sm font-medium flex-1">{toast.message}</p>
      <button onClick={() => removeToast(toast.id)} className="text-current opacity-60 hover:opacity-100">
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}

export default function ToastContainer() {
  const { toasts } = useApp();
  if (!toasts.length) return null;
  return (
    <div className="fixed top-4 right-4 z-50 flex flex-col gap-2">
      {toasts.map((t) => <Toast key={t.id} toast={t} />)}
    </div>
  );
}
