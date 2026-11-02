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
 * Cloudflare Email Sending REST API.
 * From address defaults to AUTH_EMAIL_FROM (login@fizzranked.com).
 */
export async function sendTransactionalEmail(
  input: SendEmailInput,
): Promise<SendEmailResult> {
  const accountId = process.env.CF_ACCOUNT_ID;
  const token = process.env.CF_EMAIL_API_TOKEN;
  const from =
    input.from ??
    process.env.AUTH_EMAIL_FROM ??
    "FizzRanked <login@fizzranked.com>";

  if (!accountId || !token) {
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
