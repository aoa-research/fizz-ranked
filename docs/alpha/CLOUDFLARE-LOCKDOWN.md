# Cloudflare lockdown — R2 + Workers

**Status:** `alpha-active`  
**Date:** 2 November 2026  
**Owns:** Cloudflare account security primitives, spend containment, R2/Workers operating rules for Alpha  
**Reads with:** [ADR-001](ADR-001-PLATFORM-STACK.md), [Platform MVP PRD §18–21](PRD-PLATFORM-MVP.md), [COST-MODEL.md](COST-MODEL.md)

Alpha uses Cloudflare for **private media (R2)** and, when needed, **bounded Workers** (for example remux/inspect). It does not use Cloudflare as the primary app host. Vercel + Neon remain the control plane.

## 0. Hard truths

1. **Budget alerts do not stop spend.** They email when account-wide usage-based dollars cross a threshold. Usage continues.
2. **Workers Paid has no request cap.** Unlimited requests; you pay for requests + CPU beyond included allowance. Only a **Spend Policy `usage_block`** can hard-stop Workers (and Durable Objects) for the billing period.
3. **R2 has no product `usage_block` spend policy today.** Contain R2 with private buckets, scoped tokens, short-lived credentials, app rate limits, and budget/usage alerts — not a Cloudflare kill switch.
4. **Direct R2 egress is currently free** on published pricing; Class A/B operations and storage are the usual bill drivers. A leaked Object Read & Write token or a public bucket is an overage and a data leak.
5. **No permanent public media URLs.** Privacy is authorization + expiry, not obscure keys.

## 1. Security primitives (top level)

| Primitive | Rule |
|---|---|
| **Least privilege tokens** | Separate tokens: (a) R2 Object Read & Write scoped to Alpha buckets only; (b) optional Admin Read-only for ops listing; (c) never one “god” token in app env. |
| **Server-only secrets** | R2 Access Key ID / Secret and Cloudflare API tokens exist only in Vercel/server env (and local `.env.local`). Never in the browser, git, MCP configs that get committed, or client bundles. |
| **Private by default** | All Alpha R2 buckets: private. No public access, no public development URL, no “temporary public for testing” left on. |
| **Capability URLs, not keys** | Browsers receive **short-lived presigned PUT/GET** (or temporary credentials) for **one object key** and **one operation**. Parent secrets never leave the server. |
| **Opaque object keys** | Keys are UUIDs / content hashes. No email, invite secret, user id, or level title in the path. |
| **Authorize then transfer** | Cloud API checks session/operator/challenge grant → writes/verifies `assets` row → issues credential → browser talks to R2 directly. Vercel never proxies video bytes. |
| **Short TTL** | Upload and playback grants: minutes, not hours. Prefer ≤ 15 minutes unless a measured seek/buffer need requires more. |
| **Revocation** | Revoke parent R2 API token to kill all derived temporary credentials. Challenge pause/retire must stop new playback grants even if an old URL has not expired yet. |
| **CORS allowlist** | R2 CORS only for `studio.`, `lab.`, `api.`, `play.`, and apex FizzRanked origins. No `*`. |
| **No client-held account tokens** | Cursor/MCP Cloudflare OAuth is human-operator tooling, not a production credential path. |
| **Workers as forceps** | Workers may remux/inspect or mint temporary R2 credentials. They must not become an open proxy for arbitrary R2 reads or unbounded fan-out. |
| **Audit membership** | Cloudflare account: founder + necessary operators only. Enforce 2FA. Remove unused seats and unused tokens monthly. |

## 2. Spend containment primitives

| Control | What it does | Alpha use |
|---|---|---|
| **Budget alert** (Billing → Billable Usage) | Email when **account-wide** usage $ crosses threshold | Set **warn** at a low Alpha ceiling (for example $10 and $25). Informational only. |
| **Usage notifications** (Notifications → Billable Usage) | Per-product metric alerts (where available) | Alert on R2 and Workers metrics you care about. Informational only. |
| **Spend Policy `notification`** (API) | Email when Workers or Durable Objects spend crosses cents threshold | Optional second Workers warn. |
| **Spend Policy `usage_block`** (API) | **Hard-stops** further Workers or Durable Objects usage until period end (or policy raised/disabled/deleted) | **Required for Workers Paid.** One enabled block policy per product. |
| **App rate limits** | Cap invite redeem, bootstrap, upload grant, run submit | Required; Cloudflare alerts are too late alone. |
| **Object size/MIME gates** | Reject oversized or wrong-type uploads before Class A write storms | Required in Cloud API before issuing PUT. |

Suggested Alpha starting caps (adjust after first real invoice):

```text
Budget alert warn-1:     $10 account usage
Budget alert warn-2:     $25 account usage
Workers usage_block:     $15 (1500 cents) for product_id=workers
Durable Objects block:   $5  if any DO is enabled; otherwise leave unset
```

Create a Workers hard stop (replace account id, token, email as needed):

```bash
curl -X POST "https://api.cloudflare.com/client/v4/accounts/$CF_ACCOUNT_ID/billing/spend-policies" \
  -H "Authorization: Bearer $CF_API_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "action": "usage_block",
    "enabled": true,
    "name": "fizz-ranked workers hard cap",
    "product_id": "workers",
    "threshold_cents": 1500
  }'
```

Billing API token needs `#billing:edit` (not read-only). Keep that token **out of** the app runtime — operator laptop / secrets manager only.

**Allowlist note (2026-11-02):** Workers Paid is active on this account, and a `#billing:edit` token authenticates, but `GET/POST …/billing/spend-policies` still returns HTTP **404 / code 1003** (`spend policy not found`). Per Cloudflare’s OpenAPI, that same body also means **the account is not allowlisted** for Spend Policies. Until the account is allowlisted (or the feature is generally available in-dashboard under Billing), set **Budget alerts** at $10/$25 and treat the Workers `$15 usage_block` as blocked on Cloudflare’s side — not a token-permission problem.

## 3. R2 lockdown shape

### Buckets

```text
fizz-ranked-alpha-media     source video, playback video, source MIDI
fizz-ranked-alpha-exports   optional immutable annotation mirrors (hash-verified)
```

Rules:

- private only;
- versioning optional; if on, treat deletes as lifecycle policy, not ad-hoc purge from laptops;
- no cross-account replication in Alpha;
- separate **dev** buckets if a second environment exists — never point preview deploys at production media without a deliberate ADR.

### Tokens

| Token | Permission | Scope | Lives in |
|---|---|---|---|
| `r2-alpha-media-rw` | Object Read & Write | `fizz-ranked-alpha-media` (+ exports if needed) | Vercel production + preview env |
| `r2-alpha-admin-ro` | Admin Read only | account/buckets as needed | Operator only; not in app |
| Temporary / presigned | single key, single op | derived at request time | browser, TTL-bound |

Do not use Object-scoped tokens against `api.cloudflare.com` REST; they are for the **S3-compatible** API only.

### Delivery

- Range GET required for seek.
- Presigned URLs never stored in Postgres, logs, analytics, or audit payloads.
- Asset identity = DB UUID + verified SHA-256; R2 key is opaque storage location.
- Track **bytes delivered per completed run** from day one (PRD metrics).

### Overage failure modes to prevent

| Failure | Effect | Prevention |
|---|---|---|
| Public bucket or public object ACL | Unbounded Class B + leak | Private default; periodic bucket ACL audit |
| Parent key in client | Full bucket ransack / write flood | Server mint only |
| Long-lived GET for whole bucket prefix | Hot-link / scrape | One key, short TTL, challenge-bound |
| Upload without size/MIME check | Storage + Class A spike | Cap size; inspect codecs before READY |
| Worker that `GET`s R2 then streams to client | Double egress + CPU bill | Browser ↔ R2 direct; Worker not a media proxy |

## 4. Workers lockdown shape

Alpha Workers are optional forceps, not the product runtime.

Allowed:

- post-upload inspect / remux job with **hard CPU time limit** (keep default 30s unless a measured job needs more; never “just set 5 min”);
- minting temporary R2 credentials via a locked-down Worker that still requires Cloud API authorization upstream;
- cron only if explicitly added and rate-bounded (Alpha default: **no cron**).

Forbidden without a new ADR:

- open `fetch` proxy to arbitrary URLs;
- binding that allows list+read of all buckets from an unauthenticated route;
- Workers for Platforms / unbounded customer Workers;
- Durable Objects “just in case”;
- log shipping or observability pipelines that ingest full media.

Workers Paid included allowance (review vendor page before launch): requests + CPU-ms. Past that, every invocation costs. A tight `usage_block` is the account lock.

## 5. Credential topology

```text
Cloudflare account (2FA, minimal members)
        |
        +-- Spend policies + budget alerts (billing / operator token)
        |
        +-- R2 Object RW token  -->  Vercel env: R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_ACCOUNT_ID, R2_BUCKET
        |
        +-- Cloud API (Vercel)
                |
                +-- authorize actor
                +-- mint presigned / temporary credential (minutes, one key)
                +-- browser <-> R2
```

Neon and Better Auth stay on Vercel/Neon. Cloudflare never holds session authority.

## 6. Do-now checklist (account lockdown)

Do these in the Cloudflare dashboard before any public invite traffic:

1. Enable **2FA** on every account member; remove unknown users.
2. Confirm plan: **R2 purchased**, **Workers Paid** only if a Worker will actually run in Alpha.
3. Create **private** buckets named as in §3; verify public access is off.
4. Create **bucket-scoped** Object Read & Write token; store only in Vercel env / `.env.local`.
5. Create **Budget alerts** at $10 and $25 (account-wide).
6. Create **Workers `usage_block`** spend policy at the Alpha ceiling (§2).
7. Add **Notifications** for billable usage if your plan exposes per-product Workers/R2 thresholds.
8. Set R2 **CORS** allowlist to FizzRanked origins only (can wait until first browser PUT, but do not ship `*`).
9. Revoke any exploratory tokens created while clicking around the dashboard.
10. Record account id, bucket names, and token **ids** (not secrets) in the operator runbook / password manager.

## 7. Ongoing operating rules

- Weekly: glance Billable Usage sidebar for R2 and Workers.
- On every alert: freeze new challenge launches if spend is unexplained; rotate R2 parent token if abuse suspected.
- Before raising `usage_block` thresholds: require a one-line written reason (fixture playtest, remux job, etc.).
- Preview environments get separate buckets or a hard empty allowlist — not production RW.
- MCP / dashboard OAuth is for operators. Production automation uses scoped tokens in server env only.

## 8. Explicit non-goals

- Cloudflare as primary app host (Vercel owns that).
- Public CDN for challenge video.
- Account-wide Admin Read & Write token in the monorepo.
- Relying on “R2 egress is free” as a security control.
- Assuming budget alert email = kill switch.

## 9. Source notes

Reviewed 2 November 2026:

- [Budget alerts](https://developers.cloudflare.com/billing/manage/budget-alerts/) — informational; no pause.
- [Spend Policies API](https://developers.cloudflare.com/api/resources/billing/subresources/spend_policies/) — `usage_block` for `workers` and `durable_objects`.
- [R2 API tokens](https://developers.cloudflare.com/r2/api/tokens/) — Object vs Admin permissions; bucket scope.
- [R2 temporary credentials](https://developers.cloudflare.com/r2/api/s3/temporary-credentials/) — short TTL, parent revoke.
- [Workers limits](https://developers.cloudflare.com/workers/platform/limits/) — Paid has no request ceiling.
- Alpha cost assumptions: [COST-MODEL.md](COST-MODEL.md).
