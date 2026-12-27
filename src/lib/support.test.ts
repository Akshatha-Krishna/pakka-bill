import { describe, expect, it } from 'vitest';
import {
  buildMailtoLink,
  buildWhatsAppLink,
  getComplaintSubject,
  getEmailRecipient,
  getWhatsAppNumber,
} from './support';

describe('getWhatsAppNumber', () => {
  it('adds 91 to 10-digit Indian mobile numbers', () => {
    expect(getWhatsAppNumber('9876543210')).toBe('919876543210');
    expect(getWhatsAppNumber('98765 43210')).toBe('919876543210');
    expect(getWhatsAppNumber('09876543210')).toBe('919876543210');
  });

  it('keeps a country code when already present', () => {
    expect(getWhatsAppNumber('+91 98765 43210')).toBe('919876543210');
    expect(getWhatsAppNumber('91-98765-43210')).toBe('919876543210');
  });

  it('rejects toll-free, landline, email, and unusable contacts', () => {
    expect(getWhatsAppNumber('1800 123 4567')).toBeNull();
    expect(getWhatsAppNumber('1800-123-4567')).toBeNull();
    expect(getWhatsAppNumber('+91 1800 123 4567')).toBeNull();
    expect(getWhatsAppNumber('022 1234 5678')).toBeNull();
    expect(getWhatsAppNumber('12345')).toBeNull();
    expect(getWhatsAppNumber('care@brand.in')).toBeNull();
    expect(getWhatsAppNumber('')).toBeNull();
    expect(getWhatsAppNumber('   ')).toBeNull();
  });
});

describe('getEmailRecipient', () => {
  it('accepts valid email addresses', () => {
    expect(getEmailRecipient('care@brand.in')).toBe('care@brand.in');
    expect(getEmailRecipient('  support@acme.co.in  ')).toBe('support@acme.co.in');
  });

  it('rejects phone numbers and malformed addresses', () => {
    expect(getEmailRecipient('9876543210')).toBeNull();
    expect(getEmailRecipient('1800 123 4567')).toBeNull();
    expect(getEmailRecipient('care@brand')).toBeNull();
    expect(getEmailRecipient('care brand@in')).toBeNull();
    expect(getEmailRecipient('')).toBeNull();
  });
});

describe('buildWhatsAppLink', () => {
  const message = 'नमस्ते,\nमेरा सामान खराब है।\nHello & thanks?';
  const encodedHindi =
    '%E0%A4%A8%E0%A4%AE%E0%A4%B8%E0%A5%8D%E0%A4%A4%E0%A5%87';

  it('links to the mobile number and encodes Hindi and line breaks', () => {
    const link = buildWhatsAppLink('98765 43210', message);
    expect(link.startsWith('https://wa.me/919876543210?text=')).toBe(true);
    expect(link).toContain(encodedHindi);
    expect(link).toContain('%0A');
    expect(link).not.toContain('\n');
    expect(link).not.toContain('नमस्ते');
    const parsed = new URL(link);
    expect(parsed.searchParams.get('text')).toBe(message);
  });

  it('opens WhatsApp without a recipient for a 1800 toll-free number', () => {
    const link = buildWhatsAppLink('1800 123 4567', message);
    expect(link.startsWith('https://wa.me/?text=')).toBe(true);
    expect(new URL(link).pathname).toBe('/');
    expect(new URL(link).searchParams.get('text')).toBe(message);
  });

  it('opens WhatsApp without a recipient when the contact is unusable', () => {
    const link = buildWhatsAppLink('care@brand.in', message);
    expect(link.startsWith('https://wa.me/?text=')).toBe(true);
    expect(new URL(link).searchParams.get('text')).toBe(message);
  });
});

describe('buildMailtoLink', () => {
  const message = 'नमस्ते,\nThe screen flickers.\nधन्यवाद।';
  const subject = getComplaintSubject('Sony Headphones', 'en');

  it('uses a valid support email and encodes subject and body', () => {
    const link = buildMailtoLink('care@brand.in', subject, message);
    expect(link.startsWith('mailto:care@brand.in?subject=')).toBe(true);
    expect(link).toContain('&body=');
    expect(link).toContain('%E0%A4%A8%E0%A4%AE%E0%A4%B8%E0%A5%8D%E0%A4%A4%E0%A5%87');
    expect(link).toContain('%0A');
    expect(link).not.toContain('\n');
    expect(link).not.toContain('नमस्ते');
    const parsed = new URL(link);
    expect(parsed.searchParams.get('subject')).toBe(subject);
    expect(parsed.searchParams.get('body')).toBe(message);
  });

  it('opens mail without a recipient for a phone number or invalid email', () => {
    const link = buildMailtoLink('9876543210', subject, message);
    expect(link.startsWith('mailto:?subject=')).toBe(true);
    const parsed = new URL(link);
    expect(parsed.searchParams.get('body')).toBe(message);
  });

  it('uses a Hindi subject when requested', () => {
    expect(getComplaintSubject('Sony Headphones', 'hi')).toBe(
      'Sony Headphones की मरम्मत के लिए अनुरोध',
    );
    expect(getComplaintSubject('', 'en')).toBe('Repair request');
  });
});
