import { useCallback, useEffect, useRef, useState } from 'react';

export type ToastTone = 'default' | 'error';
export type ToastState = { id: number; message: string; tone: ToastTone };

export function useToast() {
  const [toast, setToast] = useState<ToastState | null>(null);
  const timerRef = useRef<number | undefined>(undefined);
  const idRef = useRef(0);

  const showToast = useCallback((message: string, tone: ToastTone = 'default') => {
    idRef.current += 1;
    const id = idRef.current;
    setToast({ id, message, tone });
    window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      setToast((current) => (current && current.id === id ? null : current));
    }, 3000);
  }, []);

  useEffect(() => () => window.clearTimeout(timerRef.current), []);

  return { toast, showToast };
}
