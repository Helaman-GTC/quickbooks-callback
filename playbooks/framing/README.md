# Framing Playbook

Piece-rate pricing, schedule and crew expectations for labor-only residential
framing. Governed by `GTC-OPERATING-PLAYBOOK.md` v1.0 (HC-1 … HC-6).

## Layout

| Path | What it is | Hand-edited? |
|---|---|---|
| `piece-rate.js` | The model. No dependencies. | ✅ |
| `make-brief.js` | Generates the internal job brief. | ✅ |
| `make-agreement.js` | Generates the crew agreement (EN + ES). | ✅ |
| `crew-log.js` | Daily log → lead's phone view (EN + ES) **and** v2.9's crew-day-log export. | ✅ |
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

## Running a live job

One entry at the end of each day. Thirty seconds, from the lead's phone.

```bash
J=playbooks/framing/jobs/murdock.json

# a normal day
node playbooks/framing/crew-log.js add $J --date 2026-08-10 \
     --phase main_deck --men 5 --hours 9 --sqft 520

# a day that wasn't the crew's fault — does NOT consume a scheduled crew-day
node playbooks/framing/crew-log.js add $J --date 2026-08-11 \
     --excused "lumber short, 14 TJI missing"

node playbooks/framing/crew-log.js status $J        # phone view, English
node playbooks/framing/crew-log.js status $J --es   # Spanish
node playbooks/framing/crew-log.js export $J        # v2.9 crew-day-log CSV
```

The log lives at `jobs/<job>-log.json`. The excused-day clause in the agreement
is enforced here — an excused entry advances the calendar but never burns a
scheduled crew-day. Without that, the clause is just words on a signed document.

### Why this file earns its place

Scout v2.9 owns estimating: the R13 rate card, R14 production scenarios, R17
crew-days. **This does not re-implement any of it.** v2.9 has zero coverage of
piece rate, crew pay, draw schedules or crew agreements — that's the gap here.

The daily entry also produces the one number v2.9 says it is missing. From its
own `capture/GTC_Crew_Day_Log.xlsx`:

> *"This is the missing number... Every rate on the card is currently a price GTC
> ASKED FOR. None carries a measured cost. One job logged start to finish changes
> that permanently."*

`export` emits rows in that sheet's shape, phase-level, which is what actually
fixes the rate card — decking, walls and roof produce at very different rates.
Closes R18 / gap G-04 and feeds G-20.

## Open

- **No R15 client-proposal generator.** `make-agreement.js` covers the crew document
  only. A bid to a builder must satisfy HC-3 (crane + nails as one line) and HC-6
  (written inclusions/exclusions) — see `PLAYBOOK.md` §10.
- **Status view is pull, not push.** The lead has to be handed it. A Discord or
  SMS delivery path would close that.
- **R19.2 gap is now fillable.** v2.9 states GTC holds no cost figures for crane,
  nails or mobilization. This model carries Kurt-confirmed figures for all three
  (`jobs/murdock.json → costs`). They should go back into v2.9.
- **`jobs/new-house-42k.json`** is a synthetic worked example, not a live bid.
