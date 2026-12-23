const posted = 'erp:receipt-posted';

export async function postReceipt(client, id) {
  const result = await client.post('/api/account/receipts/' + id + '/post');
  if (typeof window !== 'undefined' && result?.data?.success !== false) window.dispatchEvent(new Event(posted));
  return result;
}

export function watchReceiptPosts(refresh) {
  const listener = () => Promise.resolve().then(() => refresh()).catch(() => {
    console.warn('Could not refresh after receipt posting');
  });
  window.addEventListener(posted, listener);
  return () => window.removeEventListener(posted, listener);
}
