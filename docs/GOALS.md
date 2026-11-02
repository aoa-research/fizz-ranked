# Goals

> **Archive notice — 1 November 2026:** `beta-archive`. This is the former audio-first build order. Current goals are defined by the [V1 Alpha package](alpha/README.md).

Taken from `THEORY_MVP_RESEARCH_SPEC.md` v2.0 and the 30 October 2026 legal memorandum. The memo controls legal architecture. The spec controls product and engineering. Neither is a legal opinion.

## Product

A short creator-controlled video becomes a playable musical challenge. A performance becomes a ranked, replayable result.

The object is a **FizzRanked challenge**: lawful source media, a media-free event map, a playable chart, a ruleset, and difficulty arrangements.

FizzRanked owns the runtime, compiler, scoring, ratings, editor, and original assets. Users supply media. An account link is not a clearance.

## Operating rule

Public media needs a recorded lawful basis. Reaction charts target the reactor’s new contribution unless reviewed. Disputed media disables the public challenge. Paid features keep working if that upload is removed.

Do not say:

- “Upload anything; the uploader is responsible.”
- “A reaction is fair use, so the underlying video is cleared.”
- “The instruction file makes the media irrelevant.”
- “Monetization never touches the content layer.”
- “Connect TikTok or Instagram and turn any post into a ranked challenge.”

## Records

| Record | Holds |
|--------|--------|
| MediaManifest | Source, hash, uploader, attribution, rights basis, moderation |
| EventMap | Times, tempo, pitch estimates, confidence. No audio, frames, lyrics, samples |
| FizzRankedChart | Lanes, hands, targets, difficulty, windows. Same exclusion |
| RightsGrant | Lawful basis and allowed operations |
| RightsCase | Notice, response, disable, restore |

Rights states: `PRIVATE_DRAFT`, `RIGHTS_ATTESTED`, `REVIEWED_ORIGINAL`, `LICENSED`, `REACTION_ATTESTED`, `REACTION_REVIEWED`, `BLOCKED`.

Public, ranked, featured, replayable, and exportable are separate permissions. They are not one “public” flag.

Chart target on reactions: `MY_REACTION_ONLY` (default) or `FULL_COMPOSITE` (review, private until cleared).

## Build order

| # | Goal | Done when |
|---|------|-----------|
| 0 | Timing lab | A local MP4 run replays from its event log. Keyboard and MIDI. Calibration recorded. |
| 1 | Curated challenges | 3–5 founder or licensed charts. Four arrangements. Players retry and can name the miss. Server reproduces the score. |
| 2 | Studio | A partner publishes without a code change. Upload, MIDI import, versioned chart, rights fields, basic `RightsCase` queue. |
| 3 | Compiler draft | AI proposes. A human publishes. Event map stays media-free. |
| 4 | TikTok spike | Identity, picker, embed. Ranked play still requires an uploaded file. |
| 5 | Ghost | Race a stored replay after scores are trusted. No camera, no random chat. |
| 6 | Paid account features | Pro and original cosmetics bill the service. Removing one upload does not kill the subscription. |

Open public upload is not a goal until the legal sequence below is in place.

## Before open upload

From the memorandum, in its order:

1. Launch corpus is founder-owned, commissioned, public-domain, or expressly licensed.
2. Media licence, terms, privacy notice, acceptable use, and moderation escalation exist.
3. The five records above exist before a public upload queue.
4. U.S. DMCA agent is registered and a repeat-infringer policy is enforced before relying on §512.
5. Canadian notice-and-notice is a separate workflow.
6. Full-composite reactions stay private by default.
7. Pro and cosmetics ship only after rights state gates publish, rank, feature, replay, and export.
8. Written U.S. and Canadian advice on the final terms, reaction policy, and corpus, before a commercial open release.

## Now — PRD-1 FizzEngine

Spec: [prd/PRD-1-fizz-engine.md](prd/PRD-1-fizz-engine.md). Theory: [prd/FIZZ-TRANSIENT-THEORY.md](prd/FIZZ-TRANSIENT-THEORY.md). Play surface: [prd/FIZZRANKED-ALGO.md](prd/FIZZRANKED-ALGO.md). Construction: [prd/BUILD-ENGINE-ALGO.md](prd/BUILD-ENGINE-ALGO.md). Solution: [research/MVP-SOLUTION.md](research/MVP-SOLUTION.md). Ledger: [research/archive/CS-PROBLEM.md](research/archive/CS-PROBLEM.md). Haul: [research/TAPE-1.md](research/TAPE-1.md). Goal registry: [ONTOLOGY.md](ONTOLOGY.md). Prior art: [research/prd-1-prior-art.md](research/prd-1-prior-art.md).

The timing lab in the table above starts as this converter plus the inspection desk, not as the game.

## Locked product decisions

| Goal | Spec |
|------|------|
| Ranked source is an uploaded or licensed file | §21.1 |
| Keycaps are required; MIDI is not | §21.3 |
| First charts are rights-clean | §21.4 |
| Editor is MIDI-first | §21.5 |
| One shared scorer, client and server | §9 |
| Do not score from CSS position | §8 |

## Not now

Paste-any-link. Open uploads. Live random battles. Camera chat. Battle pass. Selling access to a particular clip. One Elo across keyboard, MIDI, and difficulty. Autonomous public AI charts.
