import type { ComplaintLanguage } from '../types';

const EMAIL_PATTERN = /^[^\s@?&#/]+@[^\s@?&#/]+\.[^\s@?&#/]+$/;
const INDIAN_MOBILE_PATTERN = /^[6-9]\d{9}$/;
const INDIA_COUNTRY_CODE_MOBILE_PATTERN = /^91[6-9]\d{9}$/;

export function getEmailRecipient(contact: string): string | null {
  const trimmed = contact.trim();
  if (trimmed === '' || !EMAIL_PATTERN.test(trimmed)) {
    return null;
  }
  return trimmed;
}

export function getWhatsAppNumber(contact: string): string | null {
  const trimmed = contact.trim();
  if (trimmed === '') {
    return null;
  }

  const digits = trimmed.replace(/\D/g, '');
  if (digits === '') {
    return null;
  }

  if (digits.startsWith('1800')) {
    return null;
  }

  let local = digits;
  if (local.length === 11 && local.startsWith('0')) {
    local = local.slice(1);
  }

  if (INDIAN_MOBILE_PATTERN.test(local)) {
    return `91${local}`;
  }
  if (INDIA_COUNTRY_CODE_MOBILE_PATTERN.test(local)) {
    return local;
  }

  return null;
}

export function getComplaintSubject(
  itemName: string,
  language: ComplaintLanguage,
): string {
  const trimmed = itemName.trim();
  if (language === 'hi') {
    return trimmed
      ? `${trimmed} की मरम्मत के लिए अनुरोध`
      : 'मरम्मत के लिए अनुरोध';
  }
  return trimmed ? `Repair request for ${trimmed}` : 'Repair request';
}

export function buildWhatsAppLink(contact: string, message: string): string {
  const number = getWhatsAppNumber(contact);
  const base = number === null ? 'https://wa.me/' : `https://wa.me/${number}`;
  return `${base}?text=${encodeURIComponent(message)}`;
}

export function buildMailtoLink(
  contact: string,
  subject: string,
  message: string,
): string {
  const recipient = getEmailRecipient(contact);
  const query = `subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(message)}`;
  return recipient === null ? `mailto:?${query}` : `mailto:${recipient}?${query}`;
}
