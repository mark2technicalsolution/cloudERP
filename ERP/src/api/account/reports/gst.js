import apiClient from '../../common/client.js';

const GST_REPORTS_BASE = '/api/account/reports/gst';
const GST_SUMMARY_BASE = '/api/account/reports/gst';

const post = (url, payload = {}, options = {}) =>
  apiClient.post(url, payload, options).then((r) => r.data);

export const gstReportsApi = {
  getSummary: (payload = {}, options = {}) => {
    const data = payload?.data ? payload.data : payload;
    const cid = data?.companyId;
    const url = cid ? `${GST_SUMMARY_BASE}/summary?companyId=${encodeURIComponent(cid)}` : `${GST_SUMMARY_BASE}/summary`;
    return post(url, payload?.data ? payload : { data: payload }, options);
  },

  // Dashboard summary — request body is wrapped in a `data` envelope per API contract:
  // POST /api/account/reports/gst/summary?companyId=...  { "data": { companyId, branchId, gstRegistrationId, ... } }
  getSummaryDashboard: (payload = {}, options = {}) => {
    const data = payload?.data ? payload.data : payload;
    const cid = data?.companyId;
    const url = cid ? `${GST_SUMMARY_BASE}/summary?companyId=${encodeURIComponent(cid)}` : `${GST_SUMMARY_BASE}/summary`;
    return post(url, payload?.data ? payload : { data: payload }, options);
  },

  getGstr1: (payload = {}) => {
    const { page, size, sortBy, sortDirection, ...filters } = {
      page: 1, size: 500, sortBy: 'invoiceDate', sortDirection: 'DESC', ...payload
    };
    return post(`${GST_REPORTS_BASE}/gstr1`, {
      filters, pagination: { page, size }, sort: { field: sortBy, direction: sortDirection }
    });
  },

  getGstr3b: (payload = {}) => post(`${GST_REPORTS_BASE}/gstr3b`, { filters: payload }),

  getHsnSummary: (payload = {}) => post(`${GST_REPORTS_BASE}/hsn-summary`, { 
    filters: payload, 
    pagination: { page: 1, size: 500 },
    sort: { field: 'invoiceDate', direction: 'DESC' }
  }),

  getItc: (payload = {}) => post(`${GST_REPORTS_BASE}/itc`, { filters: payload }),

  reconcileGstr2b: (payload = {}) => post(`${GST_REPORTS_BASE}/gstr2b/reconcile`, payload),

  // reportName is e.g. "gstr1", "gstr3b". The export format defaults to "excel" or can be passed.
  exportReport: (reportName, payload = {}, format = 'excel') =>
    post(`${GST_REPORTS_BASE}/export/${format.toUpperCase()}?reportName=${reportName}`, payload?.data ? payload : { data: payload }, { responseType: 'blob' }),

  // Dashboard export — same `data` envelope as the summary request body.
  exportDashboard: (type, payload = {}) => {
    const data = payload?.data ? payload.data : payload;
    const cid = data?.companyId;
    const url = cid
      ? `${GST_REPORTS_BASE}/export/${type}?reportName=SUMMARY&companyId=${encodeURIComponent(cid)}`
      : `${GST_REPORTS_BASE}/export/${type}?reportName=SUMMARY`;
    return post(url, payload?.data ? payload : { data: payload }, { responseType: 'blob' });
  },
};
