export const TEAM_EMAILS = [
  'bushraiqbal18112006@gmail.com',
  'hinanaseer1215@gmail.com',
  'afzalammara120@gmail.com',
] as const;

export const PRIMARY_EMAIL = TEAM_EMAILS[0];
export const CC_EMAILS = [TEAM_EMAILS[1], TEAM_EMAILS[2]];

export interface TeamEmailDeliveryResult {
  sentEmails: string[];
  needsActivationEmails: string[];
  failedEmails: string[];
  allSent: boolean;
  anySent: boolean;
}

/**
 * Sends the submitted form payload directly to ALL 3 team emails simultaneously
 * via FormSubmit AJAX endpoints so every recipient receives an independent copy.
 */
export async function sendToAllTeamEmails(options: {
  subject: string;
  replyTo?: string;
  fields: Record<string, string | number | undefined>;
}): Promise<TeamEmailDeliveryResult> {
  const cleanFields: Record<string, string> = {};
  for (const [key, value] of Object.entries(options.fields)) {
    if (value !== undefined && String(value).trim() !== '') {
      cleanFields[key] = String(value).trim();
    }
  }

  const results = await Promise.allSettled(
    TEAM_EMAILS.map(async (recipient) => {
      const response = await fetch(`https://formsubmit.co/ajax/${recipient}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          ...cleanFields,
          _subject: options.subject,
          ...(options.replyTo ? { _replyto: options.replyTo } : {}),
          _template: 'table',
          _captcha: 'false',
        }),
      });

      const data = (await response.json().catch(() => null)) as {
        success?: string | boolean;
        message?: string;
      } | null;

      if (response.ok && (data?.success === 'true' || data?.success === true)) {
        return { recipient, status: 'sent' as const };
      }

      if (
        typeof data?.message === 'string' &&
        data.message.toLowerCase().includes('activation')
      ) {
        return { recipient, status: 'activation' as const };
      }

      return { recipient, status: 'failed' as const };
    })
  );

  const sentEmails: string[] = [];
  const needsActivationEmails: string[] = [];
  const failedEmails: string[] = [];

  results.forEach((result, idx) => {
    const email = TEAM_EMAILS[idx];
    if (result.status === 'fulfilled') {
      if (result.value.status === 'sent') {
        sentEmails.push(email);
      } else if (result.value.status === 'activation') {
        needsActivationEmails.push(email);
      } else {
        failedEmails.push(email);
      }
    } else {
      failedEmails.push(email);
    }
  });

  return {
    sentEmails,
    needsActivationEmails,
    failedEmails,
    allSent: sentEmails.length === TEAM_EMAILS.length,
    anySent: sentEmails.length > 0,
  };
}

/**
 * Builds a pre-filled mailto: link addressing all 3 team emails together.
 */
export function buildTeamMailto(subject: string, lines: (string | undefined | false)[]): string {
  const body = lines.filter(Boolean).join('\n');
  return `mailto:${PRIMARY_EMAIL}?cc=${encodeURIComponent(CC_EMAILS.join(','))}&subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
