import { parseLocalDate } from './warranty';

const longDateFormatter = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

export function formatLongDate(isoDate: string): string {
  const date = parseLocalDate(isoDate);
  return date ? longDateFormatter.format(date) : isoDate;
}
