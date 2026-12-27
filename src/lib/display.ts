import type { Language } from '../types';
import { parseLocalDate } from './warranty';

const longDateFormatter = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

export const HINDI_MONTHS = [
  'जनवरी',
  'फ़रवरी',
  'मार्च',
  'अप्रैल',
  'मई',
  'जून',
  'जुलाई',
  'अगस्त',
  'सितंबर',
  'अक्टूबर',
  'नवंबर',
  'दिसंबर',
] as const;

export function formatLongDate(
  isoDate: string,
  language: Language = 'en',
): string {
  const date = parseLocalDate(isoDate);
  if (!date) {
    return isoDate;
  }
  if (language === 'hi') {
    return `${date.getDate()} ${HINDI_MONTHS[date.getMonth()]} ${date.getFullYear()}`;
  }
  return longDateFormatter.format(date);
}
