# Hermes / Scout integration

Getting this playbook into Scout. I don't know Scout's internal schema, so this
documents the contract from our side and lists exactly what I'd need from you or
your stepbrother to finish the mapping.

## The payload

`piece-rate.js --json` emits `gtc.framing.piece_rate/v1` — one flat, versioned
object per job. Regenerate any time:

```bash
node playbooks/framing/piece-rate.js playbooks/framing/jobs/<job>.json --json \
  > playbooks/framing/scout/<job>.payload.json
```

Top-level keys:

| Key | What Scout does with it |
|---|---|
| `job` | Job record: contract price, framed sf, complexity, sell rate per sf |
| `crew` | Crew size, hours/day, days/week |
| `schedule` | Man-days, crew-days, calendar weeks, and the 10 phases with `due_by_workday` |
| `costs` | Line-item carried costs, total, and `burn_per_extra_crew_day` |
| `piece_rate` | Awarded rate + all three margin tiers |
| `draws` | Milestone payout schedule with the release gate text |
| `kpis` | Five tracked metrics with target, unit, and direction |

`schema` is versioned on purpose. When the model changes shape, bump to
`/v2` so Scout can keep reading old jobs.

## Suggested flow inside Hermes

```
estimate agent  →  piece-rate.js  →  payload.json  →  Scout
                                                       ├─ job record
                                                       ├─ schedule → phase due dates
                                                       ├─ draws    → AP / payment triggers
                                                       └─ kpis     → weekly scorecard
```

The estimating agent already produces contract price and takeoff square footage.
Those are the only two inputs the model actually needs — everything else is a
Green Tech default. So the natural wiring is: **estimate agent hands off
`contractPrice` + `framedSqft` + `complexity`, the model returns the full
piece-rate/schedule/draw package, Scout stores it.**

## To finish the mapping, I need three things

1. **Scout's job/project schema** — field names and types for a job record, so
   `job.*` and `schedule.*` map cleanly instead of me guessing.
2. **How Scout stores recurring metrics** — whether `kpis` should be one row per
   metric per week, or a nested object on the job.
3. **Whether draws should write to QuickBooks.** This repo already carries the
   QBO OAuth callback. If the draw schedule should create bills or payment
   records on milestone acceptance, that's a real integration worth doing —
   `draws[].amount` and `draws[].gate` are already shaped for it, and each entry
   has a stable `phase_key` to use as an idempotency key so a milestone can't be
   paid twice.

## Feeding actuals back

The model's accuracy depends on one number: `sqftPerManDay`. If Scout captures
actual crew-days at job close-out, computing the real rate is trivial:

```
actual_sqft_per_man_day = framed_sqft / (actual_crew_days × crew_size)
```

Write that back and every future bid gets sharper. That loop — bid, measure,
retune — is the thing that turns this from a spreadsheet into a system.
