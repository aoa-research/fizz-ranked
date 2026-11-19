export type SendEmailInput = {
  to: string;
  subject: string;
  text: string;
  html?: string;
  from?: string;
};

export type SendEmailResult = {
  ok: boolean;
  delivered?: string[];
  queued?: string[];
  permanentBounces?: string[];
  error?: string;
};

/**
 * Cloudflare Email Sending.
 * Prefers CF_EMAIL_WORKER_URL (Workers send_email binding proxy) when set;
 * otherwise uses the account REST API with CF_ACCOUNT_ID + CF_EMAIL_API_TOKEN.
 * From address defaults to AUTH_EMAIL_FROM (notifications@fizzranked.com).
 * Keep login@fizzranked.com for auth mail separately.
 */
export async function sendTransactionalEmail(
  input: SendEmailInput,
): Promise<SendEmailResult> {
  const token = process.env.CF_EMAIL_API_TOKEN;
  const workerUrl = process.env.CF_EMAIL_WORKER_URL?.replace(/\/$/, "");
  const from =
    input.from ??
    process.env.AUTH_EMAIL_FROM ??
    "FizzRanked <notifications@fizzranked.com>";

  if (!token) {
    return {
      ok: false,
      error: "CF_EMAIL_API_TOKEN is required to send email",
    };
  }

  if (workerUrl) {
    const response = await fetch(workerUrl, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: input.to,
        subject: input.subject,
        text: input.text,
        html: input.html ?? `<pre>${input.text}</pre>`,
      }),
    });

    const json = (await response.json()) as {
      ok?: boolean;
      error?: string;
      messageId?: string;
      delivered?: string[];
      queued?: string[];
    };

    if (!response.ok || !json.ok) {
      return {
        ok: false,
        error: json.error || `Email worker failed (${response.status})`,
      };
    }

    return {
      ok: true,
      delivered: json.delivered,
      queued: json.queued,
    };
  }

  const accountId = process.env.CF_ACCOUNT_ID;
  if (!accountId) {
    return {
      ok: false,
      error: "CF_ACCOUNT_ID and CF_EMAIL_API_TOKEN are required to send email",
    };
  }

  const response = await fetch(
    `https://api.cloudflare.com/client/v4/accounts/${accountId}/email/sending/send`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: input.to,
        subject: input.subject,
        text: input.text,
        html: input.html ?? `<pre>${input.text}</pre>`,
      }),
    },
  );

  const json = (await response.json()) as {
    success?: boolean;
    errors?: Array<{ message?: string }>;
    result?: {
      delivered?: string[];
      queued?: string[];
      permanent_bounces?: string[];
    };
  };

  if (!response.ok || !json.success) {
    return {
      ok: false,
      error:
        json.errors?.map((e) => e.message).filter(Boolean).join("; ") ||
        `Cloudflare email send failed (${response.status})`,
    };
  }

  return {
    ok: true,
    delivered: json.result?.delivered,
    queued: json.result?.queued,
    permanentBounces: json.result?.permanent_bounces,
  };
}
