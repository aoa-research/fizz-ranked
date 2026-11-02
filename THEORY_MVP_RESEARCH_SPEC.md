# FizzRanked

> **Archive notice — 1 November 2026:** `beta-archive`. This broad discovery specification belongs to the former automated-authoring Beta program. It does not control the current build. See [V1 Alpha](docs/alpha/README.md).

## Master product, media, gameplay, and systems specification

**Status:** `beta-archive`; former canonical discovery and MVP specification  
**Version:** 2.0  
**Date:** October 30, 2026  
**Canonical product name:** FizzRanked  
**Companion legal memorandum:** [`docs/legal/fizzranked-legal-framework.pdf`](docs/legal/fizzranked-legal-framework.pdf) (30 October 2026)  
**Goals:** [`docs/GOALS.md`](docs/GOALS.md)  
**Program hub:** [`docs/README.md`](docs/README.md)  
**Inputs synthesized:** the FizzRanked creator concept, `israelstrommusic`, Glisso, Chess.com rating systems, Geometry Dash-style authored levels, short-form reaction media, and the referenced Israel Strom reel.

> This is the controlling product and engineering brief. The companion legal memorandum controls the legal architecture described here. Neither document is a legal opinion; publication terms and jurisdiction-specific operations require counsel.

---

## 1. Executive conclusion

The product is:

> **A short-form media game in which creator-controlled videos become playable musical challenges, and player performances become ranked, replayable results.**

The key object is not a repost, an imported Reel, or an AI song. It is a **FizzRanked challenge**: a versioned combination of a lawful source-media asset, a media-free event map, a playable chart, a ruleset, and one or more difficulty arrangements.

The first MVP should not begin with a universal Instagram/TikTok wrapper. It should begin with creator-owned uploads and a deliberately authored chart:

1. A creator uploads a video they control.
2. They build or import a two-hand rhythm/pitch chart.
3. The FizzRanked compiler derives Easy, Medium, Hard, and Legend variants, initially with human review.
4. A player uses keycaps or a MIDI keyboard, calibrates latency, and plays.
5. The system returns accuracy, timing distribution, hand-independence diagnostics, a replay, and a shareable result.

This is the smallest product that tests the distinctive idea without making social-platform ingestion, open user-generated content, automatic transcription, live matchmaking, and monetization prerequisites.

### Product boundaries

- **FizzRanked is the game and account layer.** It owns the runtime, compiler, scoring system, rating system, editor, original assets, and community features.
- **Users supply or identify source media.** A public challenge requires a recorded lawful basis; an account link is not a rights clearance.
- **The instruction layer is media-free.** `EventMap` stores detected events; `FizzRankedChart` stores playable decisions. Neither stores source audio, frames, samples, thumbnails, or lyrics.
- **Reaction challenges are a separate content class.** The default chart targets the reactor's new contribution. Full-composite charts require stronger review and are private by default.
- **Commerce is content-neutral.** Pro accounts, ranking history, analytics, creator tools, storage, processing, and original cosmetics do not sell ownership of or access rights to a particular upload.
- **Authorization, copyright exceptions, and intermediary protection are different legal routes.** The system records and operates each one separately.

### The platform answer in one paragraph

Both TikTok and Instagram support OAuth-style account connections, but they are not symmetrical. TikTok Login Kit can authorize `user.info.basic` and, after review, `video.list`; its Display API returns public-video metadata and embed URLs, and its Embed Player exposes play, pause, seek, state, and current-time messages. That makes TikTok the stronger candidate for a synchronized *display wrapper*. It still does not hand the app a reusable source-video file. Instagram's current APIs serve Professional accounts—Business and Creator—not ordinary consumer accounts. They can read and publish professional-account media, but protected/copyright-flagged media may omit `media_url`; Instagram oEmbed is for front-end display and explicitly restricts derivation, manipulation, extraction, and persistence. Therefore OAuth proves authorization to an account, not ownership of every right embodied in a clip, and it is not a clean media-ingestion or transformation license.

### Recommended product sequence

| Phase | Product | Why it exists |
|---|---|---|
| 0 | Timing laboratory | Prove keyboard/MIDI input, calibration, deterministic scoring, and replay on local media. |
| 1 | Curated FizzRanked challenges | Prove that a creator video plus a hard musical chart is fun, legible, and shareable. |
| 2 | Creator Studio | Prove that expert creators can author challenges without engineering help. |
| 3 | AI-assisted chart draft | Reduce authoring time; do not remove human approval. |
| 4 | TikTok account/link integration | Add attribution, public-video selection, embeds, and export after the core game works. |
| 5 | Ghost races and ranked duels | Add competitive retention after scoring is trusted. |
| 6 | Economy and cosmetics | Monetize demonstrated retention, not a speculative content shell. |

The major strategic separation is:

- **OAuth account connection:** identity, attribution, picker, and export.
- **Playable media asset:** a file the service is permitted to process and serve.
- **Rights record:** the creator's stated lawful basis, the operations authorized, supporting evidence, review status, and platform/content-policy compliance.

Those are three different things and should be represented as three different records in the system.

---

## 2. Product thesis

### 2.1 The experience

The product is a hybrid of four familiar grammars:

- **Short-form video:** immediate personality, recognizable format, replayable punchline.
- **Music practice:** notation, transposition, polyrhythm, hand independence, and progressively stricter performance.
- **Authored rhythm-game level:** readable telegraphing, retries, difficulty variants, creator identity, and completion prestige.
- **Competitive rating:** calibrated skill, uncertainty, fair matching, seasonal ladders, and transparent progress.

The novelty is the loop between them:

```mermaid
flowchart LR
    A[Creator-owned clip] --> B[Time-aligned musical chart]
    B --> C[Playable FizzRanked challenge]
    C --> D[Attempt + diagnostic score]
    D --> E[Replay / share card / battle result]
    E --> F[New players and remixes]
    F --> C
```

The source video should remain recognizable and attributed, while the play layer creates a new reason to watch, learn, retry, compete, and share.

### 2.2 The referenced reel as the initial design reference

The referenced Israel Strom reel combines:

- face-cam/personality;
- a keyboard/DAW performance context;
- a dense scrolling rhythm chart;
- a comic framing device (“Stop sending me this game”);
- a public difficulty claim (“level 8 max settings 80 bpm”);
- comments asking what the game/site is.

That suggests a strong wedge: the audience already understands the content as a game even when it is currently a music-practice interface. The MVP does not need to teach viewers what a challenge is; it needs to let them click and play it.

### 2.3 The product's most important constraint

It must feel like a game made from music theory, not a music worksheet wearing game cosmetics.

That means:

- retries begin quickly;
- a run is short enough to share;
- errors are visually and musically satisfying;
- difficulty has a readable shape;
- the level has authored “moments,” not only detected beats;
- a score tells a player what happened, not merely `87%`;
- personality and jokes survive the transformation.

---

## 3. Candidate MVPs

These are separate experiments, not features that must ship together.

### MVP A — The Challenge Page (recommended first)

**Promise:** “Play this impossible-looking 20-second FizzRanked challenge.”

Scope:

- one creator-owned MP4;
- one authored chart with four difficulty arrangements;
- keycaps and desktop Web MIDI;
- calibration;
- score, early/late histogram, combo, and replay event log;
- public challenge URL;
- local/global leaderboard segmented by input mode;
- no public editor and no platform OAuth.

What it tests:

- Is watching transformed into wanting to play?
- Is two-hand music-theory gameplay legible?
- Do difficulty variants create progression?
- Do people retry and share results?

This MVP can be built without solving social-platform ingestion, automated copyright evaluation, AI charting, or live battle infrastructure.

### MVP B — Creator Studio

**Promise:** “Turn your own clip or MIDI into a playable challenge.”

Adds:

- upload and transcode;
- MIDI/MusicXML import;
- timeline editor with grid, tempo map, hand/lane assignment, and preview;
- automatic reduction from Legend to easier arrangements;
- draft/private/unlisted/public states;
- rights attestation and attribution metadata;
- creator analytics.

What it tests:

- Can an expert author a good challenge in under 20 minutes?
- Which operations consume the time: alignment, transcription, hand assignment, or difficulty reduction?
- Does the content supply grow without an internal production team?

### MVP C — TikTok-linked Wrapper Spike

**Promise:** “Connect TikTok, choose one of your public videos, and attach a FizzRanked chart.”

This should be a technical and policy spike, not the first production dependency.

Possible flow:

- TikTok Login Kit;
- request `user.info.basic` and reviewed `video.list`;
- show recent public-video metadata;
- use TikTok Embed Player rather than downloading the clip;
- run an unranked chart synchronized to `onCurrentTime`;
- link back to the original post;
- separately invite the creator to upload the original file for ranked/processed versions.

What it tests:

- Is embed timing stable enough for a casual mode?
- Does connecting an account improve creation conversion enough to justify app review and platform dependency?
- Does an “embedded preview → upload original for ranked play” funnel feel coherent?

### MVP D — AI Overdub Lab

**Promise:** “Give a voice, phrase, or meme a musically absurd but playable FizzRanked arrangement.”

Scope:

- creator-owned short audio/video upload;
- estimate tempo, beats, onsets, and pitch contour;
- quantize speech/singing into editable note candidates;
- generate 3–5 constraint-based harmonization variants;
- human editor chooses and repairs;
- synthesize the overdub and derive the chart from the approved MIDI.

What it tests:

- Does AI reduce ideation time or merely create cleanup work?
- Which transformations feel recognizably FizzRanked rather than like generic AI music?
- Can the transformation produce a game level and a funny video at the same time?

### MVP E — Ghost Battle

**Promise:** “Race another player's recorded run on the same chart.”

Adds:

- asynchronous opponent selection;
- deterministic replay visualization;
- score-delta strip;
- rematch;
- Glicko-2 only after results are sufficiently trustworthy.

This creates most of the competitive feeling with much less networking, moderation, and clock synchronization than live random 1v1.

### What should not be in the first MVP

- open uploads from arbitrary users;
- Instagram/TikTok downloading or scraping;
- universal “paste any link” conversion;
- real-time camera or voice chat;
- random Omegle-style pairing;
- battle pass;
- paid cosmetics inventory;
- automatic public publishing without creator review;
- fully autonomous AI chart publishing;
- a single global Elo number that mixes keyboards, MIDI, difficulty families, and unverified runs.

### MVP F - Reaction Challenge Lab

**Promise:** “Turn your commentary, performance, or response into the playable part of a challenge.”

This is a controlled research mode, not a shortcut to an unrestricted media catalogue.

Scope:

- uploader identifies the underlying source and provides attribution;
- uploader selects a declared basis: permission/licence, public domain, fair use/fair dealing, or another lawful basis;
- uploader identifies how much of the underlying work appears and why it is needed;
- creator chooses `MY_REACTION_ONLY` or `FULL_COMPOSITE` as the chart target;
- `MY_REACTION_ONLY` may proceed to review; `FULL_COMPOSITE` remains private unless separately cleared or approved;
- public playback and ranked eligibility are controlled by a reaction-specific rights state;
- takedown disables the composite media and public challenge while preserving the private event/chart record for evidence or lawful replacement.

What it tests:

- whether reaction speech, gestures, singing, added harmony, and edits make good targets;
- whether the challenge remains intelligible when it charts the reactor rather than the underlying clip;
- whether the provenance and review workflow is usable without pretending to adjudicate fair use automatically.

---

## 4. Difficulty model

Easy, Medium, Hard, and Legend should be arrangements of the same musical idea, not four arbitrary score thresholds.

### 4.1 Difficulty dimensions

Each chart can be measured along independent axes:

- **event density:** target events per second and peak events per second;
- **simultaneity:** notes required at one instant;
- **hand independence:** difference between the periodic structures assigned to left and right hands;
- **polyrhythmic denominator:** least-common-subdivision complexity and coincidence frequency;
- **pitch span:** semitones and physical key travel;
- **chord complexity:** cardinality, voicing width, and inversion changes;
- **syncopation:** distance from strong metrical anchors;
- **reading horizon:** how much advance notice a player receives;
- **tempo and tempo variance:** including local ramps;
- **hold complexity:** overlapping note-on/note-off obligations;
- **error recovery:** whether one miss causes a cascade.

The displayed label is a bucket; the internal difficulty record should preserve the vector.

### 4.2 Initial arrangement rules

| Difficulty | Arrangement intent | Example constraints |
|---|---|---|
| Easy | Recognize the gesture | One hand or mirrored hands; salient onsets only; no more than 2 simultaneous notes; generous reading horizon. |
| Medium | Perform the groove | Two hands; simple 2:3 or complementary rhythms; reduced voicings; moderate syncopation. |
| Hard | Perform the authored idea | Full two-hand independence; most pitches/voicings; dense local passages; standard windows. |
| Legend | Perform the joke literally | Full chart, nested tuplets/polymeter, maximal voicing, optional stricter ranked rules. |

Difficulty reduction should be deterministic and reversible where possible: remove low-salience notes, collapse voicings, preserve phrase landmarks, simplify one hand at a time, and never silently move a target away from the musical event it represents.

### 4.3 Difficulty calibration research

Do not assign the final labels from note counts alone. After collecting attempts, fit a model that estimates the probability a player of skill `s` will clear chart `c`. Item-response theory is a better conceptual model for asynchronous charts than pretending every chart is a human chess opponent. The chart's empirical difficulty should be versioned separately from its creator-declared label.

---

## 5. Media model

### 5.1 Core entities

#### `SourceMedia`

The thing the creator points at or supplies.

```text
id
owner_user_id
source_kind: upload | tiktok_embed | instagram_embed | licensed_library | generated
platform_account_id?
platform_media_id?
permalink?
original_filename?
content_hash?
duration_ms
rights_status
attribution
created_at
deleted_at?
```

#### `PlayableAsset`

A file the service can actually process and serve.

```text
id
source_media_id
storage_key
asset_role: mezzanine | web_video | audio_mix | stem | thumbnail | share_render
codec / container / sample_rate / dimensions
processing_version
retention_class
```

An embed can exist as `SourceMedia` without having any `PlayableAsset`.

#### `MediaManifest`

The canonical provenance record for a source. It carries source identity, content hashes, attribution, uploader identity, external source URL, rights status, and moderation state. `SourceMedia` identifies the product object; `MediaManifest` explains why and how the service may use it.

#### `EventMap`

A media-free analytical record containing onset times, tempo segments, pitch estimates, classifications, and confidence values. It must not contain source audio, video frames, thumbnails, copied lyrics, isolated vocals, or reusable samples.

#### `RightsGrant`

```text
id
source_media_id
grantor_user_id
basis: original_creator | written_permission | licensed_library | public_domain | claimed_exception | platform_embed_only
allowed_operations: display | transcode | analyze | transform | publish | export
territory?
expires_at?
attestation_version
evidence_reference?
revoked_at?
```

The software should not infer `transform` from `platform_embed_only`.

Publication state is separate from the user's asserted basis:

```text
PRIVATE_DRAFT
RIGHTS_ATTESTED
REVIEWED_ORIGINAL
LICENSED
REACTION_ATTESTED
REACTION_REVIEWED
BLOCKED
```

Ranked eligibility, featuring, export, and replay rendering must read this state. They must not rely on a generic `is_public` flag.

#### `FizzRankedChart`

A time-aligned set of targets and musical metadata, independent of a rendered video.

#### `RightsCase`

A notice, complaint, review, counter-notice or response, evidence bundle, disposition, affected hashes, and enforcement actions. Rights operations must be auditable without reading support inboxes.

#### `Arrangement`

A difficulty/ruleset-specific view of a chart.

#### `Attempt`

A player, arrangement version, calibration profile, input mode, raw event log, computed judgement set, and final score.

#### `Replay`

A compact, deterministic representation of an attempt. It should reference immutable chart/ruleset versions so later scoring changes cannot rewrite history.

### 5.2 Acquisition modes

| Mode | Can display? | Can precisely synchronize? | Can analyze/transform? | Suitable for ranked? | Initial recommendation |
|---|---:|---:|---:|---:|---|
| Creator uploads original file | Yes | Yes | With grant | Yes | Primary |
| Licensed FizzRanked library | Yes | Yes | Per licence | Yes | Primary |
| TikTok Embed Player | Yes | Possibly, with player messages | No raw asset; policy-dependent | Not initially | Unranked spike |
| Instagram embed/oEmbed | Yes | No robust public control surface identified | No; oEmbed is display-only | No | Attribution/preview only |
| Instagram Professional media URL | Sometimes | If fetched into permitted player | Requires policy and rights review; URL may be omitted | Not until reviewed | Creator-account spike |
| Arbitrary pasted social URL | Sometimes | Unreliable | No | No | Do not ship |

### 5.3 Retention classes

- **Transient:** upload chunks, extraction intermediates, failed jobs; delete automatically.
- **Project:** creator source and approved derived assets; delete on creator request subject to backups policy.
- **Published:** immutable chart version and serving assets; soft-delete immediately, purge on schedule.
- **Replay:** event logs and tiny metadata; user-deletable and retention-limited.
- **External reference:** platform IDs, permalinks, attribution, and token-scoped metadata; refresh or delete under platform policy.

### 5.4 Media deletion behavior

Deletion must be compositional:

- revoking a platform connection deletes tokens and stops refreshes;
- deleting a source unpublishes dependent challenges unless another valid rights-bearing source exists;
- platform removal makes an embed unavailable automatically but should also mark the challenge unavailable after webhook/poll detection;
- leaderboard rows may retain a non-identifying score only if the terms/privacy policy clearly permit it;
- exported posts on TikTok/Instagram are separate copies and cannot be assumed to disappear when a FizzRanked project is deleted.

---

## 6. Platform research

### 6.1 TikTok

#### Supported pieces

- [Login Kit](https://developers.tiktok.com/products/login-kit/) is TikTok's OAuth 2.0 login and authorization product.
- The [Display API](https://developers.tiktok.com/docs/en/display-api-overview) exposes user info plus `/v2/video/list/` and `/v2/video/query/` for an authorized user's public videos.
- Video-list results include metadata such as ID, duration, description, cover URL, share URL, and embed URL; they do not represent a general raw-video download entitlement. TikTok's own guide tells developers to use the returned embed links in webviews ([Display API get started](https://developers.tiktok.com/docs/en/display-api-get-started)).
- The [Embed Player](https://developers.tiktok.com/docs/en/embed-player) supports `play`, `pause`, `seekTo`, mute, state changes, and `onCurrentTime`. This is the strongest available social-player surface for an experimental FizzRanked wrapper.
- The [Content Posting API](https://developers.tiktok.com/products/content-posting-api/) can upload a draft or directly post a creator-approved file to TikTok.

#### Material restrictions

- Login Kit, Display API scopes, and Content Posting require product/app review.
- Unaudited Direct Post clients are restricted to private viewing; TikTok documents a five-user daily cap for unaudited clients and says public posting requires an audit ([Content Sharing Guidelines](https://developers.tiktok.com/docs/en/content-sharing-guidelines)).
- Direct Post requires explicit user consent, creator privacy choices, and a file upload or a URL hosted under a verified domain ([Direct Post](https://developers.tiktok.com/docs/en/content-posting-api-reference-direct-post)).
- TikTok says the intended use is authentic creators posting original content and explicitly lists copying arbitrary content from other platforms as unacceptable.
- The player can be rate-limited per embedding domain.

#### Product interpretation

TikTok account connection is feasible and useful, but it should be framed as:

- connect identity;
- browse public posts;
- attach an unranked embedded challenge or use the post as a reference;
- upload the original source file for processing/ranked play;
- export a newly rendered, creator-approved result back to TikTok.

It should not be framed as “OAuth lets us download and remix anything in your TikTok account.”

### 6.2 Instagram

#### Supported pieces

- Meta offers “Instagram API with Instagram Login” and the older Facebook Login path. Meta's own [Instagram API collection](https://www.postman.com/meta/instagram/documentation/6yqw8pt/instagram-api) describes read/publish capabilities.
- The supported account population is Instagram Professional accounts—Business and Creator. Meta retired Basic Display for personal/consumer accounts in December 2024.
- With reviewed permissions, a professional account can read its media and publish media. The current permission family includes `instagram_business_basic` and `instagram_business_content_publish`.
- Media objects can include `media_url`, `thumbnail_url`, and `permalink`, but Meta's current platform behavior may omit a media URL for copyright-protected or download-protected media. Code must treat it as optional and the implementation team should recheck the [Instagram Platform changelog](https://developers.facebook.com/docs/instagram-platform/changelog) during the integration spike.
- Instagram oEmbed supports Reels, photos, and video for front-end embedding, but its documented limitations prohibit using returned metadata/content or derivations for manipulation, extraction, persistence, or analytics. That is a display surface, not an ingestion loophole.

#### Product interpretation

Instagram should initially be:

- a permalink/attribution target;
- an export destination for creators with supported professional accounts;
- possibly a professional-account media picker after a dedicated review spike.

It should not be the master clock for ranked gameplay. No equivalent to TikTok's documented play/pause/seek/current-time message surface was identified in the public Instagram embed product.

### 6.3 Direct answer: “Instagram Reel or TikTok OAuth sign-ins?”

**TikTok:** yes, including normal TikTok user authorization through Login Kit. Additional scopes such as `video.list` require review and user consent.

**Instagram:** yes, but current media APIs are for Business/Creator professional accounts. Do not design consumer onboarding around every ordinary Instagram user being able to import a personal Reel library.

**Publishing/reposting:** both ecosystems offer approved publishing flows, but “publish a new creator-approved result” is a much safer and more accurate product concept than “repost an existing social clip.” App review, permission scopes, product guidelines, and the rights in the underlying video/audio still apply.

### 6.4 Recommended authentication order

1. First-party account via Google/email/passkey.
2. Optional TikTok connection.
3. Optional Instagram Professional connection.

Social connections should be unlinkable and must never be the only way a user can recover their FizzRanked account.

---

## 7. Rights and policy architecture

The companion legal memorandum is the controlling analysis. This section translates it into product requirements.

### 7.1 Three legal routes, never one blended assumption

Every public media use must rest on at least one recorded route:

1. **Authorization:** the uploader owns or controls the required rights, has permission, uses licensed/public-domain material, or is otherwise authorized.
2. **Copyright exception:** the uploader asserts a fact-specific basis such as U.S. fair use or Canadian fair dealing. This is a review input, not an automated conclusion.
3. **Intermediary procedure:** FizzRanked follows the applicable hosting, notice, takedown, response, records, and repeat-infringer rules. Safe-harbour treatment may limit remedies; it does not establish that the upload is lawful.

OAuth is separate from all three. It proves control of an account token, not ownership of a composition, sound recording, performance, audiovisual work, clip, likeness, or right to commercialize a derivative challenge.

### 7.2 Upload licence and attestation

The uploader retains ownership of their media and grants FizzRanked only the operations required to run the selected service:

- host and store;
- transcode and create delivery assets;
- analyze audio and video;
- generate media-free event maps and playable charts;
- synchronize media with gameplay;
- display and perform a public challenge where permitted;
- generate previews and replays where permitted;
- moderate, disable, preserve evidence, and process disputes;
- export only at the user's direction and only where the rights state permits.

The attestation should say that the uploader owns or controls the material, has permission or a licence, or has another lawful basis - including an applicable exception - for the selected uses. It should not say merely “I own this.” A warranty cannot supply rights the uploader does not possess.

### 7.3 Reaction challenges

A reaction video contains nested rights:

1. the underlying work;
2. the reactor's commentary, performance, edits, face-cam, and other new expression;
3. the FizzRanked event map, chart, presentation, and score system.

The reactor may own layer two without owning layer one. A plausible fair-use or fair-dealing position for the reaction does not automatically authorize FizzRanked's later acts of hosting, extraction, synchronization, charting, featuring, export, and monetization.

The intake must collect:

- underlying source and attribution;
- permission or licence status;
- claimed lawful basis;
- amount and continuity of the underlying work used;
- explanation of the criticism, review, parody, or other purpose;
- chart target: `MY_REACTION_ONLY` or `FULL_COMPOSITE`;
- supporting evidence and reviewer disposition.

The default product rule is:

> A public reaction challenge should primarily gamify the uploader's new contribution, not use a thin reaction layer to convert the underlying work into a commercial game.

Factors supporting review for public play include short necessary excerpts, substantial criticism/commentary, frequent interruption or analysis, complete source attribution, a chart aimed at the reaction, and no practical substitute for the original. Risk rises where the full source plays continuously, the reaction is thin, the chart maps the original song or dialogue, the underlying work drives promotion, or a paid feature is tied to that particular work.

In the United States, fair use is fact-specific and purpose-specific under the four statutory factors. In Canada, fair dealing is purpose-limited; criticism or review also requires identification of the source and identified author, performer, maker, or broadcaster. Gamification itself is not an enumerated Canadian purpose. The Canadian non-commercial user-generated-content exception is not the foundation for a commercial Pro/ranked service.

### 7.4 Derived files and removal

The technical boundary is useful only if the data boundary is real:

- `EventMap` contains measurements and classifications;
- `FizzRankedChart` contains game instructions and original chart decisions;
- neither file contains audio, frames, thumbnails, lyrics, stems, isolated vocals, or samples;
- exact melody transcription, distinctive arrangement, or reconstructable expression receives separate review.

A notice concerning source media disables the public media and the complete challenge. FizzRanked preserves the uploader, notice, hash, chart version, and action log; processes the appropriate response; applies repeat-infringer and re-upload rules; and restores only when the dispute is resolved. A media-independent chart may remain private and may be attached to a lawful replacement source if the chart itself does not reproduce disputed expression.

### 7.5 United States and Canada operations

Before relying on the U.S. hosting safe harbour, FizzRanked should register and publish a DMCA agent, respond expeditiously to compliant notices, maintain and reasonably enforce a repeat-infringer policy, accommodate standard technical measures, and implement the statutory counter-notice process ([U.S. Copyright Office, Section 512](https://www.copyright.gov/512/)).

Canada requires a separate analysis. Hosting provisions appear in section 31.1, while section 41.26 addresses forwarding notices and retaining identifying records in applicable circumstances ([Copyright Act, s. 31.1](https://laws-lois.justice.gc.ca/eng/acts/C-42/section-31.1.html); [s. 41.26](https://laws-lois.justice.gc.ca/eng/acts/C-42/section-41.26.html)). Do not collapse U.S. takedown/counter-notice and Canadian notice-and-notice into a single undocumented support process.

### 7.6 Clean launch corpus and public controls

The ranked launch corpus should consist of founder-owned media, commissioned creators with written licences, public-domain material paired with controlled recordings, expressly licensed catalogue assets, or generated material whose terms permit the intended commercial use.

Before open public publication, the product requires:

- versioned attestation, provenance, attribution, and allowed-operation records;
- rights states enforced by publication, ranking, featuring, replay, and export;
- a claimant intake, uploader response, restoration, and appeal workflow;
- repeat-infringer tracking and adjudicated hash blocking;
- a rapid challenge-disable control and immutable audit log;
- separate reaction review and chart-target fields;
- jurisdiction-specific notice operations;
- age, impersonation, publicity, privacy, and community moderation rules;
- counsel review of the upload licence, platform terms, music treatment, and launch corpus.

The private/curated alpha can be narrower. Open uploads cannot be.

---

## 8. Game engine design

### 8.1 Browser target

The browser is a valid initial engine for desktop play.

- Web MIDI provides high-resolution event timestamps and device access in a secure context ([W3C Web MIDI](https://www.w3.org/TR/webmidi/)).
- It remains unavailable in Safari and iOS Safari, so the product must always support keycaps/touch and clearly label MIDI-compatible environments ([current support table](https://caniuse.com/midi)).
- `requestVideoFrameCallback()` exposes actual video-frame media time and expected presentation time for locally controlled HTML video ([MDN](https://developer.mozilla.org/en-US/docs/Web/API/HTMLVideoElement/requestVideoFrameCallback)).
- Web Audio exposes the audio graph and reports base latency, while the requested latency hint is not guaranteed ([MDN](https://developer.mozilla.org/en-US/docs/Web/API/AudioContext/baseLatency)).

Initial supported matrix:

| Environment | Keycaps | MIDI | Ranked |
|---|---:|---:|---:|
| Desktop Chrome/Edge | Yes | Yes | Yes after calibration |
| Desktop Firefox | Yes | Yes, subject to permission/support testing | Beta |
| Desktop Safari | Yes | No native Web MIDI | Keycaps only |
| iOS/iPadOS browser | Touch/keycaps as available | No native Web MIDI | Casual only initially |
| Android Chrome | Touch/keycaps | Device-dependent Web MIDI | Casual/beta |

### 8.2 Clock hierarchy

The engine must never score from CSS animation position.

For uploaded/local media:

1. Use a monotonic high-resolution engine clock.
2. Maintain an affine mapping from engine time to media/chart time.
3. Use video frame callbacks to observe presentation drift.
4. Schedule audio with Web Audio when the asset is locally controlled.
5. Render notes from chart time on `requestAnimationFrame` or a canvas/WebGL loop.
6. Judge raw input event timestamps against target chart times after applying the calibrated device/user offset.

For TikTok embeds:

1. Treat `onCurrentTime` as an observed external clock.
2. Estimate phase and drift locally.
3. Apply gentle visual correction; never jerk the judgement line mid-run.
4. Keep the mode unranked until measured jitter and update frequency pass the timing study.

Instagram embeds should be preview/display only unless a later documented control API changes this conclusion.

### 8.3 Input abstraction

All inputs become the same event type:

```ts
type InputEvent = {
  eventId: string;
  source: "keyboard" | "midi" | "touch";
  deviceClass: string;
  lane: number;
  pitch?: number;
  velocity?: number;
  action: "down" | "up";
  rawTimestampMs: number;
  calibratedChartTimeMs: number;
};
```

Adapters:

- computer keyboard bindings;
- MIDI note on/off, optionally sustain pedal;
- touch lanes;
- later, microphone onset/pitch input as a separate ruleset.

Do not request MIDI SysEx permission; it is unnecessary and expands the security surface.

### 8.4 Calibration

Keep at least three independent offsets:

- **visual offset:** when the judgement line appears to arrive;
- **audio-output offset:** when sound reaches the player;
- **input bias:** the user's/device's systematic early or late response.

Calibration should include:

- a tap-to-click auditory test;
- a tap-to-visual test;
- a short known-pattern validation run;
- a confidence score and outlier rejection;
- saved profiles per browser/device/output combination;
- a visible warning when Bluetooth or a changed device invalidates the profile.

Glisso itself exposes audio-offset and rhythm calibration and warns that Bluetooth can add 100–300 ms; that is a useful product precedent, not a value to hard-code ([Glisso](https://glisso.net/)).

### 8.5 Rendering

Use a retained scene model with Canvas/WebGL for the playfield and ordinary DOM for accessible controls/results. A library such as PixiJS is optional; the key architectural constraint is that the chart, judgement, and replay logic must not depend on the renderer.

Recommended visual grammar:

- left/right hand use stable FizzRanked hand colors;
- coincidence events visibly fuse;
- upcoming density compresses without becoming unreadable;
- “early/late” appears near the judgement line, not over the video subject;
- face/video framing is creator-selectable;
- reduced-motion and high-contrast modes exist from the start.

---

## 9. Chart and scoring model

### 9.1 Chart schema

```json
{
  "schemaVersion": 1,
  "chartId": "chart_123",
  "sourceDurationMs": 18750,
  "tempoMap": [
    { "atMs": 0, "bpm": 80, "numerator": 4, "denominator": 4 }
  ],
  "events": [
    {
      "id": "n_001",
      "atMs": 1250,
      "durationMs": 250,
      "hand": "left",
      "lane": 1,
      "pitches": [48],
      "kind": "tap",
      "salience": 0.92,
      "phraseId": "p_01"
    }
  ],
  "markers": [
    { "atMs": 1000, "kind": "phrase_start", "label": "3:2 begins" }
  ]
}
```

The source chart records musical intent. Each arrangement references or transforms source event IDs and stores its own immutable version.

### 9.2 Judgement

For every target event:

1. Gather unmatched compatible input events within the maximum window.
2. Compute a deterministic match cost using absolute time error, lane/pitch mismatch, and chord grouping.
3. Match the minimum-cost candidate; never let one input satisfy two targets.
4. For a chord, judge timing centre, completeness, pitch correctness, and spread separately.
5. For holds, judge onset, held proportion, and release only when release accuracy is musically meaningful.

Define signed timing error:

```text
e = calibrated_input_time - target_time
```

Negative is early; positive is late. Preserve the raw event and calibration version so results can be audited.

Initial provisional windows for testing—not final design—might be:

| Judgement | Absolute error |
|---|---:|
| Exact | ≤ 35 ms |
| Clean | ≤ 70 ms |
| Rough | ≤ 120 ms |
| Catch | ≤ 180 ms |
| Miss | > 180 ms or wrong lane/pitch |

These values must be calibrated through human testing and may need device/ruleset policy. A leaderboard must not silently widen windows for one player while comparing the raw score to another.

### 9.3 Score components

Keep score and diagnostics separate.

Suggested normalized performance vector:

- timing accuracy;
- pitch/lane accuracy;
- chord completeness;
- sustain accuracy;
- continuity/combo;
- left-hand accuracy;
- right-hand accuracy;
- coincidence accuracy;
- early/late bias;
- timing dispersion.

The displayed score can combine them, but the results screen should reveal the vector. A high combo should feel exciting without making the score primarily a punishment for one early miss.

### 9.4 Ranked validity

An attempt is ranked only if:

- the media and chart versions are ranked-eligible;
- the client/browser/input mode is supported;
- calibration confidence is acceptable;
- playback did not buffer, seek, lose focus beyond policy, or change rate;
- the event stream passes basic plausibility checks;
- the server can reproduce the client score using the same versioned scorer.

Use one shared scoring package in client and server, with golden test vectors. Do not maintain two hand-copied implementations.

### 9.5 Anti-cheat posture

Browser input can be fabricated. The MVP goal is not perfect prevention; it is making casual cheating inconvenient and keeping suspicious runs out of prestigious surfaces.

Controls:

- server-issued attempt nonce and start deadline;
- signed chart/ruleset version;
- raw down/up event stream, focus/buffer state, and monotonic timestamps;
- rate, impossible chord, identical-jitter, and replay-shape checks;
- delayed public leaderboard publication for extreme records;
- manual review and replay inspection for world records;
- separate verified live-event category later.

---

## 10. Ratings, leaderboards, and competition

### 10.1 Do not call every number Elo

Use different systems for different questions:

- **Challenge score:** how well did the player perform this immutable chart?
- **Leaderboard:** who performed this chart/ruleset/input category best?
- **Performance points:** how strong is a portfolio of chart performances?
- **Match rating:** how strong is a player in head-to-head battles?

### 10.2 Leaderboards

Start with:

- per-arrangement rankings;
- friends/global/creator-community filters;
- input-mode badges;
- accuracy and full-combo categories;
- season and all-time views;
- replay available for top runs.

### 10.3 Player skill

For asynchronous solo play, calculate a performance measure from empirically calibrated chart difficulty and the result vector. Avoid a raw sum of every attempt, which rewards grinding quantity.

For head-to-head play, Glicko-2 is a reasonable starting point because it represents rating, rating deviation, and volatility; Chess.com similarly uses a Glicko-family approach so uncertain/new ratings move more ([Chess.com explanation](https://support.chess.com/en/articles/8566476-how-do-ratings-work-on-chess-com), [Glicko-2 specification](https://www.glicko.net/glicko/glicko2.pdf)).

Maintain separate pools when the competitive rules materially differ:

- keyboard vs MIDI if evidence shows an advantage;
- rhythm-only vs pitch-required;
- casual assists vs ranked rules;
- possibly solo-hand vs two-hand.

### 10.4 Battle progression

1. **Ghost:** race a stored replay.
2. **Scheduled asynchronous duel:** both players get the same seed/chart and a deadline.
3. **Live score race:** synchronized start; transmit score deltas, not every animation.
4. **Live tournament:** authoritative rooms, spectator/replay, moderation, disconnect policy.

An Omegle-style camera/chat layer is a different safety product. It is not necessary for the musical competition and should not inherit the word “battle” by accident.

---

## 11. Creator Studio and level editor

### 11.1 Editor layout

```text
┌──────────────────────── Video / safe-frame preview ────────────────────────┐
│ creator crop, captions, playfield overlay, attribution                      │
└─────────────────────────────────────────────────────────────────────────────┘
┌──────── Transport ───────┬──────────── Timeline / notation ────────────────┐
│ play, loop, count-in     │ tempo grid, waveform, notes, hands, phrases      │
│ 0.5x / 0.75x / 1x       │ difficulty layers and validation warnings         │
└──────────────────────────┴───────────────────────────────────────────────────┘
┌──────── Inspector ───────┬──────── AI / reduction suggestions ─────────────┐
│ time, lane, pitch, hand  │ accept/reject/edit, never silent auto-publish    │
└──────────────────────────┴───────────────────────────────────────────────────┘
```

### 11.2 Required editor operations

- import MIDI/MusicXML;
- record MIDI into the timeline;
- quantize with adjustable strength;
- set tempo/time-signature map;
- drag/stretch/duplicate events and phrases;
- assign hand, lane, pitch, chord, and sustain;
- mark salience and “must preserve” joke moments;
- loop and test-play any region;
- view early/late diagnostics from test runs;
- derive an easier arrangement and compare changes;
- validate impossible overlaps, unreachable spans, silent sections, and missing attribution;
- preview vertical-video safe areas;
- publish a new immutable version.

### 11.3 Creator ergonomics target

For a clean 20-second MIDI-backed clip, an expert should be able to publish four reviewed difficulties in under 20 minutes. If the median remains above that, the next product investment should be authoring assistance—not social features.

---

## 12. AI processing and FizzRanked compilation

### 12.1 Principle

AI should propose a musically meaningful draft; the creator remains the arranger and publisher.

### 12.2 Processing pipeline

```mermaid
flowchart LR
    A[Owned upload] --> B[Transcode + extract audio]
    B --> C[Beat / downbeat / onset analysis]
    B --> D[Optional source separation]
    D --> E[Pitch / note transcription]
    C --> F[Tempo grid + phrase boundaries]
    E --> G[Quantized motif candidates]
    F --> H[Constraint-based harmonizer]
    G --> H
    H --> I[Playable chart candidates]
    I --> J[Creator review and repair]
    J --> K[Render overdub + publish chart]
```

Candidate components for a research implementation:

- FFmpeg for normalized mezzanine/audio extraction;
- librosa or equivalent for onset/tempo baselines ([beat tracker](https://librosa.org/doc/main/api/generated/librosa.beat.beat_track.html));
- Spotify Basic Pitch for instrument/voice audio-to-MIDI candidates; it supports polyphonic, instrument-agnostic transcription and pitch bends but works best on one instrument at a time ([project](https://github.com/spotify/basic-pitch));
- optional Demucs-style separation for vocal/instrument isolation, noting Meta's original repository is archived and the model is computationally expensive ([repository](https://github.com/facebookresearch/demucs));
- a rule/constraint layer for hand span, voice leading, density, collision, and difficulty;
- later learned chart generation. Recent chart-generation work explicitly combines onset detection, beat snapping, and pattern matching, which aligns with a human-editable pipeline rather than a single opaque generation call ([AIIDE paper](https://ojs.aaai.org/index.php/AIIDE/article/view/36808)).

### 12.3 FizzRanked transformation operators

The identity should live in a small vocabulary of named, editable operations:

- pitch-contour quantization of speech;
- diatonic/chromatic planing;
- tritone or upper-structure reharmonization;
- contrary-motion shadow voice;
- nested-tuplet echo;
- metric modulation;
- hand-split polyrhythm;
- cadence bait-and-switch;
- density ramp;
- “literal transcription” of a comedic sound;
- transposition sequence through a creator-selected key map.

A creator should be able to say “apply nested 5:4 echo to phrase 3, preserve the cadence, left hand max span 9 semitones,” then edit the result.

### 12.4 AI evaluation

Evaluate dimensions separately:

- alignment correctness;
- musical salience coverage;
- playability violations;
- hand-assignment plausibility;
- difficulty target accuracy;
- edit distance from approved chart;
- creator time saved;
- creator rating of alignment with the FizzRanked identity;
- player preference vs a human baseline.

Do not optimize a single aggregate “quality” number. A chart can be perfectly aligned and musically boring, or funny but physically impossible.

---

## 13. System architecture

### 13.1 MVP architecture: modular monolith plus workers

Do not begin with many networked microservices. Use clear modules in one application, a durable job queue, and separate compute workers for media/ML.

```mermaid
flowchart TB
    subgraph Browser
      UI[App UI]
      GE[Game engine]
      IA[Input adapters]
      MR[Media renderer]
      RP[Replay recorder]
    end

    subgraph Core
      API[HTTP API / modular monolith]
      WS[Realtime gateway]
      DB[(PostgreSQL)]
      Q[(Job queue)]
      OBJ[(Object storage + CDN)]
      SCORE[Authoritative scorer]
    end

    subgraph Workers
      MEDIA[FFmpeg media worker]
      ML[Transcription / chart worker]
      RENDER[Share render worker]
    end

    subgraph Platforms
      TT[TikTok APIs / player]
      IG[Instagram APIs / embed]
    end

    UI --> API
    GE --> SCORE
    IA --> GE
    MR --> GE
    GE --> RP
    RP --> API
    API --> DB
    API --> OBJ
    API --> Q
    Q --> MEDIA
    Q --> ML
    Q --> RENDER
    WS --> API
    API --> TT
    API --> IG
```

### 13.2 Concrete stack candidate

This is a candidate, not a permanent commitment:

- TypeScript monorepo;
- React/Next.js or Vite for product UI;
- framework-independent `game-core` package;
- Canvas/WebGL playfield;
- Web Audio and Web MIDI adapters;
- Node API with PostgreSQL;
- Redis-compatible queue and ephemeral state;
- S3/R2-compatible object storage plus CDN;
- Python media/ML worker using FFmpeg and research models;
- WebSocket gateway for battles;
- shared versioned scoring library executed by browser and server;
- OpenTelemetry-compatible traces plus product analytics events.

The game core should be testable without a browser. Feed it a chart, calibration, and input event stream; get back judgements and score.

### 13.3 Backend modules

- identity and sessions;
- linked platform accounts and encrypted tokens;
- source media, manifests, rights grants, rights cases, and attribution;
- upload/transcode jobs;
- charts, arrangements, versions, and publishing;
- attempts, scoring, and replay;
- leaderboards and moderation;
- creator analytics;
- notifications;
- billing/entitlements later;
- platform export later.

### 13.4 Initial API sketch

```text
POST   /uploads
POST   /uploads/:id/complete
GET    /media/:id
POST   /projects
POST   /projects/:id/import-midi
POST   /projects/:id/analyze
PUT    /charts/:id/draft
POST   /charts/:id/publish
POST   /projects/:id/reaction-disclosure
GET    /challenges/:slug
POST   /challenges/:id/attempts
POST   /attempts/:id/events
POST   /attempts/:id/finish
GET    /attempts/:id/result
GET    /challenges/:id/leaderboard
POST   /battles/queue
GET    /oauth/tiktok/start
GET    /oauth/tiktok/callback
DELETE /connections/:id
POST   /rights/notices
POST   /rights/cases/:id/respond
POST   /rights/cases/:id/resolve
```

Attempt creation returns a nonce, immutable ruleset/chart references, server time, and eligibility conditions.

### 13.5 Data-store boundaries

- PostgreSQL is the source of truth for users, media manifests, rights grants, rights cases, charts, attempts, and ratings.
- Object storage holds media, chart bundles, and share renders.
- The queue carries idempotent work references, not giant media payloads.
- Redis is disposable coordination/cache, never the only copy of a score or rights grant.

---

## 14. Replays and share artifacts

### 14.1 Replay

A replay is an event stream plus environment facts, not a screen recording.

```text
chart_version
ruleset_version
media_version
calibration_version
input_mode
start_server_time
raw input events
playback state events
computed judgements checksum
client build
```

This allows deterministic playback, compact storage, server verification, and later re-rendering.

### 14.2 Share output

The most important growth artifact may be a 9:16 rendered clip containing:

- creator-approved source video crop;
- playfield/notation;
- player input visualization;
- result/rating change;
- attribution and challenge URL/QR;
- no platform-prohibited watermark when exported through an API whose guidelines disallow promotional overlays.

Export policy must be destination-specific. TikTok's Content Sharing Guidelines say integrations should not add unwanted brand names, logos, watermarks, links, or promotional text to exported content. That means a FizzRanked-branded social render and a TikTok API export may need different treatments.

---

## 15. Security, privacy, and trust

### 15.1 OAuth

- Authorization Code + PKCE where supported;
- state/nonce validation;
- platform tokens encrypted with managed keys;
- least-privilege scopes;
- token refresh isolated server-side;
- connection revocation and deletion;
- never expose platform tokens to the game client;
- audit token access and export operations.

### 15.2 Uploads

- presigned, size-limited uploads;
- allowlisted containers/codecs followed by server transcode;
- malware scanning where applicable;
- no trust in client MIME type or filename;
- strip unnecessary metadata;
- private object ACLs and signed delivery;
- per-user quota and job-budget controls.

### 15.3 Public community

Before open UGC:

- reporting and appeal flows;
- impersonation policy;
- copyright workflow;
- creator block/mute controls;
- username and thumbnail moderation;
- age-appropriate defaults;
- no stranger camera/chat in the initial battle design.

### 15.4 Analytics

Collect product events, not raw creative material by default. Useful events include calibration completion, start, retry, fail/clear, difficulty switch, editor operation durations, publish, share, and challenge-to-player conversion. Define retention and deletion for event data.

---

## 16. Monetization sequence

The governing description is **content-neutral monetization**: purchases buy FizzRanked account capabilities, game identity, creator workflow, or original platform assets. They do not buy media rights or access to a particular copyrighted work. This improves the factual separation but is not a liability firewall. Do not monetize competitive integrity or basic latency correction.

### Free

- play public challenges;
- keycaps and MIDI;
- personal results/replays;
- limited saved drafts;
- core leaderboard participation.

### Creator Pro candidate

- more published challenges and source storage;
- advanced editor operations;
- AI transcription/harmony job credits;
- custom themes and presentation controls;
- analytics;
- higher-resolution share renders;
- collaboration/private review.

### Cosmetics candidate

- judgement-line styles;
- note trails;
- profile frames;
- hand-color palettes with accessibility constraints;
- result-card themes.

All cosmetic art, sounds, avatars, characters, and logos must be original or separately licensed. “Custom sounds” means platform-created or user-controlled sound packs; it does not mean clips extracted from commercial uploads.

### Pro ranking candidate

- extended rating and season history;
- advanced performance diagnostics;
- comparison against personal or verified creator ghosts;
- tournament administration and creator-community ladders;
- profile presentation and verified creator identity;
- expanded private projects, processing, and storage.

Basic ranked eligibility, ordinary leaderboards, calibration, and score verification remain free so paid status does not purchase a competitive advantage.

### Prohibited commercial coupling

- charging to unlock one famous song, clip, or reaction;
- marketing Pro as access to an unlicensed catalogue;
- paying uploaders according to disputed-media consumption before a licensing framework exists;
- exclusive promotion of thin reactions because the underlying source is famous;
- selling replays or custom sounds that reproduce source media without export rights.

### Later economy

A battle pass should wait until seasonal return behavior already exists. It is a packaging mechanism, not the retention mechanism itself.

---

## 17. Research program

The research goal is to discover where the idea is strong and where the media model breaks—not to collect only confirming evidence.

### Track A — Timing feasibility

Build a diagnostic page that records:

- keyboard and MIDI event timestamps;
- audio and visual calibration;
- frame callback timing;
- dropped frames;
- output latency where exposed;
- browser/device/output route;
- local video vs TikTok embed clock observations.

Test matrix:

- Chrome, Edge, Firefox, Safari;
- macOS and Windows first;
- wired speakers/headphones, Bluetooth, and common USB MIDI devices;
- 60/120/144 Hz displays;
- CPU load and background-tab/focus transitions.

Decision thresholds should be empirical. For example: a ranked configuration must have stable calibration and low enough residual timing variance that score ordering is not dominated by device jitter.

### Track B — Core fun and legibility

Produce 8–12 hand-authored challenges:

- 10–30 seconds each;
- a mix of speech-to-pitch, polyrhythm, chord voicing, and literal meme transcription;
- all four difficulties;
- at least two creators/personalities;
- some challenges where the video is essential and some where it is ornamental.

Recruit:

- 10 expert keyboard musicians;
- 10 theory-literate intermediate players;
- 10 rhythm-game players without strong keyboard training;
- 10 curious viewers/casuals.

Measure:

- time to first input and first completed run;
- retry rate and attempts per session;
- difficulty switching;
- percentage who understand early/late feedback;
- self-reported fairness;
- improvement over five attempts;
- desire to share/watch another person play;
- whether video helps or distracts.

### Track C — Creator workflow

Give 5 creators the same three source types:

- clean MIDI-backed performance;
- sung monophonic clip;
- speech/noise meme.

Measure authoring time by operation. Ask creators to score draft usefulness and repair burden. The primary metric is **time to an approved playable chart**, not model transcription accuracy alone.

### Track D — Platform spike

TikTok:

- sandbox app, Login Kit, Display API review path;
- video picker;
- Embed Player event frequency/jitter;
- deletion/private-post behavior;
- Content Posting draft/private test with original assets;
- review requirements and UX-guideline checklist.

Instagram:

- professional-account login path;
- media list and optional-field behavior;
- Reel vs video identification;
- token refresh/revocation;
- content publishing sandbox;
- oEmbed display restrictions;
- document absence of a ranked-quality synchronization surface.

Write down the evidence and date because these APIs change.

### Track E — Rights and policy

Before public uploads or monetized transformations, ask qualified counsel to review:

- creator upload licence;
- composition/master/performance treatment;
- synchronization and derivative works;
- reaction-video intake, U.S. fair-use analysis, and Canadian fair-dealing analysis;
- whether and when full-composite charts or replay exports require additional permission;
- Canadian and U.S. intermediary programs;
- DMCA agent/takedown/counter-notice/repeat-infringer process;
- platform terms and developer policies;
- minors, publicity rights, and moderation;
- export watermarks/branding;
- AI model and training/data licences.

Operational exercises:

- run a mock U.S. notice, counter-notice, restoration, and repeat-infringer case;
- run a separate Canadian notice-forwarding and record-retention case;
- test whether one source hash disables the media, challenge, replay renders, and featured placements consistently;
- review ten reaction examples across the strong/weak factors and measure reviewer agreement;
- confirm that a removed source can be replaced without leaking media through the event or chart files.

### Track F — Rating validity

After enough real attempts:

- estimate chart difficulty from clear probability and score distributions;
- test whether input mode materially changes outcomes;
- test repeat reliability of a player's performance measure;
- simulate matchmaking quality;
- launch Glicko-2 only for actual head-to-head outcomes;
- monitor smurfing, collusion, disconnects, and chart-specific skill effects.

---

## 18. Hypotheses and disconfirmation tests

These are examples to refine before a study; they deliberately include ways to say “no.”

| Hypothesis | Evidence for | Evidence against / pivot signal |
|---|---|---|
| The short video materially improves acquisition. | Challenge pages with creator video produce more starts/shares than playfield-only pages. | Video lowers completion or adds no acquisition lift; make it a share wrapper, not live gameplay background. |
| Four arrangements create an effective funnel. | Players who fail switch down, improve, then move back up. | Players choose one label and churn; redesign adaptive recommendations or reduce variants. |
| Two-hand polyrhythm is a distinct game identity. | Players describe hand independence as the memorable mechanic and seek more. | Players prefer ordinary single-lane rhythm play; narrow to expert creator tool rather than broad game. |
| Creator-assisted AI saves time. | Median approved-chart time falls with equal or better creator rating. | Repair time exceeds manual authoring; keep MIDI import and remove expensive AI from MVP. |
| TikTok embed can support casual synchronized play. | Residual phase error remains perceptually acceptable across tested conditions. | Jitter/update cadence creates visible unfairness; use TikTok only for preview and require upload to play. |
| Competitive rating creates return behavior. | Ghost/rematch users return and seek even opponents. | Players care only about clearing a specific creator challenge; invest in authored progression instead. |

---

## 19. Risk register

| Risk | Severity | Early signal | Mitigation |
|---|---:|---|---|
| Social API access changes | High | Review rejection, scope change, missing fields | Keep owned upload and first-party identity as the core path; isolate platform adapters. |
| Copyright/licensing | Critical | Takedowns, creators cannot warrant audio | Curated rights-clean launch corpus, narrow grants, counsel, notice workflows. |
| Reaction fair-use assumptions | Critical | Full-source reactions, charts target the original, disputes cluster around famous works | Reaction-specific disclosure, `MY_REACTION_ONLY` default, private full-composite state, human review. |
| Safe-harbour process failure | Critical | Notices remain in support inboxes, repeat offenders republish, no evidence trail | Registered agent, jurisdiction-specific workflow, `RightsCase`, audit log, hash controls, drills. |
| Browser latency feels unfair | Critical | Wide residual variance, Bluetooth complaints | Calibration, supported ranked matrix, raw diagnostics, casual modes. |
| Web MIDI excludes Apple mobile | High | Many interested users arrive on iPhone/iPad | Keycap/touch mode, desktop handoff, later native wrapper only if demand supports it. |
| AI charts are uncanny | Medium | High repair time, weak FizzRanked identity | Named constraint operations, creator approval, MIDI-first workflow. |
| Content cold start | High | Few playable levels and low replay | Produce a small excellent creator canon; daily/weekly challenges; remixable arrangements. |
| Scores are easily cheated | Medium initially | Impossible world records | Replay verification, segmented boards, manual top-run review, live category later. |
| Creator editor is too complex | High | >20–30 minute authoring for short clean clip | Record/import MIDI, phrase tools, reductions, internal chart-production service. |
| Live random battle becomes a safety problem | High | Chat/camera abuse requests | No camera/chat; ghost and score-only matchmaking first. |
| Monetization damages authenticity | Medium | Community rejects cosmetics/pass framing | Monetize creator tools and presentation first; preserve free competitive integrity. |

---

## 20. Delivery plan

### Prototype 0 — Timing lab (1–2 engineer-weeks)

- local MP4;
- one JSON chart;
- keyboard and MIDI input;
- calibration;
- deterministic score/replay log;
- diagnostic export.

Exit: the team can explain observed timing error on supported setups and reproduce a run from its event log.

### Prototype 1 — Curated challenge (2–4 additional engineer-weeks)

- polished playfield;
- four arrangements;
- results and retry loop;
- challenge URL;
- server-side attempt verification;
- small leaderboard;
- 3–5 founder/partner challenges.

Exit: external testers voluntarily retry and can explain why they missed.

### Alpha — Creator Studio (4–8 additional team-weeks)

- auth;
- uploads/storage/transcode;
- MIDI import/record;
- timeline editor;
- draft/publish/versioning;
- rights/attribution records;
- publication rights states and a basic `RightsCase` queue;
- moderation/admin basics;
- 8–12 high-quality challenges.

Exit: partner creators can publish without code changes.

### Research beta

- AI transcription/reduction draft;
- ghost race;
- performance points;
- TikTok sandbox integration;
- share rendering/export experiments;
- privacy/deletion and legal-policy hardening.

Exit: one of AI assistance, social integration, or competition shows a measurable retention or supply benefit. Do not automatically graduate all three.

---

## 21. Decisions to make now

1. The canonical source for ranked play is an uploaded/licensed asset, not a social embed.
2. TikTok is the first social-platform spike; Instagram is secondary and professional-account-only.
3. Keycaps are a first-class mode; Web MIDI enhances the experience but cannot be required on Safari/iOS.
4. The first content is curated and rights-clean.
5. The editor is MIDI-first; AI drafts are later.
6. Ghost races precede live random battles.
7. Chart leaderboards precede a universal rating.
8. Rating pools and rulesets are versioned and segmented.
9. Source media, playable assets, and rights grants are separate data models.
10. Reaction challenges are a separate rights class; the default chart target is the reactor's new contribution.
11. Public, ranked, featured, replayable, and exportable are separate permissions derived from rights state.
12. Pro accounts and cosmetics monetize the FizzRanked service, not access to a particular upload.
13. Creator personality and shareability are evaluated as core mechanics, not marketing added after the game.

---

## 22. Open questions

### Product

- Is the primary fantasy “I can play the impossible meme,” “I can become technically better,” or “I can publish transformations”? The product can serve all three eventually, but onboarding must pick one.
- Does pitch accuracy matter at Easy/Medium, or should early modes score rhythm/lane only?
- Should the source audio be audible, ducked, stem-separated, or replaced by the player's synth?
- Is a fail state desirable, or should every run finish and receive diagnostics?
- What visual metaphor feels owned by FizzRanked rather than borrowed from falling-note games?

### Technical

- What is the measured update cadence and jitter of TikTok `onCurrentTime` across browsers?
- Can Firefox Web MIDI be supported confidently enough for ranked play?
- Do keyboard ghosting and rollover materially affect dense two-hand charts?
- Should ranked audio be predecoded Web Audio buffers for short clips or HTML video as master?
- Can share rendering happen client-side for small clips, or is server rendering required for consistency and rights controls?

### Rights/platform

- What exact creator grant is acceptable for commercial transformation and social export?
- Which platform-provided music licences do not travel to FizzRanked?
- What does Meta app review permit for a challenge attached to professional-account media?
- Can a TikTok embedded-player challenge comply with all display/attribution requirements while overlaying a separate playfield?
- Which transformations require composition and master clearances even when the creator owns the video recording?
- What evidence threshold moves a reaction from `REACTION_ATTESTED` to `REACTION_REVIEWED`?
- May any full-composite reaction be featured or ranked without permission from the underlying rights holder?
- Which chart fields are sufficiently expressive that they should be disabled with the source rather than retained privately?
- How will U.S. and Canadian cases be routed when the uploader, claimant, company, and hosting infrastructure are in different countries?

### Business

- Will creators pay for faster authoring/analytics, or will players fund cosmetics/subscription?
- Is the first market expert musicians, music students, rhythm-game players, or followers of specific creators?
- Does the most valuable output live on the FizzRanked site or as a creator-exported short video?
- Do Pro analytics, seasonal ladders, and original cosmetics generate revenue without concentrating use on disputed media?

---

## 23. Source notes

Primary/current technical and policy references used in this brief:

- [TikTok Login Kit](https://developers.tiktok.com/products/login-kit/)
- [TikTok Display API overview](https://developers.tiktok.com/docs/en/display-api-overview)
- [TikTok Embed Player](https://developers.tiktok.com/docs/en/embed-player)
- [TikTok Content Posting API](https://developers.tiktok.com/products/content-posting-api/)
- [TikTok Content Sharing Guidelines](https://developers.tiktok.com/docs/en/content-sharing-guidelines)
- [Meta's Instagram API collection](https://www.postman.com/meta/instagram/documentation/6yqw8pt/instagram-api)
- [Glisso](https://glisso.net/)
- [W3C Web MIDI specification](https://www.w3.org/TR/webmidi/)
- [MDN video-frame callback](https://developer.mozilla.org/en-US/docs/Web/API/HTMLVideoElement/requestVideoFrameCallback)
- [U.S. Copyright Office: musical works and sound recordings](https://copyright.gov/engage/docs/recording.pdf)
- [U.S. Copyright Office: fair use](https://www.copyright.gov/fair-use/more-info.html)
- [U.S. Copyright Office: fair-use FAQ](https://www.copyright.gov/help/faq/faq-fairuse.html)
- [U.S. Supreme Court: *Andy Warhol Foundation v. Goldsmith*](https://www.supremecourt.gov/opinions/22pdf/21-869_87ad.pdf)
- [U.S. Copyright Office: Section 512](https://www.copyright.gov/512/index.html)
- [Canada Copyright Act §29.1: criticism or review](https://laws-lois.justice.gc.ca/eng/acts/C-42/section-29.1.html)
- [Canada Copyright Act §29.21](https://laws-lois.justice.gc.ca/eng/acts/C-42/section-29.21.html)
- [Canada Copyright Act §31.1](https://laws-lois.justice.gc.ca/eng/acts/C-42/section-31.1.html)
- [Canada Copyright Act §41.25](https://laws-lois.justice.gc.ca/eng/acts/c-42/section-41.25.html)
- [Canada Copyright Act §41.26](https://laws-lois.justice.gc.ca/eng/acts/C-42/section-41.26.html)
- [Glicko-2](https://www.glicko.net/glicko/glicko2.pdf)
- [Spotify Basic Pitch](https://github.com/spotify/basic-pitch)
- [Time-based Chart Partitioning for rhythm-game generation](https://ojs.aaai.org/index.php/AIIDE/article/view/36808)

Platform facts should be rechecked immediately before implementation or app review; several source pages were updated during 2026.
