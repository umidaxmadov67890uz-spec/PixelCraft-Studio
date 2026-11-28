import { useEffect } from 'react';
import { CheckCircle2, Info, XCircle } from 'lucide-react';
import { useEditorStore } from '../../store/editorStore';
import styles from './Toast.module.css';

export function Toast() {
  const toast = useEditorStore((s) => s.toast);
  const clear = useEditorStore((s) => s.clearToast);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => clear(toast.id), 2400);
    return () => window.clearTimeout(t);
  }, [toast, clear]);

  if (!toast) return null;
  const Icon = toast.tone === 'success' ? CheckCircle2 : toast.tone === 'error' ? XCircle : Info;
  return (
    <div key={toast.id} className={`${styles.toast} ${styles[toast.tone]}`} role="status" aria-live="polite">
      <Icon size={17} />
      {toast.message}
    </div>
  );
}
