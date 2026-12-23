import { latestReport } from './reportRequest.js';
import { useState, useCallback, useRef } from 'react';

/**
 * Fetches a GST report via a POST request (payload-driven).
 *
 * @param {object} options
 * @param {Function} options.fetcher  (payload) => Promise<response>
 * @param {boolean}  [options.autoFetch=true]  Automatically fetch whenever payload changes
 */
export function useGstReport({ fetcher, autoFetch = false }) {
  const [state, setState] = useState({ data: null, error: null, isLoading: false, snapshot: null });
  const [run] = useState(latestReport);
  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;
  const refetch = useCallback(payload => {
    if (payload) return run(fetcherRef.current, payload, setState);
  }, [run]);
  const mutateLocal = useCallback(value => setState(prev => ({
    ...prev, data: typeof value === 'function' ? value(prev.data) : value
  })), []);
  return { ...state, refetch, mutateLocal };
}
