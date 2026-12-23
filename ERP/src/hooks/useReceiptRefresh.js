import { useEffect } from 'react';
import { watchReceiptPosts } from './receiptPosting';

export function useReceiptRefresh(refresh) {
  useEffect(() => watchReceiptPosts(refresh), [refresh]);
}
