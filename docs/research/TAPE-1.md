# Tape 1 haul

> **Archive notice — 1 November 2026:** `beta-archive`. This detector haul is preserved as future automated-authoring research and is not an Alpha dependency. See [V1 Alpha](../alpha/README.md).

**Status:** `beta-archive`; former haul ledger. No row is an Alpha dependency.  
**Date:** 30 October 2026  
**Clip:** `v15044gf0000dbhbbt7og65nf0rvfm8g.mov`, 105380 ms, outside this repo  
**Registry:** ontology E7

Archetype 3 on this file is an HPSS cloud: 586 percussive events, 604 harmonic events, beat residual 116.5 ms, owner `none`. That file stays the calibration exhibit. It is one row in this haul. The rebuild that replaces HPSS as the product path is [MVP-SOLUTION.md](MVP-SOLUTION.md). This ledger does not retire a row by that naming.

Nothing below is a pipeline. A row is one detector on one input. A chain such as “Demucs, then SAM on the vocal stem” is a hypothesis cell. It runs only after both parents have a probe, and it does not outrank the parents.

---

## 0. Claim

> On this encode, every detector already named in the research corpus emits a probe, or a refusal with a machine-readable reason. The ledger is the result. A hybrid is chosen later, from that ledger, per class, under the harness rule that a challenger must beat the previous stage on the class it owns.

Two runs of the same row, same profile, same seed, serialize the same events. The movie is not copied into a repo. `out/archetype-2.fizz` and `out/archetype-3.fizz` are not overwritten. No row writes `out/tape-1.fizz` until the ledger has no `not_started` lines. That file, when it exists, is an assembly of rows that won their class. It is not this spec’s job to name them.

---

## 1. What is frozen

These do not move to make any row look more musical.

| Constant | Value |
|---|---|
| Snap budget | 12 ms |
| Coverage margin | 0.04 |
| Subdivision menu | `{2, 4}`, then `{3, 6}`, then `{5, 7}` |
| Owner gate | beat-to-nearest-voter residual, refused above 40 ms |
| Prior band | 100–135, a name only |
| Scoring | per class. One blended F is not a decision |
| Ear check | still a person. Thirty events. The haul does not fill it |

A row whose music stem stays over 40 ms has finished. That is a residual, not a reason to try the next model as the answer.

Probe shape is [research/frameworks/harness/PROTOCOL.md](../../research/frameworks/harness/PROTOCOL.md). Output directory: `research/frameworks/haul/<row_id>.json`. Wavs stay under `research/frameworks/haul/audio/` and are gitignored. The ledger is `research/frameworks/haul/LEDGER.md`.

---

## 2. Rows

Sources, and only these: [prd-1-prior-art.md](prd-1-prior-art.md), [PRD-1 §6](../prd/PRD-1-fizz-engine.md), [BUILD-ENGINE-ALGO](../prd/BUILD-ENGINE-ALGO.md) EN-SEP and EN-TYPE, [candidates.json](../../research/frameworks/harness/candidates.json), [separation/NOTES.md](../../research/frameworks/separation/NOTES.md). Tools that are not in that list do not get a row tonight.

`Where` is the only machine that can run the row. `Block` empty means this Mac can run it on the file in place.

### Already a tape

| Row | Detector | Input | Where | Block |
|---|---|---|---|---|
| R01 | librosa onset, archetype 1 | mix | local, already written | none. Re-emit the probe. Do not reconvert the exhibit |
| R02 | librosa HPSS percussive + harmonic, archetype 3 | mix | local, already written | none. Same |

### Local lab, installed

| Row | Detector | Input | Where | Block |
|---|---|---|---|---|
| R03 | Silero VAD 6.2.3 | mix | `research/frameworks/speech` | none |
| R04 | faster-whisper tiny | mix | same | none. Word draft. Not a 12 ms snap |
| R05 | torchcrepe tiny | mix | `research/frameworks/music` | none |
| R06 | basic-pitch 0.4.0 | mix | same | none |
| R07 | PySceneDetect 0.7.2 | the `.mov` picture | `research/frameworks/cuts-metrics` | none |
| R08 | librosa `beat_track` + tempogram | HPSS percussive envelope | `fizz-engine` meter, constants frozen | none. This is the residual we already have, recorded again as a probe |

### Same tools, larger or alternate weights, not installed

| Row | Detector | Input | Where | Block |
|---|---|---|---|---|
| R09 | faster-whisper small | mix | local if RAM allows, else GPU | public weights. This Mac may refuse `oom` |
| R10 | faster-whisper medium | mix | GPU | public weights. Disk and VRAM |
| R11 | WhisperX | mix | GPU | not installed. BSD-2. Word times stay a proxy for syllables |
| R12 | BeatNetLite, and upstream BeatNet if the lite wrapper is not enough | mix | GPU or a machine with the weights | madmom DBN weights are CC BY-NC-SA. Research row. Phase proposal only |
| R13 | madmom beat processor, direct | mix | same | same weights. Research row. Not a product dependency |
| R14 | aubio onset + tempo | mix | local, if it builds | GPL-3.0. Research row only. A number, not a ship |
| R15 | Essentia onset + rhythm | mix | local, if it builds | AGPL-3.0. Research row only |
| R16 | Open-Unmix `umxl` | mix | Ran on this Mac’s CPU, 30 October 2026. See the layer rerun in [the ledger](../../research/frameworks/haul/LEDGER.md). Weights CC BY-NC-SA | No ambient class. Residual was 0.5% of mix energy. Vocal and music are simultaneous and the vocal is most of the energy. Meter on the drum layer still refused |
| R17 | allin1 | mix | GPU | section labels. Not a transient tape. Still a row, because the corpus names it |
| R18 | fast-langdetect | mix or a speech stem | local | density prior only. Not events. Ledger notes the language tag and stops |
| R19 | JDCNet / a singing-voice detector | mix | GPU | The corpus says this row exists only if sung-vs-spoken rows disagree. It stays `not_started` until R05 and the separator vocal rows are in. It is not skipped in advance |

### Separators

Each of these runs on the **original mix**. Prompts, when the model takes text, are the four already pinned: `person speaking`, `singing voice`, `drums`, `background music`. Chunks about 15 s. SAM `predict_spans` false, `reranking_candidates` 1, rankers off. Demucs is not limited to drums. Full stem sets are rows. Drums-only is another row. Nobody’s stem is “the bed” until the meter column exists for every stem.

| Row | Detector | Input | Where | Block |
|---|---|---|---|---|
| R20 | Demucs `htdemucs`, four stems | mix | GPU, ≥ 32 GB RAM or CUDA | weights download on first run. No account. Official weights research-use only |
| R21 | Demucs `htdemucs --two-stems=drums` | mix | same | same |
| R22 | Demucs `htdemucs_ft`, four stems | mix | same | same package, slower. Named in the pin as the variant we do not *start* with. It is still a row |
| R23 | SAM Audio small, four prompts | mix | GPU, ≥ 24 GB VRAM | Hugging Face access to `facebook/sam-audio-small`, then `hf auth login` on that machine |
| R24 | SAM Audio base, four prompts | mix | GPU, more VRAM than small | same gate, `facebook/sam-audio-base` |
| R25 | SAM Audio large, four prompts | mix | GPU, largest of the three | same gate, `facebook/sam-audio-large` |
| R26 | AudioSep base, four prompts | mix | GPU, conda env pinned to Python 3.10.9 / torch 1.13.1 / CUDA 11.6 | checkpoint `audiosep_base_4M_steps.ckpt` from the AudioSep HF space. Code MIT. Checkpoint rights separate |
| R27 | SAM Audio small, picture mask on mouth and room | mix + the picture | same GPU as R23 | BUILD second probe. The video has to be allowed off the machine. Runs after R23, not instead of it |

### Chains

These are cells, not the architecture. Each waits on its parents. Each is scored beside the parents, not above them.

| Row | What | Waits on | Block |
|---|---|---|---|
| R28 | SAM small, two prompts (`person speaking`, `singing voice`), on the Demucs vocal stem | R20 and R23 | same HF gate |
| R29 | SAM small, same two prompts, on the Open-Unmix vocal stem | R16 and R23 | same |
| R30 | SAM small, same two prompts, on the AudioSep “person speaking” plus “singing voice” sum | R26 and R23 | same |
| R31 | Silero + faster-whisper tiny on every vocal-like stem the separators actually wrote | that stem’s row | none, once the wav is local |
| R32 | faster-whisper medium on those same stems | R10 weights, and the stem | GPU |
| R33 | basic-pitch on every non-vocal stem | that stem’s row | local once the wav is home |
| R34 | torchcrepe on every vocal-like stem | that stem’s row | local once the wav is home |
| R35 | librosa onset on every stem | that stem’s row | local |
| R36 | frozen meter on every stem a human might call a bed (`drums`, `background music`, Demucs `other`, Open-Unmix accompaniment) | that stem’s row | local. One residual per stem. No “lowest residual wins” until this column is full |
| R37 | Montreal Forced Aligner, vowel nuclei, on a speech stem | a speech stem and a **human** transcript | conda, an acoustic model, and the transcript. No transcript → `refused: no_transcript`. Whisper text is not that transcript |
| R38 | aligner on singing | a sung stem and a **written lyric line** | same. No lyric → `refused: no_lyric`. Open speech models are not assumed to time singing |

Leftover energy after a separator is stored and peak-picked by nobody. That refusal is part of the row, not a later cleanup.

### Explicitly not rows

Cascade is an interaction reference. Mapperatorinator and audio2chart emit charts. Rubber Band is a render library. Essentia and aubio are rows above only because the corpus names them as measurements we might want and must not ship. Models that are not in the corpus — other Demucs ids (`mdx_extra`, `htdemucs_6s`), other source-separation papers — do not get added in the middle of the night.

---

## 3. What a finished ledger allows

The meter proof does not change. Until R36 has a residual for every bed-like stem, “the mixture was the failure” is a guess.

| Question | Answered by |
|---|---|
| Did any bed stem clear 40 ms | R36, all of it |
| Did speech get typed without voting | R03, R04, R11, R31, R32, R37 |
| Did singing get note attacks rather than a speech label | R05, R06, R33, R34, and R19 only if those disagree |
| Did a picture cut show up | R07 |
| Which separator to keep | not this document. Harness `hybrid_keeps`: challenger F strictly greater than the previous stage, on that class only |

The algo does not start on this clip off the back of one promising stem.

---

## 4. Goals

A goal is a ledger state. A nicer BPM is not a substitute.

| ID | Done when | Status |
|---|---|---|
| H0 | `LEDGER.md` exists and lists R01–R38, each `not_started`, `refused` with a reason, or `ran` with a probe path and a sha256 | open |
| H1 | Every row whose block is empty has `ran` | open |
| H2 | Every separator row has `ran`, or `refused` with `rights_upload_blocked`, `hf_access_denied`, `oom`, or `weights_not_present` | open |
| H3 | R36 has one beat residual per bed-like stem that actually exists. Missing stems stay blank. They are not filled from another model | open |
| H4 | R37 and R38 are `ran` or `refused: no_transcript` / `no_lyric`. They are not filled by Whisper | open |
| H5 | No exhibit hash moved. Archetype 2 `98819cf52caa…`. Archetype 3 `6b8e64f47d17…` | open |
| H6 | A person counts thirty events. The haul does not fill this | open |

H1 can finish on this Mac tonight. H2 cannot.

---

## 5. Logins, MCP, and connections

No connected MCP in this session can separate audio, transcribe this file, rent a GPU, or download a gated weight. TradingView, Oddsmith, G7, and Origin are not part of this haul. The browser can open a demo page. A demo page is not a probe.

### Must be answered before any cloud row

| # | Connection | What “yes” looks like | Rows it unblocks |
|---|---|---|---|
| C0 | Rights | A yes that this exact `.mov` may be copied to one rented GPU and deleted there after the wavs come home. Without it, cloud rows are `refused: rights_upload_blocked` and the haul stays local | R09–R13, R16, R17, R19–R30, R32 |
| C1 | Hugging Face | An account that has been **approved** on `facebook/sam-audio-small`, `facebook/sam-audio-base`, and `facebook/sam-audio-large`. A token from `hf auth login` (or `HF_TOKEN`) present on the GPU machine, not only on this Mac. Approval is gated and is not instant | R23–R25, R27–R30 |
| C2 | One GPU vendor | One of the following, with billing already able to start an instance. This spec does not pick the vendor | the same cloud rows |

Vendor details, so the login is specific:

| Vendor | What has to exist | How the haul would use it |
|---|---|---|
| Vast.ai | Account, card, an SSH public key | SSH, one instance, ≥ 24 GB VRAM, 48 GB comfortable for SAM large. Weights download once. Instance stops when the wavs are home |
| RunPod | Account, card, SSH or API key | Same shape. Cleaner SSH, usually more expensive |
| Modal | Account and a Modal token (`modal token set`) | Scripted job. Pay per second. No long-lived box |
| Google Colab | A Google login, and a runtime with ≥ 24 GB (A100 or L4; free T4 at 16 GB is the wrong machine) | Last. It is not a reproducible overnight job |

There is no Vast, RunPod, Modal, or Hugging Face MCP in this workspace. The connection is a token or an SSH key in the environment. Inventing a browser session against a Space does not create one.

### Other blocks that are not accounts

| Block | Fact | Rows |
|---|---|---|
| This machine | Apple M2, 8 GB RAM. SAM and Demucs weights are not on disk and are not getting downloaded here | all separator rows |
| conda | Not installed. AudioSep’s upstream env and Montreal Forced Aligner both expect it. Docker on the GPU box is the substitute | R26, R37, R38 |
| Transcript | Does not exist. The haul will not type one from the picture or from Whisper and call it the aligner input | R37 |
| Lyric | Does not exist | R38 |
| Whisper tiny | Already cached under the local Hugging Face hub. No login | R04, R31 |
| ffmpeg | `/opt/homebrew/bin/ffmpeg` | decode for every local row |
| Demucs weights | No login. First run on the GPU pulls them. Research-use only | R20–R22 |
| AudioSep checkpoint | Public tree on the AudioSep HF space, per the pin. A HF token avoids rate limits. Checkpoint license is still a counsel item before any product use, not before the research row | R26 |

### What this session can do with zero new logins

R01–R08, and R14, R15, R18 if they install. Everything else waits on C0, and the SAM rows also wait on C1, and all of those wait on C2.

---

## 6. Order

1. Write the ledger with R01–R38 set to `not_started`.
2. Run every row whose block is empty. Record `ran` or `oom`.
3. Stop. Cloud rows stay `not_started` until C0, C1, and C2 are actually true.
4. On the rented machine, run separator rows on the mix first. Bring wavs home. Stop the machine. Do not listen for a BPM on the box.
5. Run the chain rows that now have parents. Run R36 on every bed-like stem before anyone ranks them.
6. R37 and R38 wait on a person.

---

## 7. Out of scope

Picking the hybrid. Training a model. Retuning the gate. A play map. A difficulty. Overwriting the Archetype 3 exhibit. Copying the movie into git. Adding a model that is not already named in the corpus. Treating a Hugging Face Space or the Meta playground as a row.
