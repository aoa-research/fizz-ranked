#!/usr/bin/env node

const checks = [];

function ok(name, detail) {
  checks.push({ name, ok: true, detail });
}
function fail(name, detail) {
  checks.push({ name, ok: false, detail });
}

async function main() {
  // Neon
  try {
    const { neon } = await import("@neondatabase/serverless");
    const sql = neon(process.env.DATABASE_URL);
    const rows = await sql`select current_database() as db, version() as version`;
    ok("neon", `${rows[0].db} / ${String(rows[0].version).slice(0, 48)}`);
  } catch (e) {
    fail("neon", e.message || String(e));
  }

  // Auth tables
  try {
    const { neon } = await import("@neondatabase/serverless");
    const sql = neon(process.env.DATABASE_URL);
    const rows = await sql`
      select table_name
      from information_schema.tables
      where table_schema = 'public'
        and table_name in (
          'auth_users','auth_sessions','auth_accounts','auth_verifications',
          'profiles','operator_access','assets'
        )
      order by table_name
    `;
    const names = rows.map((r) => r.table_name);
    if (names.length >= 7) ok("db_schema", names.join(", "));
    else fail("db_schema", `missing tables; found: ${names.join(", ") || "(none)"}`);
  } catch (e) {
    fail("db_schema", e.message || String(e));
  }

  // R2 S3 list (HEAD via AWS sig would be heavy; check env + CF REST bucket get)
  try {
    const accountId = process.env.CF_ACCOUNT_ID;
    const media = process.env.R2_BUCKET_MEDIA;
    const exportsBucket = process.env.R2_BUCKET_EXPORTS;
    if (!accountId || !media || !exportsBucket) {
      fail("r2_env", "CF_ACCOUNT_ID / R2_BUCKET_* missing");
    } else {
      ok("r2_env", `${media}, ${exportsBucket}`);
    }
  } catch (e) {
    fail("r2_env", e.message || String(e));
  }

  // Cloudflare Email Sending domain
  try {
    const accountId = process.env.CF_ACCOUNT_ID;
    const token = process.env.CF_EMAIL_API_TOKEN;
    if (!token) {
      fail("email_token", "CF_EMAIL_API_TOKEN missing");
    } else {
      const res = await fetch(
        `https://api.cloudflare.com/client/v4/accounts/${accountId}/email/sending/limits`,
        { headers: { Authorization: `Bearer ${token}` } },
      );
      const json = await res.json();
      if (json.success) ok("email_api", "limits reachable");
      else fail("email_api", JSON.stringify(json.errors || json));
    }
  } catch (e) {
    fail("email_api", e.message || String(e));
  }

  // Better Auth secret
  if (process.env.BETTER_AUTH_SECRET && process.env.BETTER_AUTH_SECRET.length >= 32) {
    ok("better_auth_secret", "set");
  } else {
    fail("better_auth_secret", "missing or too short");
  }

  if (process.env.AUTH_EMAIL_FROM?.includes("@fizzranked.com")) {
    ok("auth_from", process.env.AUTH_EMAIL_FROM);
  } else {
    fail("auth_from", process.env.AUTH_EMAIL_FROM || "missing");
  }

  console.log(JSON.stringify({ checks }, null, 2));
  if (checks.some((c) => !c.ok)) process.exit(1);
}

main();
