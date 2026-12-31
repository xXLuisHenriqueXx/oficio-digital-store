import { useCallback, useEffect, useRef, useState } from 'react';

export function useCopyToClipboard(resetDelayMs = 2200) {
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const copy = useCallback(
    async (value: string) => {
      setError(null);
      try {
        await navigator.clipboard.writeText(value);
        setCopied(true);
        if (timerRef.current !== null) {
          window.clearTimeout(timerRef.current);
        }
        timerRef.current = window.setTimeout(() => {
          setCopied(false);
          timerRef.current = null;
        }, resetDelayMs);
      } catch {
        setCopied(false);
        setError('Não foi possível copiar para a área de transferência.');
      }
    },
    [resetDelayMs],
  );

  return { copied, error, copy };
}
