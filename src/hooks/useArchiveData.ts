import { useEffect, useState } from 'react';

const dataCache = new Map<string, unknown>();
const inflightRequests = new Map<string, Promise<unknown>>();

export async function fetchArchiveJson<T>(path: string): Promise<T> {
  if (dataCache.has(path)) return dataCache.get(path) as T;

  const existing = inflightRequests.get(path);
  if (existing) return existing as Promise<T>;

  const promise = fetch(`/api/data/${path}`)
    .then(async res => {
      if (!res.ok) throw new Error(`Failed to load ${path} (${res.status})`);
      const json = (await res.json()) as T;
      dataCache.set(path, json);
      return json;
    })
    .finally(() => {
      inflightRequests.delete(path);
    });

  inflightRequests.set(path, promise);
  return promise;
}

export function preloadArchiveJson(path: string): void {
  if (dataCache.has(path) || inflightRequests.has(path)) return;
  void fetchArchiveJson(path).catch(() => undefined);
}

export function useArchiveData<T>(path: string | null) {
  const [data, setData] = useState<T | null>(() =>
    path && dataCache.has(path) ? (dataCache.get(path) as T) : null
  );
  const [loading, setLoading] = useState<boolean>(() => Boolean(path && !dataCache.has(path)));
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!path) {
      setData(null);
      setLoading(false);
      setError(null);
      return;
    }

    if (dataCache.has(path)) {
      setData(dataCache.get(path) as T);
      setLoading(false);
      setError(null);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);

    fetchArchiveJson<T>(path)
      .then(json => {
        if (cancelled) return;
        setData(json);
        setLoading(false);
      })
      .catch(err => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : 'Failed to load data');
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [path]);

  return { data, loading, error };
}
