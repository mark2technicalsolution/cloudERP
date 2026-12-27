import { collectPages } from '../../utils/reportPages.js';
import apiClient from '../common/client.js';

/**
 * @fileoverview Opening Stock API service — Inventory module.
 *
 * Pattern: Standard CRUD.
 *   - Uses shared apiClient (Axios) with interceptors for companyId injection.
 *   - Response envelope { success, data, errors, pagination } unwrapped inline.
 *   - Filter fields serialised as flat URLSearchParams with filter. prefix.
 *   - Pageable fields serialised with pageable. prefix.
 */

export const openingStocksApi = {

  /**
   * List opening stock headers.
   * GET /api/inventory/opening-stocks
   * @param {Object} filter   - Filter fields
   * @param {Object} pageable - { page (0-indexed), size, sort[] }
   */
  getList: async (filter = {}, pageable = {}, config = {}) => {
    if (!filter.openingStockNo && !filter.status && !filter.warehouseId) {
      return openingStocksApi.getPage(filter, pageable, config);
    }
    // B05 ignores predicates. Verify matches across the company before paging.
    const rows = await collectPages(page => openingStocksApi.getPage(filter,
      { ...pageable, page, size: 100 }, config), config.signal);
    const matches = rows.filter(row =>
      (!filter.openingStockNo || String(row.openingStockNo ?? '').toLowerCase().includes(filter.openingStockNo.trim().toLowerCase())) &&
      (!filter.status || row.status === filter.status) &&
      (!filter.warehouseId || row.warehouseId === filter.warehouseId));
    const { page = 0, size = 10 } = pageable;
    const start = page * size;
    return {
      data: matches.slice(start, start + Number(size)),
      pagination: { page, size, totalElements: matches.length, totalPages: Math.ceil(matches.length / size) }
    };
  },

  getPage: async (filter, pageable, config) => {
    const params = new URLSearchParams();

    // Filter fields
    if (filter?.companyId)      params.append('filter.companyId',      filter.companyId);
    if (filter?.openingStockNo) params.append('filter.openingStockNo', filter.openingStockNo.trim());
    if (filter?.warehouseId)    params.append('filter.warehouseId',    filter.warehouseId.trim());
    if (filter?.status)         params.append('filter.status',         filter.status.trim());
    
    if (filter?.openingDateFrom) params.append('filter.openingDateFrom', filter.openingDateFrom);
    if (filter?.openingDateTo)   params.append('filter.openingDateTo',   filter.openingDateTo);
    
    if (Array.isArray(filter?.ids) && filter.ids.length > 0) {
      filter.ids.forEach(id => params.append('filter.ids', id));
    }

    // Pageable fields
    if (pageable?.page !== undefined) params.append('pageable.page', pageable.page);
    if (pageable?.size !== undefined) params.append('pageable.size', pageable.size);
    if (pageable?.sort) {
      const sorts = Array.isArray(pageable.sort) ? pageable.sort : [pageable.sort];
      sorts.forEach(s => params.append('pageable.sort', s));
    }

    const response = await apiClient.get(`/api/inventory/opening-stocks?${params.toString()}`, config);
    return response.data;
  },

  /**
   * Get single opening stock document by ID.
   * GET /api/inventory/opening-stocks/{id}
   */
  getById: async (id) => {
    const response = await apiClient.get(`/api/inventory/opening-stocks/${id}`);
    return response.data?.data || response.data;
  },

  /**
   * Preview next auto-generated opening stock document number.
   * GET /api/inventory/opening-stocks/next-number
   */
  getNextNumber: async ({ warehouseId, openingDate, companyId } = {}) => {
    const params = new URLSearchParams();
    if (warehouseId) params.append('warehouseId', warehouseId);
    if (openingDate) params.append('openingDate', openingDate);
    if (companyId) params.append('companyId', companyId);
    const qs = params.toString();
    const response = await apiClient.get(`/api/inventory/opening-stocks/next-number${qs ? `?${qs}` : ''}`);
    return response.data?.data || response.data;
  },

  /**
   * Create a new opening stock document.
   * POST /api/inventory/opening-stocks
   */
  create: async (data) => {
    // We send header + lines
    const fields = {
      openingStockNo: data.openingStockNo,
      autoGenerateNo: Boolean(data.autoGenerateNo),
      openingDate: data.openingDate,
      warehouseId: data.warehouseId,
      status: data.status,
      remarks: data.remarks,
      lines: data.lines || []
    };
    const response = await apiClient.post('/api/inventory/opening-stocks', { data: fields });
    return response.data?.data || response.data;
  },

};
