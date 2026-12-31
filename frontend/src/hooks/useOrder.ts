import { useCallback, useEffect, useState } from 'react';
import { ApiError } from '@/api/client';
import { getOrderByCode, type OrderDetail } from '@/api/endpoints';

export function useOrder(code: string) {
  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadOrder = useCallback(
    async (options: { silent?: boolean; signal?: AbortSignal } = {}) => {
      if (options.silent) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError(null);
      setNotFound(false);

      try {
        const data = await getOrderByCode(code, options.signal);
        setOrder(data);
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        if (err instanceof ApiError && err.status === 404) {
          setNotFound(true);
          return;
        }
        setError(err instanceof ApiError ? err.message : 'Não foi possível consultar o pedido.');
      } finally {
        if (!options.signal?.aborted) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [code],
  );

  useEffect(() => {
    const controller = new AbortController();
    void loadOrder({ signal: controller.signal });
    return () => controller.abort();
  }, [loadOrder]);

  const reload = useCallback(
    (silent = true) => loadOrder({ silent }),
    [loadOrder],
  );

  return { order, loading, refreshing, notFound, error, reload };
}
