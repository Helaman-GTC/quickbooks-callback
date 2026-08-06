# Framing Playbook

Piece-rate pricing, schedule and crew expectations for labor-only residential
framing. Governed by `GTC-OPERATING-PLAYBOOK.md` v1.0 (HC-1 … HC-6).

## Layout

| Path | What it is | Hand-edited? |
|---|---|---|
| `piece-rate.js` | The model. No dependencies. | ✅ |
| `make-brief.js` | Generates the internal job brief. | ✅ |
| `make-agreement.js` | Generates the crew agreement (EN + ES). | ✅ |
| `PLAYBOOK.md` | **Method only — no job numbers.** Gates, KPIs, rhythm, decision rules. | ✅ |
| `jobs/*.json` | Per-job inputs. The one place a number is entered. | ✅ |
| `jobs/*-FINDINGS.md` | Bid review for a specific job. | ✅ |
| `briefs/*.md` | **Generated.** Internal per-job numbers — shows margin. | ❌ |
| `agreements/*.md` | **Generated.** What the crew signs. | ❌ |
| `scout/*.payload.json` | **Generated.** For Hermes/Scout ingestion. | ❌ |

**Never hand a `briefs/` file to a crew** — it shows your margin.

## Run it

```bash
J=playbooks/framing/jobs/murdock.json

node playbooks/framing/piece-rate.js    $J          # full model report
node playbooks/framing/make-brief.js    $J          # internal brief
node playbooks/framing/make-agreement.js $J         # crew agreement, EN + ES
node playbooks/framing/piece-rate.js    $J --json   # Scout payload
```

No dependencies. Plain Node.

## New job

1. `cp jobs/murdock.json jobs/<name>.json`
2. Set `contractPrice`, the `areas[]` takeoff, `crew`, and `costs`
3. Run the three generators above
4. Check the **gross SF per man-hour** line against the 8–12 band before committing to a schedule

## Why so much is generated

The crew agreement and the playbook were both hand-maintained at first. Both went
stale within a day of the job changing — while still reading as authoritative, on
documents meant to be signed.

Now there is exactly one place a number is entered (the job file) and everything
else is derived. The generators assert the draw schedule sums to the awarded piece
rate and exit non-zero otherwise, so a document that doesn't tie out cannot be
produced.

## Key model concepts

**Gross vs labor-weighted area.** Gross drives materials and $/sf quoting;
weighted drives schedule and piece rate. A finished basement is real square
footage but only interior partitions on a concrete shell — about a third of
main-floor labor.

**Pinned schedules.** `job.crewDaysTarget` overrides the derived production rate
and back-calculates what the schedule implies, so a judgment call stays visible.

**Awarded piece rate.** `job.awardedPieceRate` takes a negotiated round number
instead of deriving one from margin arithmetic.

**Owned vs rented equipment.** `costs.forkliftMode` — owned bills fuel and
maintenance per crew-day; rented bills by month with a one-month minimum. Worth
~$1,700 on a four-week job.

**Reverse solve.** `solveContractPrice()` and `crewHourlyAtPrice()` check a
builder's number before you sign it. The zero-margin row is the honest test.

## Open

- **No R15 client-proposal generator.** `make-agreement.js` covers the crew document
  only. A bid to a builder must satisfy HC-3 (crane + nails as one line) and HC-6
  (written inclusions/exclusions) — see `PLAYBOOK.md` §10.
- **No close-out actuals capture.** The flywheel in `PLAYBOOK.md` §9 is manual today.
- **`jobs/new-house-42k.json`** is a synthetic worked example, not a live bid.
