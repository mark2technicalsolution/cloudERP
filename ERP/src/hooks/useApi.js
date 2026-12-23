import { runMutation, inventoryUpdate } from './mutation.js';
import { useState, useEffect, useCallback, useRef } from 'react';

export function useApiQuery(apiFunction, params = null, options = {}) {
  const [data, setData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const apiFunctionRef = useRef(apiFunction);
  useEffect(() => {
    apiFunctionRef.current = apiFunction;
  }, [apiFunction]);

  const abortControllerRef = useRef(null);

  const fetchData = useCallback(async () => {
    const safeOptions = { skip: false, enabled: true, withSignal: false, ...options };
    if (safeOptions.skip || safeOptions.enabled === false) {
      setIsLoading(false);
      return;
    }

    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    abortControllerRef.current = new AbortController();
    const signal = abortControllerRef.current.signal;

    setIsLoading(true);
    setError(null);
    try {
      const fn = apiFunctionRef.current;
      const args = Array.isArray(params) ? [...params] : [params];
      // Only opt in clients accepting a trailing transport config.
      if (safeOptions.withSignal) args.push({ signal });
      const result = await fn(...args);
      if (!signal.aborted) {
        setData(result);
      }
      return result;
    } catch (err) {
      if (signal.aborted || err?.name === 'CanceledError' || err?.name === 'AbortError') {
        return;
      }
      setError(err);
      throw err;
    } finally {
      if (!signal.aborted) {
        setIsLoading(false);
      }
    }
  }, [JSON.stringify(params), JSON.stringify(options)]);

  useEffect(() => {
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, []);

  useEffect(() => {
    fetchData().catch(() => {}); // Errors are exposed through query state.
    return () => abortControllerRef.current?.abort();
  }, [fetchData]);

  // When company context changes, invalidate previous company data and refetch
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleCompanyChange = () => {
      setData(null);
      fetchData().catch(() => {});
    };
    window.addEventListener('app:company-changed', handleCompanyChange);
    return () => {
      window.removeEventListener('app:company-changed', handleCompanyChange);
    };
  }, [fetchData]);

  return { data, isLoading, isFetching: isLoading, error, refetch: fetchData, mutateLocal: setData };
}

export function useInventoryUpdate(update, options = {}) {
  return useApiMutation(inventoryUpdate(update), options);
}

export function useApiMutation(apiFunction, options = {}) {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  const mutateAsync = (params, callbacks = {}) => {
    const promise = (async () => {
      setIsLoading(true);
      setError(null);
      try {
        return await runMutation(apiFunction, params, options, callbacks);
      } catch (err) {
        setError(err);
        throw err;
      } finally {
        setIsLoading(false);
      }
    })();
    // Attach unwrap method so .unwrap() works
    return Object.assign(promise, { unwrap: () => promise });
  };

  const mutate = (params, callbacks = {}) => {
    // Fire-and-forget callers receive errors through callbacks and hook state.
    mutateAsync(params, callbacks).catch(() => {});
  };

  const unwrap = (params) => mutateAsync(params);

  // Return a hybrid array/object so both RTK Query and React Query styles work
  const tuple = Object.assign(
    [mutateAsync, { isLoading, error, unwrap }],
    { mutateAsync, mutate, isLoading, isPending: isLoading, error, unwrap }
  );
  return tuple;
}
