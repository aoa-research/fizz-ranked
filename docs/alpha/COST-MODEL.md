# Platform MVP theoretical cost model

**Status:** `alpha-active` planning estimate  
**Date:** 2 November 2026  
**Prices:** USD, before tax, reviewed on the date above; vendor pricing can change  
**Stack:** [Accepted by ADR-001](ADR-001-PLATFORM-STACK.md) — Vercel applications/functions + Neon Postgres + Better Auth + Cloudflare R2 private media

## 1. Scenario

Primary estimate:

```text
source/playback video size     16 MB
canonical level payload        150 KB assumed
run input/result envelope      25 KB assumed
simultaneous players           100
completed plays per day        100
days per month                 30
completed plays per month      3,000
levels/videos retained         1 primary ASU fixture
```

The MIDI itself is 337 bytes. Its size is immaterial. The 150 KB level assumption leaves ample room for geometry, validation, bootstrap, and metadata.

## 2. What happens when 100 players start together

```text
FizzRanked FE / Vercel CDN
  -> serves cached JS/CSS/runtime

Cloud API / Vercel Functions
  -> redeems or validates 100 challenge grants
  -> performs roughly 100 bootstrap permission reads
  -> issues short-lived level/media/run capabilities

Neon Postgres
  -> reads challenge, exact level version, permission, session
  -> does not serve video bytes

Cloudflare R2
  -> handles 100 direct video streams
  -> handles browser range requests

Browsers
  -> run the deterministic clock and scorer locally

After the level
  -> 100 small run envelopes reach the API
  -> API/server scorer recomputes results
  -> Postgres stores runs and summaries
```

There is no synchronized multiplayer simulation, server tick, websocket broadcast, or per-frame backend request. The 100 players do not need to know about one another.

The main burst is approximately:

```text
100 * 16 MB = 1.6 GB of video delivery
```

That traffic travels directly from R2, not through Vercel Functions or Postgres.

## 3. Monthly volume at 100 completed plays per day

### Video

```text
3,000 plays * 16 MB = 48,000 MB ≈ 48 GB/month
```

Cloudflare currently lists direct R2 egress as free. Video GET/range operations are Class B requests; even an intentionally conservative ten range requests per play gives only about 30,000 Class B operations per month, far below R2's published 10 million monthly free allowance.

One 16 MB video is far below R2's published 10 GB-month free storage allowance.

Estimated R2 charge for this scenario: **$0/month** under current published pricing.

### Level geometry

```text
3,000 bootstraps * 150 KB = 450 MB/month
```

The immutable level object can be cached by version hash. Actual origin transfer should be lower. Even without caching, it is tiny beside ordinary Vercel allowances.

### Run data

```text
3,000 runs * 25 KB = 75 MB of logical run payload/month
```

With indexes, sessions, users, invites, and audit events, an early database should still remain comfortably below 1 GB.

### API invocations

Assume five dynamic calls per completed play:

```text
invite/bootstrap
run create
run complete
result read
occasional claim/account action averaged into the estimate

3,000 * 5 = 15,000 function invocations/month
```

Vercel currently lists 1 million Function invocations in its Hobby allowance. Pro on-demand invocation pricing is published at $0.60 per additional million. Fifteen thousand calls are economically negligible.

## 4. Component-by-component cost

### Vercel applications and functions

What Vercel does:

- hosts Studio, Cloud Lab, consumer FE, runtime host, and API;
- serves static bundles through its CDN;
- runs brief auth/bootstrap/run/administration functions;
- does not proxy the 16 MB video.

At this traffic:

- Hobby technical usage should fit inside published allowances;
- Hobby is positioned for personal projects;
- Pro is the sensible external/business MVP posture.

Current published Pro platform fee:

```text
$20/month
includes one deploying seat
includes $20/month usage credit
```

Expected Vercel cost:

- internal/private technical prototype: **$0/month** if Hobby use is appropriate;
- external professional MVP: **$20/month** for Pro;
- expected usage overage at 3,000 plays: **approximately $0**.

### Neon Postgres

What Neon stores:

- users and sessions;
- roles and permissions;
- levels/projects/assets;
- immutable JSONB level versions;
- challenges and invite grants;
- guest sessions, runs, claims, metrics, and audit events.

Current Neon Free-plan material reviewed for this estimate lists:

- 1 GB storage per project;
- 100 CU-hours per project per month;
- autoscaling up to 2 CU.

Three thousand small run transactions and roughly 15,000 API calls should be a small workload. This is an engineering inference, not a Neon performance guarantee; connection pooling/serverless drivers and indexes still matter.

Expected Neon cost: **$0/month initially**. Upgrade only when monitoring shows compute, retention, backup, or support needs.

### Better Auth

Better Auth is application code backed by the same Postgres. It does not add a per-player platform fee in this architecture.

Expected Better Auth software cost: **$0/month**.

Possible adjacent cost:

- transactional email for verification, reset, magic link, or score claim;
- most MVP email volumes should fit a provider's entry/free tier, but this depends on the selected provider and account-creation conversion.

### Cloudflare R2

Current published Standard storage rates reviewed for this estimate:

```text
storage              $0.015/GB-month after free allowance
Class A operations   $4.50/million after allowance
Class B operations   $0.36/million after allowance
direct egress        $0
free storage         10 GB-month/month
free Class A         1 million/month
free Class B         10 million/month
```

Expected R2 cost for one shared 16 MB video and 3,000 plays: **$0/month**.

## 5. Expected monthly bill

### Internal/private engineering Alpha

| Component | Expected |
|---|---:|
| Vercel Hobby | $0 |
| Neon Free | $0 |
| Better Auth | $0 |
| R2 | $0 |
| Email | $0 or negligible |
| Domain | already owned or separate annual cost |
| **Expected platform total** | **approximately $0/month** |

### External professional MVP

| Component | Expected |
|---|---:|
| Vercel Pro | $20 |
| Neon | $0 initially |
| Better Auth | $0 |
| R2 | $0 at modeled volume |
| Email | $0–small entry-tier cost |
| Domain/tax | separate |
| **Expected platform total** | **approximately $20–30/month** |

The lower bound is realistic because the expensive bytes bypass Vercel and R2 currently charges no direct egress.

## 6. Alternative interpretation: 100 levels each played by 100 people daily

If “100 levels a day” means 100 separate levels each receive 100 plays every day:

```text
10,000 plays/day
300,000 plays/month
4.8 TB video delivered/month at 16 MB/play
~1.5 million API invocations at 5/play
~7.5 GB logical run payload at 25 KB/run
```

Under current R2 pricing, direct bandwidth would still have a `$0` egress line and roughly 3 million range GETs at ten per play would remain inside the 10 million Class B free allowance.

Costs would begin appearing elsewhere:

- Vercel Pro base fee plus modest invocation/compute use;
- Neon compute and database storage for 300,000 run envelopes;
- observability/log retention;
- email if account conversion is high;
- abuse controls and support.

A rough planning range would be **tens rather than thousands of dollars per month**, likely around **$20–100/month** before paid analytics, support tooling, or video processing. That range is intentionally broad because database compute, logging, cache behavior, and account conversion—not video storage—would determine the bill.

At that scale, load-test the bootstrap and run-completion bursts instead of inferring from monthly request counts.

## 7. What would make the cost materially larger

- routing private video through Vercel Functions instead of direct signed R2 access;
- adaptive bitrate transcoding or a managed video platform;
- storing a separate large video for every level;
- players repeatedly seeking/reloading rather than completing one stream;
- session replay or high-volume analytics;
- real-time multiplayer/websocket state;
- long raw input logs or per-frame telemetry;
- AI/GPU authoring;
- aggressive log retention;
- many deploying Vercel team seats;
- paid authentication or email vendor plans.

None is required for the stated MVP.

## 8. Cost-control rules

1. Browser uploads video directly to R2.
2. Browser plays video directly from short-lived R2 URLs.
3. Vercel Functions never proxy video bytes.
4. Level geometry is immutable and cached by hash.
5. Runtime scoring stays client-side; server recomputes once per completed run.
6. Store event timestamps, not frame-by-frame telemetry.
7. Postgres stores asset metadata, never video blobs.
8. Set budget alerts even when expected usage is free.
9. Track bytes delivered per play and database bytes per run.
10. Load-test 100 bootstrap requests and 100 near-simultaneous run completions before inviting players.

## 9. Sources

Reviewed 2 November 2026:

- [Vercel pricing plans](https://vercel.com/pricing)
- [Vercel Pro plan](https://vercel.com/docs/plans/pro-plan)
- [Vercel limits and included usage](https://vercel.com/docs/limits)
- [Vercel Function limits](https://vercel.com/docs/functions/limitations)
- [Neon Free plan update](https://neon.com/blog/neon-free-plan-1-gb-per-project)
- [Cloudflare R2 pricing](https://developers.cloudflare.com/r2/pricing/)
- [Cloudflare R2 presigned URLs](https://developers.cloudflare.com/r2/api/s3/presigned-urls/)
