import { CheckCircle2, Info, AlertTriangle, X } from 'lucide-react';
import { useLocation } from 'react-router-dom';
import { STOREFRONT_THEME } from '../config/themeConfig';
import { useStore } from '../context/StoreContext';

export function ToastBanner() {
  const { toast, clearToast } = useStore();
  const { pathname } = useLocation();
  if (!toast) return null;

  const themeAttr = pathname.startsWith('/admin') ? 'navy-blue' : STOREFRONT_THEME;

  const Icon =
    toast.tone === 'error'
      ? AlertTriangle
      : toast.tone === 'info'
        ? Info
        : CheckCircle2;

  return (
    <div
      data-theme={themeAttr}
      role="status"
      aria-live="polite"
      className="fixed bottom-5 right-5 z-50 max-w-sm bg-[var(--bt-dark)] text-white px-4 py-3 rounded-xl shadow-lg border border-[var(--bt-dark-border)] flex items-center gap-3"
    >
      <Icon
        className={`w-4 h-4 shrink-0 ${
          toast.tone === 'error'
            ? 'text-red-400'
            : toast.tone === 'info'
              ? 'text-[var(--bt-dark-accent-text)]'
              : 'text-emerald-400'
        }`}
        aria-hidden="true"
      />
      <p className="text-sm font-medium flex-1">{toast.text}</p>
      <button
        type="button"
        onClick={clearToast}
        aria-label="Dismiss notification"
        className="text-slate-400 hover:text-white p-1 rounded"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}
