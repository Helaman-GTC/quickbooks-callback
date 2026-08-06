# Framing Playbook

Piece-rate pricing, schedule and crew expectations for labor-only residential
framing. Built for the $42,000 house with the new crew, but parameterized for
every job after it.

## Files

| File | Who reads it |
|---|---|
| `PLAYBOOK.md` | **Kurt only.** Full economics, margin tiers, KPIs, day-one script. |
| `crew-agreement.md` | The crew. One-pager: price, schedule, gates, standards. |
| `crew-agreement.es.md` | Same, in Spanish. |
| `piece-rate.js` | The model. All numbers in the docs come from here. |
| `jobs/*.json` | Per-job inputs. Copy one to start a new bid. |
| `scout/*.payload.json` | Generated JSON for Hermes / Scout ingestion. |

**Do not hand `PLAYBOOK.md` to the crew** — it shows your margin.

## Run it

```bash
# The $42k job
node playbooks/framing/piece-rate.js playbooks/framing/jobs/new-house-42k.json

# Scout payload
node playbooks/framing/piece-rate.js playbooks/framing/jobs/new-house-42k.json --json \
  > playbooks/framing/scout/new-house-42k.payload.json

# Defaults only, no job file
node playbooks/framing/piece-rate.js
```

No dependencies. Plain Node.

## New job in three steps

1. `cp jobs/new-house-42k.json jobs/<name>.json`
2. Set `contractPrice`, `framedSqft`, `complexity` (`spec` | `custom` | `complex`), `crew.size`
3. Run it. Award at the **yellow** tier unless the sanity check in `PLAYBOOK.md` §2 says otherwise.

## ⚠️ Live job status — Murdock Plan

The real plan set came in. **`jobs/murdock.json` supersedes `jobs/new-house-42k.json`**
for the actual house, and the answer changed completely:

- 7,177 sf gross across two levels, 6-car garage, structural steel, butterfly vaults
- 38 crew-days, not 24
- **$42,000 is short by $22k–37k.** Read `jobs/murdock-FINDINGS.md` before doing anything else.

**`crew-agreement.md` / `.es.md` are stale for this house.** The $20,924 in them
was built for the 3,800 sf assumption. Don't hand them to a crew for Murdock —
re-cut them once the contract price is settled.

`jobs/new-house-42k.json` is kept as the worked example the playbook narrative
references, not as a live bid.

## Takeoffs with mixed areas

A job can supply an `areas` array instead of a flat `framedSqft`:

```json
"areas": [
  { "name": "Main floor living", "sqft": 2883, "weight": 1.00 },
  { "name": "Basement (finished)", "sqft": 2348, "weight": 0.35 },
  { "name": "Garage", "sqft": 1404, "weight": 0.60 }
]
```

This splits two numbers that are not the same thing:

- **Gross sf** — real area. Drives nails and consumables, and is how you quote $/sf.
- **Labor-weighted sf** — effort-equivalent area. Drives the schedule and piece rate.

A finished basement is real square footage but only interior partitions on a
concrete shell — roughly a third of the labor of a main floor. Weighting it at
1.0 overstates the schedule badly; omitting it understates it.

Conventional weights: main floor `1.00`, finished basement `0.35`, garage `0.60`,
covered patio/porch `0.50`. Tune from your own close-out data.

## Solving a bid backwards

When a builder hands you a number, check it before you sign:

```js
import { model, solveContractPrice, crewHourlyAtPrice } from './piece-rate.js';
const m = model(job);
crewHourlyAtPrice(m.cfg, m.schedule, m.costStack);   // what the crew clears now
solveContractPrice(m.cfg, m.schedule, m.costStack);  // what it needs to be worth
```

`crewHourlyAtPrice` includes a zero-margin row — what the crew earns if you take
no profit at all. If that number is below market, the contract is unworkable
regardless of how you split it.

## Tuning the model

Every default lives in `DEFAULTS` at the top of `piece-rate.js` — crane rate,
forklift monthly, fasteners per sf, supervision per day, margin tiers, phase
percentages, draw percentages.

The one worth revisiting after every job is **`sqftPerManDay`**. It's currently
40 for custom work, which is an estimate. Log actual framed sf and actual
crew-days at close-out, and after three or four jobs replace it with your real
number. That single input drives the schedule, the crew-day count, and therefore
the piece rate on every future bid.
