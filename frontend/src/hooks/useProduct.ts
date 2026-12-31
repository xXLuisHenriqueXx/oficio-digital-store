import { useCallback, useEffect, useState } from 'react';
import { ApiError } from '@/api/client';
import { getProductBySlug, type Product } from '@/api/endpoints';

export function useProduct(slug: string) {
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadProduct = useCallback(
    async (signal?: AbortSignal) => {
      setLoading(true);
      setError(null);
      setNotFound(false);

      try {
        const data = await getProductBySlug(slug, signal);
        setProduct(data);
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        if (err instanceof ApiError && err.status === 404) {
          setNotFound(true);
          return;
        }
        setError(
          err instanceof ApiError ? err.message : 'Não foi possível carregar o produto.',
        );
      } finally {
        if (!signal?.aborted) {
          setLoading(false);
        }
      }
    },
    [slug],
  );

  useEffect(() => {
    const controller = new AbortController();
    void loadProduct(controller.signal);
    return () => controller.abort();
  }, [loadProduct]);

  const reload = useCallback(() => loadProduct(), [loadProduct]);

  return { product, loading, notFound, error, reload };
}
