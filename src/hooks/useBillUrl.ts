import { useEffect, useState } from 'react';
import { getBillUrl } from '../lib/media';
import type { BillFile } from '../types';

export function useBillUrl(bill: BillFile | null): string | null {
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!bill) {
      setUrl(null);
      return;
    }

    let objectUrl: string | null = null;
    try {
      objectUrl = getBillUrl(bill);
      setUrl(objectUrl);
    } catch {
      setUrl(null);
    }

    return () => {
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [bill]);

  return url;
}
