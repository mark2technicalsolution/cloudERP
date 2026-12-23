export function latestReport() {
  let version = 0;
  return async (fetcher, payload, publish) => {
    const request = ++version;
    const snapshot = { ...payload };
    publish({ data: null, error: null, isLoading: true, snapshot });
    try {
      const data = await fetcher({ ...snapshot });
      if (data == null || data.success === false) throw new Error(data?.message || 'Report unavailable');
      if (request === version) publish({ data, error: null, isLoading: false, snapshot });
    } catch (err) {
      if (request === version) publish({
        data: null, error: err?.response?.data?.message || err?.message || 'Report unavailable',
        isLoading: false, snapshot
      });
    }
  };
}

export function sameReport(snapshot, payload) {
  return !!snapshot && JSON.stringify(snapshot) === JSON.stringify(payload);
}
