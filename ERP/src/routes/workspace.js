export function workspacePath(companyId, path) {
  return (companyId ? '/company/' + encodeURIComponent(companyId) : '') + '/' + path;
}

const links = new Map([['accounts', 'accounts/dashboard'], ['inventory', 'inventory/dashboard']]);
for (const path of ['accounts/transactions/sales', 'accounts/transactions/receipts',
  'accounts/transactions/payments', 'accounts/transactions/payment-vouchers',
  'accounts/masters/customers', 'accounts/masters/vendors', 'inventory/products', 'inventory/stock-adjustments']) {
  links.set(path, path);
}

export function workspaceCrumbs(pathname) {
  const parts = pathname.split('/').filter(Boolean);
  const company = parts[0] === 'company' ? parts.splice(0, 2)[1] : null;
  if (parts[0] === 'super-admin') parts.shift();
  return parts.map((part, index) => {
    const key = parts.slice(0, index + 1).join('/');
    const label = /^\d+$/.test(part) || part.length > 24 ? 'Details'
      : part.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
    return { key, label, url: links.has(key) ? workspacePath(company, links.get(key)) : null };
  });
}
