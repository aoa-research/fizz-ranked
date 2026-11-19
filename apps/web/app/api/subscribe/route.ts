import { createDb, newsletterSubscribers } from "@fizzranked/db";
import { sendTransactionalEmail } from "@fizzranked/email";
import { eq } from "drizzle-orm";
import { after } from "next/server";
import {
  checkSubscribeRateLimit,
  clientIp,
  escapeHtml,
  getRequestHost,
  hashIp,
  isOriginAllowed,
  normalizeEmail,
  sanitizeSource,
  truncateHeader,
} from "@/lib/newsletter";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BODY_BYTES = 2048;

type SubscribeBody = {
  email?: unknown;
  source?: unknown;
  company?: unknown;
};

function jsonResponse(body: Record<string, unknown>, status: number) {
  return Response.json(body, { status });
}

async function sendSubscriberEmails(params: {
  subscriberId: string;
  email: string;
  source: string;
  referrer: string | null;
}) {
  const { subscriberId, email, source, referrer } = params;
  // Notify + welcome go through packages/email Cloudflare Email Sending helper.
  const notifyTo =
    process.env.NEWSLETTER_NOTIFY_TO ?? "business@fizzranked.com";
  const timeIso = new Date().toISOString();
  const referrerLine = referrer ?? "(none)";

  const db = createDb();

  const [notifyResult, welcomeResult] = await Promise.allSettled([
    sendTransactionalEmail({
      to: notifyTo,
      subject: `FizzRanked early access: ${email}`,
      text: [
        `Email: ${email}`,
        `Source: ${source}`,
        `Referrer: ${referrerLine}`,
        `Time: ${timeIso}`,
        `Subscriber ID: ${subscriberId}`,
      ].join("\n"),
      html: `<p><strong>Email:</strong> ${escapeHtml(email)}</p>
<p><strong>Source:</strong> ${escapeHtml(source)}</p>
<p><strong>Referrer:</strong> ${escapeHtml(referrerLine)}</p>
<p><strong>Time:</strong> ${escapeHtml(timeIso)}</p>
<p><strong>Subscriber ID:</strong> ${escapeHtml(subscriberId)}</p>`,
    }),
    sendTransactionalEmail({
      to: email,
      subject: "You are on the FizzRanked early access list",
      text: [
        "Thanks for requesting early access to FizzRanked.",
        "",
        "We will email you when the next drop opens.",
        "Follow @fizzranked on TikTok, Instagram, and YouTube.",
        "Questions? Reply to business@fizzranked.com.",
        "",
        "If this was not you, ignore this email.",
      ].join("\n"),
      html: `<div style="font-family:system-ui,sans-serif;max-width:560px;margin:0 auto;">
<div style="background:#121c2b;color:#fff;padding:24px 20px;">
<div style="font-size:20px;font-weight:700;letter-spacing:0.02em;">FizzRanked</div>
</div>
<div style="padding:24px 20px;color:#1a1a1a;line-height:1.5;">
<p>Thanks for requesting early access to FizzRanked.</p>
<p>We will email you when the next drop opens.</p>
<p>Follow <strong>@fizzranked</strong> on TikTok, Instagram, and YouTube.</p>
<p>Questions? Reply to <a href="mailto:business@fizzranked.com">business@fizzranked.com</a>.</p>
<p style="color:#666;font-size:14px;">If this was not you, ignore this email.</p>
</div>
</div>`,
    }),
  ]);

  if (notifyResult.status === "fulfilled" && notifyResult.value.ok) {
    await db
      .update(newsletterSubscribers)
      .set({ notifiedAt: new Date(), updatedAt: new Date() })
      .where(eq(newsletterSubscribers.id, subscriberId));
  } else {
    const err =
      notifyResult.status === "rejected"
        ? notifyResult.reason
        : notifyResult.value.error;
    console.warn(
      "Early access notify email failed:",
      err instanceof Error ? err.message : String(err ?? "unknown"),
    );
  }

  if (welcomeResult.status === "fulfilled" && welcomeResult.value.ok) {
    await db
      .update(newsletterSubscribers)
      .set({ welcomeSentAt: new Date(), updatedAt: new Date() })
      .where(eq(newsletterSubscribers.id, subscriberId));
  } else {
    const err =
      welcomeResult.status === "rejected"
        ? welcomeResult.reason
        : welcomeResult.value.error;
    console.warn(
      "Early access welcome email failed:",
      err instanceof Error ? err.message : String(err ?? "unknown"),
    );
  }
}

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (origin) {
    const requestHost = getRequestHost(request.headers);
    if (!isOriginAllowed(origin, requestHost)) {
      return jsonResponse({ ok: false, error: "forbidden" }, 403);
    }
  }

  let rawBody: string;
  try {
    rawBody = await request.text();
  } catch {
    return jsonResponse({ ok: false, error: "bad_request" }, 400);
  }

  if (Buffer.byteLength(rawBody, "utf8") > MAX_BODY_BYTES) {
    return jsonResponse({ ok: false, error: "bad_request" }, 400);
  }

  let body: SubscribeBody;
  try {
    body = JSON.parse(rawBody) as SubscribeBody;
  } catch {
    return jsonResponse({ ok: false, error: "bad_request" }, 400);
  }

  if (typeof body.company === "string" && body.company.trim() !== "") {
    return jsonResponse({ ok: true }, 200);
  }

  if (typeof body.email !== "string") {
    return jsonResponse({ ok: false, error: "invalid_email" }, 400);
  }

  const normalized = normalizeEmail(body.email);
  if (!normalized) {
    return jsonResponse({ ok: false, error: "invalid_email" }, 400);
  }

  const ip = clientIp(request.headers);
  const ipHash = ip ? hashIp(ip) : null;
  if (ipHash && !checkSubscribeRateLimit(ipHash)) {
    return jsonResponse({ ok: false, error: "rate_limited" }, 429);
  }

  const source = sanitizeSource(
    typeof body.source === "string" ? body.source : undefined,
  );
  const referrer = truncateHeader(request.headers.get("referer"), 500);
  const userAgent = truncateHeader(request.headers.get("user-agent"), 300);

  try {
    const db = createDb();

    const inserted = await db
      .insert(newsletterSubscribers)
      .values({
        email: body.email.trim(),
        emailNormalized: normalized,
        source,
        referrer,
        userAgent,
        ipHash,
      })
      .onConflictDoNothing({ target: newsletterSubscribers.emailNormalized })
      .returning({ id: newsletterSubscribers.id });

    let subscriberId: string | null = inserted[0]?.id ?? null;
    let shouldEmail = Boolean(subscriberId);

    if (!subscriberId) {
      const [existing] = await db
        .select({
          id: newsletterSubscribers.id,
          status: newsletterSubscribers.status,
        })
        .from(newsletterSubscribers)
        .where(eq(newsletterSubscribers.emailNormalized, normalized))
        .limit(1);

      if (existing?.status === "UNSUBSCRIBED") {
        const reactivated = await db
          .update(newsletterSubscribers)
          .set({
            status: "SUBSCRIBED",
            unsubscribedAt: null,
            source,
            referrer,
            userAgent,
            ipHash,
            updatedAt: new Date(),
          })
          .where(eq(newsletterSubscribers.id, existing.id))
          .returning({ id: newsletterSubscribers.id });

        subscriberId = reactivated[0]?.id ?? existing.id;
        shouldEmail = true;
      }
    }

    if (shouldEmail && subscriberId) {
      const emailForSend = normalized;
      const idForSend = subscriberId;
      after(() =>
        sendSubscriberEmails({
          subscriberId: idForSend,
          email: emailForSend,
          source,
          referrer,
        }),
      );
    }

    return jsonResponse({ ok: true }, 200);
  } catch (error) {
    console.warn(
      "Subscribe handler failed:",
      error instanceof Error ? error.message : "unknown",
    );
    return jsonResponse({ ok: false, error: "server_error" }, 500);
  }
}