import { useMemo } from 'react';
import { getAttachBillReminder } from '../lib/complaints';
import { buildMailtoLink, buildWhatsAppLink, getComplaintSubject } from '../lib/support';
import type { ComplaintLanguage } from '../types';
import { Icon } from './Icon';

type MessageActionsProps = {
  message: string;
  itemName: string;
  supportContact: string;
  language: ComplaintLanguage;
  onNotify: (message: string) => void;
};

async function copyToClipboard(text: string): Promise<void> {
  if (
    typeof navigator !== 'undefined' &&
    navigator.clipboard &&
    window.isSecureContext
  ) {
    await navigator.clipboard.writeText(text);
    return;
  }

  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.setAttribute('readonly', '');
  textarea.style.position = 'fixed';
  textarea.style.top = '-9999px';
  textarea.style.opacity = '0';
  document.body.appendChild(textarea);
  textarea.select();
  const copied = document.execCommand('copy');
  document.body.removeChild(textarea);
  if (!copied) {
    throw new Error('Copy was not allowed in this browser.');
  }
}

export function MessageActions({
  message,
  itemName,
  supportContact,
  language,
  onNotify,
}: MessageActionsProps) {
  const whatsappLink = useMemo(
    () => buildWhatsAppLink(supportContact, message),
    [supportContact, message],
  );
  const mailtoLink = useMemo(
    () =>
      buildMailtoLink(
        supportContact,
        getComplaintSubject(itemName, language),
        message,
      ),
    [supportContact, itemName, language, message],
  );

  async function handleCopy() {
    try {
      await copyToClipboard(message);
      onNotify('Complaint message copied.');
    } catch {
      onNotify('Could not copy the message. Select the text and copy it manually.');
    }
  }

  return (
    <div className="message-actions">
      <div className="message-actions__buttons">
        <button
          type="button"
          className="btn btn--ghost btn--small"
          onClick={() => void handleCopy()}
        >
          <Icon name="copy" size={16} />
          Copy message
        </button>
        <a
          className="btn btn--ghost btn--small"
          href={whatsappLink}
          target="_blank"
          rel="noopener noreferrer"
        >
          <Icon name="chat" size={16} />
          Open in WhatsApp
        </a>
        <a className="btn btn--ghost btn--small" href={mailtoLink}>
          <Icon name="mail" size={16} />
          Open in email
        </a>
      </div>
      <p className="message-actions__reminder">
        <Icon name="info" size={15} />
        <span>{getAttachBillReminder(language)}</span>
      </p>
    </div>
  );
}
