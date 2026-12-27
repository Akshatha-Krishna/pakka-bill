import { useState } from 'react';
import { useBillUrl } from '../hooks/useBillUrl';
import { formatBytes } from '../lib/format';
import { isImageType, isPdfType } from '../lib/media';
import type { BillFile } from '../types';
import { Icon } from './Icon';

export function billTypeLabel(type: string): string {
  if (isPdfType(type)) {
    return 'PDF document';
  }
  const subtype = type.split('/')[1] ?? '';
  if (subtype === 'heic' || subtype === 'heif') {
    return 'HEIC image';
  }
  return subtype ? `${subtype.toUpperCase()} image` : 'Image';
}

type BillThumbProps = {
  bill: BillFile;
  className?: string;
};

export function BillThumb({ bill, className = '' }: BillThumbProps) {
  const url = useBillUrl(bill);
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const canShowImage = Boolean(
    url && isImageType(bill.type) && failedUrl !== url,
  );
  const pdf = isPdfType(bill.type);

  if (canShowImage && url) {
    return (
      <span className={`bill-thumb ${className}`.trim()}>
        <img src={url} alt="" onError={() => setFailedUrl(url)} />
      </span>
    );
  }

  return (
    <span
      className={`bill-thumb bill-thumb--file ${pdf ? 'is-pdf' : ''} ${className}`.trim()}
      aria-hidden="true"
    >
      <Icon name={pdf ? 'file-text' : 'image'} size={24} />
    </span>
  );
}

type BillPreviewProps = {
  bill: BillFile;
  itemName: string;
};

export function BillPreview({ bill, itemName }: BillPreviewProps) {
  const url = useBillUrl(bill);
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const pdf = isPdfType(bill.type);
  const isImage = isImageType(bill.type);
  const showImage = Boolean(url && isImage && !pdf && failedUrl !== url);

  if (!url) {
    return (
      <div className="bill-unavailable" role="status">
        <Icon name="alert-circle" size={22} />
        <p>We couldn&rsquo;t open this bill on this device. Try again after reloading.</p>
      </div>
    );
  }

  if (pdf) {
    return (
      <div className="bill-doc">
        <span className="bill-doc__icon is-pdf" aria-hidden="true">
          <Icon name="file-text" size={34} />
        </span>
        <div className="bill-doc__info">
          <span className="micro-label">Attached document</span>
          <strong>{bill.name}</strong>
          <span>
            {billTypeLabel(bill.type)} &middot; {formatBytes(bill.size)}
          </span>
        </div>
        <a
          className="btn btn--ink btn--small"
          href={url}
          target="_blank"
          rel="noreferrer"
        >
          Open PDF
          <Icon name="external-link" size={15} />
        </a>
      </div>
    );
  }

  if (showImage) {
    return (
      <figure className="bill-photo">
        <a
          className="bill-photo__frame"
          href={url}
          target="_blank"
          rel="noreferrer"
          aria-label={`Open bill photo for ${itemName} in a new tab`}
        >
          <img
            src={url}
            alt={`Bill for ${itemName}`}
            onError={() => setFailedUrl(url)}
          />
        </a>
        <figcaption>
          <span className="bill-photo__meta">
            <Icon name="image" size={15} />
            <span>
              {bill.name} &middot; {formatBytes(bill.size)}
            </span>
          </span>
          <a
            className="text-link"
            href={url}
            target="_blank"
            rel="noreferrer"
          >
            Open full size
            <Icon name="external-link" size={14} />
          </a>
        </figcaption>
      </figure>
    );
  }

  return (
    <div className="bill-doc-wrap">
      <div className="bill-doc">
        <span className="bill-doc__icon" aria-hidden="true">
          <Icon name="image" size={34} />
        </span>
        <div className="bill-doc__info">
          <span className="micro-label">Attached image</span>
          <strong>{bill.name}</strong>
          <span>
            {billTypeLabel(bill.type)} &middot; {formatBytes(bill.size)}
          </span>
        </div>
        <a
          className="btn btn--ink btn--small"
          href={url}
          target="_blank"
          rel="noreferrer"
        >
          Open file
          <Icon name="external-link" size={15} />
        </a>
      </div>
      <p className="bill-doc__hint">
        This image format can&rsquo;t be previewed in your browser. Open it in a
        new tab or in your device&rsquo;s photo app.
      </p>
    </div>
  );
}
