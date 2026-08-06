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

## Confirm before you award this one

Two inputs were assumed from the call, not measured from a plan set:

- **`framedSqft: 3800`** — drives everything. Over ~4,000 sf and $42,000 is underbid at 20%.
- **`crew.size: 4`** — a 5-man crew pays the crew $1,111 more *and* holds your 20%.

## Tuning the model

Every default lives in `DEFAULTS` at the top of `piece-rate.js` — crane rate,
forklift monthly, fasteners per sf, supervision per day, margin tiers, phase
percentages, draw percentages.

The one worth revisiting after every job is **`sqftPerManDay`**. It's currently
40 for custom work, which is an estimate. Log actual framed sf and actual
crew-days at close-out, and after three or four jobs replace it with your real
number. That single input drives the schedule, the crew-day count, and therefore
the piece rate on every future bid.
