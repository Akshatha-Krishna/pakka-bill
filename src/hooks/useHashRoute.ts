import { useEffect, useMemo, useState } from 'react';

export type Route =
  | { name: 'home' }
  | { name: 'new' }
  | { name: 'edit'; id: string }
  | { name: 'detail'; id: string }
  | { name: 'broken'; purchaseId?: string }
  | { name: 'backup' }
  | { name: 'not-found' };

function safeDecode(value: string): string | null {
  try {
    return decodeURIComponent(value);
  } catch {
    return null;
  }
}

export function parseRoute(hash: string): Route {
  const path = hash.replace(/^#\/?/, '').replace(/\/+$/, '');

  if (path === '') {
    return { name: 'home' };
  }
  if (path === 'new') {
    return { name: 'new' };
  }
  if (path === 'broken') {
    return { name: 'broken' };
  }
  if (path === 'backup') {
    return { name: 'backup' };
  }

  const parts = path.split('/');
  if (parts.length === 2) {
    const id = safeDecode(parts[1]);
    if (id) {
      if (parts[0] === 'purchase') {
        return { name: 'detail', id };
      }
      if (parts[0] === 'edit') {
        return { name: 'edit', id };
      }
      if (parts[0] === 'broken') {
        return { name: 'broken', purchaseId: id };
      }
    }
  }

  return { name: 'not-found' };
}

export function useHashRoute(): Route {
  const [hash, setHash] = useState(() => window.location.hash);

  useEffect(() => {
    const handleChange = () => setHash(window.location.hash);
    window.addEventListener('hashchange', handleChange);
    return () => window.removeEventListener('hashchange', handleChange);
  }, []);

  return useMemo(() => parseRoute(hash), [hash]);
}
