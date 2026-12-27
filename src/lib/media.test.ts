import { describe, expect, it } from 'vitest';
import {
  BILL_ACCEPT_ATTR,
  BILL_TYPE_HINTS,
  MAX_BILL_BYTES,
  isImageType,
  isPdfType,
  normalizeBillType,
  toBillFile,
  validateBillFile,
} from './media';

const UNSUPPORTED_MESSAGE =
  'Please choose an image (JPG, PNG, WebP, GIF, HEIC) or a PDF.';
const EMPTY_MESSAGE = 'That file is empty. Please choose another bill.';
const TOO_LARGE_MESSAGE =
  'That bill is larger than 12 MB. Please choose a smaller file.';

describe('bill constants', () => {
  it('caps bills at 12 MB', () => {
    expect(MAX_BILL_BYTES).toBe(12 * 1024 * 1024);
  });

  it('exposes normalized type hints and matching accept attribute', () => {
    expect(BILL_TYPE_HINTS).toEqual([
      'image/jpeg',
      'image/png',
      'image/webp',
      'image/gif',
      'image/heic',
      'image/heif',
      'application/pdf',
    ]);
    expect(BILL_ACCEPT_ATTR).toBe(BILL_TYPE_HINTS.join(','));
  });
});

describe('normalizeBillType', () => {
  it('accepts allowed MIME types and normalizes image/jpg', () => {
    expect(normalizeBillType('image/jpeg', 'photo.jpg')).toBe('image/jpeg');
    expect(normalizeBillType('image/jpg', 'photo.jpg')).toBe('image/jpeg');
    expect(normalizeBillType('IMAGE/PNG', 'photo.png')).toBe('image/png');
    expect(normalizeBillType('image/webp', 'photo.webp')).toBe('image/webp');
    expect(normalizeBillType('image/gif', 'photo.gif')).toBe('image/gif');
    expect(normalizeBillType('image/heic', 'photo.heic')).toBe('image/heic');
    expect(normalizeBillType('image/heif', 'photo.heif')).toBe('image/heif');
    expect(normalizeBillType('application/pdf', 'bill.pdf')).toBe(
      'application/pdf',
    );
  });

  it('strips MIME parameters before checking the type', () => {
    expect(normalizeBillType('image/jpeg; charset=binary', 'photo.bin')).toBe(
      'image/jpeg',
    );
    expect(
      normalizeBillType('image/svg+xml; charset=utf-8', 'photo.svg'),
    ).toBeNull();
  });

  it('falls back to the file extension when MIME is missing', () => {
    expect(normalizeBillType('', 'bill.jpg')).toBe('image/jpeg');
    expect(normalizeBillType('', 'bill.jpeg')).toBe('image/jpeg');
    expect(normalizeBillType('', 'bill.png')).toBe('image/png');
    expect(normalizeBillType('', 'bill.webp')).toBe('image/webp');
    expect(normalizeBillType('', 'bill.gif')).toBe('image/gif');
    expect(normalizeBillType('', 'bill.heic')).toBe('image/heic');
    expect(normalizeBillType('', 'bill.heif')).toBe('image/heif');
    expect(normalizeBillType('', 'bill.pdf')).toBe('application/pdf');
  });

  it('handles uppercase extensions case-insensitively', () => {
    expect(normalizeBillType('', 'RECEIPT.PDF')).toBe('application/pdf');
    expect(normalizeBillType('', 'Photo.JPG')).toBe('image/jpeg');
    expect(normalizeBillType('', 'scan.HeIc')).toBe('image/heic');
    expect(normalizeBillType('', 'scan.HEIF')).toBe('image/heif');
  });

  it('rejects disallowed MIME types even when the extension is allowed', () => {
    expect(normalizeBillType('text/html', 'bill.jpg')).toBeNull();
    expect(normalizeBillType('image/svg+xml', 'bill.png')).toBeNull();
    expect(normalizeBillType('application/octet-stream', 'bill.pdf')).toBeNull();
  });

  it('rejects unknown extensions and missing extensions', () => {
    expect(normalizeBillType('', 'bill.txt')).toBeNull();
    expect(normalizeBillType('', 'bill')).toBeNull();
    expect(normalizeBillType('', 'bill.')).toBeNull();
    expect(normalizeBillType('', 'archive.tar.gz')).toBeNull();
  });
});

describe('type helpers', () => {
  it('identifies PDFs', () => {
    expect(isPdfType('application/pdf')).toBe(true);
    expect(isPdfType('APPLICATION/PDF')).toBe(true);
    expect(isPdfType('image/jpeg')).toBe(false);
  });

  it('identifies supported images only', () => {
    for (const type of [
      'image/jpeg',
      'image/jpg',
      'image/png',
      'image/webp',
      'image/gif',
      'image/heic',
      'image/heif',
    ]) {
      expect(isImageType(type)).toBe(true);
    }
    expect(isImageType('application/pdf')).toBe(false);
    expect(isImageType('image/svg+xml')).toBe(false);
    expect(isImageType('text/html')).toBe(false);
  });
});

describe('validateBillFile', () => {
  it('accepts valid jpg, pdf and heic bills', () => {
    expect(
      validateBillFile({ name: 'bill.jpg', size: 1024, type: 'image/jpeg' }),
    ).toBeNull();
    expect(
      validateBillFile({
        name: 'bill.pdf',
        size: 1024,
        type: 'application/pdf',
      }),
    ).toBeNull();
    expect(
      validateBillFile({ name: 'bill.heic', size: 1024, type: 'image/heic' }),
    ).toBeNull();
    expect(validateBillFile({ name: 'bill.HEIC', size: 1024, type: '' })).toBeNull();
  });

  it('rejects unsupported types', () => {
    expect(
      validateBillFile({ name: 'notes.txt', size: 128, type: 'text/plain' }),
    ).toBe(UNSUPPORTED_MESSAGE);
    expect(
      validateBillFile({ name: 'bill.jpg', size: 128, type: 'text/html' }),
    ).toBe(UNSUPPORTED_MESSAGE);
    expect(
      validateBillFile({
        name: 'vector.svg',
        size: 128,
        type: 'image/svg+xml',
      }),
    ).toBe(UNSUPPORTED_MESSAGE);
  });

  it('checks the type before emptiness and size', () => {
    expect(
      validateBillFile({ name: 'empty.txt', size: 0, type: 'text/plain' }),
    ).toBe(UNSUPPORTED_MESSAGE);
    expect(
      validateBillFile({
        name: 'huge.txt',
        size: MAX_BILL_BYTES * 2,
        type: 'text/plain',
      }),
    ).toBe(UNSUPPORTED_MESSAGE);
  });

  it('rejects empty files', () => {
    expect(
      validateBillFile({ name: 'bill.pdf', size: 0, type: 'application/pdf' }),
    ).toBe(EMPTY_MESSAGE);
    expect(
      validateBillFile({ name: 'bill.png', size: -5, type: 'image/png' }),
    ).toBe(EMPTY_MESSAGE);
  });

  it('rejects files larger than 12 MB and accepts exactly 12 MB', () => {
    expect(
      validateBillFile({
        name: 'bill.pdf',
        size: MAX_BILL_BYTES + 1,
        type: 'application/pdf',
      }),
    ).toBe(TOO_LARGE_MESSAGE);
    expect(
      validateBillFile({
        name: 'bill.pdf',
        size: MAX_BILL_BYTES,
        type: 'application/pdf',
      }),
    ).toBeNull();
  });

  it('uses extension fallback when the browser omits the MIME type', () => {
    expect(validateBillFile({ name: 'Scan.PDF', size: 2048, type: '' })).toBeNull();
    expect(validateBillFile({ name: 'Scan.PDF', size: 0, type: '' })).toBe(
      EMPTY_MESSAGE,
    );
  });
});

describe('toBillFile', () => {
  it('wraps a supported File with its normalized type and keeps the blob', () => {
    const file = new File(['receipt'], 'receipt.JPG', { type: 'image/jpg' });
    const bill = toBillFile(file);

    expect(bill.name).toBe('receipt.JPG');
    expect(bill.type).toBe('image/jpeg');
    expect(bill.size).toBe(file.size);
    expect(bill.blob).toBe(file);
  });

  it('throws for unsupported files', () => {
    const file = new File(['<svg/>'], 'evil.svg', { type: 'image/svg+xml' });
    expect(() => toBillFile(file)).toThrow('Unsupported bill file type.');
  });
});
