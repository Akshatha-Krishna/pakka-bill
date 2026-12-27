import { useEffect, useState } from 'react';
import { getTodayLocal } from '../lib/warranty';

export function useToday(): string {
  const [today, setToday] = useState(() => getTodayLocal());

  useEffect(() => {
    const refresh = () => setToday(getTodayLocal());
    const intervalId = window.setInterval(refresh, 60_000);

    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', refresh);

    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, []);

  return today;
}
