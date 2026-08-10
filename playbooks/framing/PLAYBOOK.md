# Green Tech Framing Playbook — method

**Owner:** Kurt · **Applies to:** labor-only residential framing, Utah market
**Governed by:** `GTC-OPERATING-PLAYBOOK.md` v1.0 (2026-08-05) — HC-1 through HC-6

> **This file contains no job numbers, on purpose.**
>
> It used to. The numbers went stale the first time a job changed and stayed
> wrong across three edits, while still reading as authoritative. Every job
> number now lives in a generated artifact:
>
> | Want | Read |
> |---|---|
> | This job's economics, margin, levers | `briefs/<job>.md` — **internal, shows margin** |
> | What the crew signs | `agreements/<job>.en.md` / `.es.md` |
> | Why a bid was accepted or refused | `jobs/<job>-FINDINGS.md` |
>
> Regenerate: `node make-brief.js jobs/<job>.json` and `node make-agreement.js jobs/<job>.json`.

---

## 1. How a framing job makes money

Utah residential framing is labor-only. The builder brings lumber. You bring
labor, nails, crane and forklift (**HC-3**). So the contract has to cover three
things: the crew's piece rate, the equipment and consumables you carry, and margin.

**Margin is margin-on-price** — `price = cost / (1 - margin)`. Tiers per **HC-1**:

| Tier | Margin | Use |
|---|---:|---|
| 🔴 Red | 12% | Floor. Below this, re-bid or pass. |
| 🟡 Yellow | 20% | **Default.** Award here unless there's a reason. |
| 🟢 Green | 30% | Reached by bidding better or building faster — never by pushing the crew below market. |

**HC-2: no GC fees in a framing bid. Ever.** No supervision line, no general
conditions, no overhead percentage. Those belong to the whole-home GC path. This
is why the model books your time to overhead rather than charging it to the job —
it's required, not a preference.

---

## 2. Sizing the work

**Take off by area, weight by effort.** Gross square footage and labor square
footage are not the same number:

- **Gross sf** — real area. Drives nails and consumables, and is how you quote $/sf.
- **Labor-weighted sf** — effort-equivalent. Drives the schedule and the piece rate.

Conventional weights: main floor `1.00` · finished basement `0.35` (interior
partitions only on a concrete shell) · garage `0.60` · covered patio/porch `0.50`.

**Cross-check every schedule against gross SF per man-hour.** Scout's band is
**8–12**. Fewer SF per man-hour means a slower, more forgiving schedule; more
means the schedule may not be real. The model prints this on every run.

> Per **R18.1**, that band is a *borrowed industry norm, not measured GTC data*
> (gap G-04). Use it as a sanity rail. Never cite it as evidence, and never claim
> GTC production data exists until close-out actuals have filled it.

**When a schedule is set by judgment, pin it.** `job.crewDaysTarget` overrides the
derived rate and back-calculates what the schedule implies, so the assumption is
visible and checkable instead of buried.

---

## 3. Checking a price before you take it

When a builder hands you a number, work it backwards before signing:

```js
crewHourlyAtPrice(cfg, schedule, costStack)   // what the crew clears now
solveContractPrice(cfg, schedule, costStack)  // what it needs to be worth
```

`crewHourlyAtPrice` includes a **zero-margin row** — what the crew earns if you
take no profit at all. That row depends on no margin assumption, only the
schedule. **If it's below market, the contract is unworkable no matter how you
split it**, and no piece-rate structure saves it.

Pushing the crew below market to reach a tier is not a win. They walk mid-job or
slow down and argue every change.

---

## 4. Why the crew wants to go fast

The piece rate is fixed at award, so every day saved is their raise. Show the lead
the crew's $/hr across finish times — **the crew column only, never your margin.**

The conversation is not "you guys are slow." It's *here is what finishing four
days early pays you.*

Note what the fixed rate actually does on your side: it protects the labor line
completely. Your margin only moves by the time-dependent burn, which is small when
you own the equipment. **The crew carries nearly all the schedule risk — so a slow
job shows up in their pay long before it shows up in your P&L.** The milestone
walks are your early warning, not the P&L.

---

## 5. What makes the schedule fair

A number the crew doesn't believe doesn't stick. These clauses go in every agreement:

**Excused days** — added to the schedule, not charged against it: lumber late/short/wrong ·
plan or engineering revision mid-phase · crane or forklift unavailable on a scheduled
set day · inspector delay · weather (snow/ice on the deck, sustained wind over 25 mph
on a crane or wall-stand day, lightning). **Logged the same day** by the lead, or it
counts as a working day.

**Change orders** — any plan change gets written approval with **added days AND added
money before work starts.** Non-negotiable both directions: they don't eat your plan
changes, you don't eat scope creep.

**Rework** — built wrong is on them, no added days or money. Failed because of a plan
error is a change order.

**Hardware** — who buys holdowns, straps and hangers is the single most argued-about
line on a framing job. The agreement states it explicitly, derived from
`costs.hardwareSuppliedBy`, so it can't contradict what you priced.

---

## 6. Quality gates — the milestone walk

Walk these with the lead before releasing each draw. Fifteen minutes, and it's what
stops the callback. Nothing here should be a surprise on inspection day.

**Walls**
- [ ] Plates snapped to layout; room dimensions spot-checked against plan
- [ ] Studs at spec spacing, crowns consistent
- [ ] Headers per schedule; king/trimmer count per plan
- [ ] Walls plumb within ¼", lined straight
- [ ] Corners square — diagonals measured, not eyeballed
- [ ] Shear panels nailed to the schedule on the plan; **no nails overdriven past 1/16"**
- [ ] Holdowns and anchor bolts installed, nuts torqued
- [ ] Temporary bracing adequate for wind

**Steel and beams**
- [ ] Beams and columns set per the structural sheets, fully seated and bolted
- [ ] Beam pockets and bearing verified before load is transferred
- [ ] All hangers fully nailed — every hole

**Roof**
- [ ] Trusses at spec spacing, fully seated on bearing, no gaps
- [ ] Truss clips / hurricane ties per plan — **every nail hole filled**
- [ ] Permanent bracing per the truss engineering package
- [ ] Sheathing joints staggered, H-clips or blocked edges per plan
- [ ] Fascia straight within ¼" in 10'

**Backing and details**
- [ ] Backing for cabinets, closet rods and shelves, TV mounts, handrails, towel bars, grab bars
- [ ] Blocking per shear plan
- [ ] Stairs: rise and run within code variance, headroom 6'-8" verified
- [ ] Any owner-specific backing called out in the plan notes

**Punch**
- [ ] No missed holdowns or straps
- [ ] Frame inspection **passed first try**
- [ ] Site broom-clean, cutoffs bundled, scrap in the dumpster

**Tie the final draw to a first-try inspection pass.** It's the cheapest quality
insurance you will ever buy.

---

## 7. Scorecard

Format follows the operating playbook: every KPI names the evidence that proves it.
A KPI without a `Proof` column is an opinion.

**Crew scorecard** — reviewed weekly, five numbers not twenty.

| KPI | Target | Cadence | Proof |
|---|---|---|---|
| Cumulative crew-days vs plan | on plan | Weekly | milestone walk log |
| Milestones hit by due day | 100% | Per milestone | signed draw release |
| Rework hours | 0 | Weekly | lead's daily log |
| Safety incidents | 0 | Continuous | same-day report to Kurt |
| Frame inspection first-time pass | yes | End of job | inspector record |

**Job scorecard** — at close-out.

| KPI | Target | Cadence | Proof |
|---|---|---|---|
| Margin % actual vs bid | ≥ tier awarded | Per job | QBO job cost by class |
| Crew-days actual vs bid | ≤ bid | Per job | milestone walk log |
| **Actual gross SF per man-hour** | record it | Per job | crew-days × crew × hours |
| Change orders signed *before* work started | 100% | Per job | JobTread change orders |

Yellow isn't a punishment — it's the trigger for a conversation where **the lead
tells you** why and how it goes green. That's where ownership starts.

---

## 8. Meeting rhythm

| When | Who | Length | Purpose |
|---|---|---|---|
| Daily, first thing | Lead + crew | 10 min | Today's phase target, blockers, material/crane needs |
| Friday | Kurt + lead | 20 min | Scorecard, next week's milestones, excused-day log |
| At each draw gate | Kurt + lead | 15 min | Walk §6, sign, release the draw |
| Job close-out | Kurt + lead | 30 min | Actuals vs plan → **record actual SF per man-hour** |

---

## 9. The flywheel — and the gap it closes

That last meeting is the whole point.

Your operating playbook names this as the largest gap in the company, from two ends:

- **G-04** — no GTC job has a measured SF-per-man-hour. Every feasibility verdict
  rests on a borrowed band.
- **G-20** — no estimate-to-actual variance has *ever* reached Scout's rate card.

They're the same gap. **Logging actual crew-days at close-out is the first entry
against both.** Three or four jobs and you stop bidding against an industry norm
and start bidting against your own measured production — which changes every bid
after it.

That is worth more than any single job's margin.

---

## 10. Before it goes to a client

A crew agreement is not a client proposal. Before a number goes to a builder:

- **HC-3** — nails, crane, forklift and transport appear as **ONE "Crane and Nails"
  line** (R6/R13). The itemized cost stack in the brief is **internal only** and must
  never appear in a bid.
- **HC-6** — never send a number without written inclusions and exclusions. The R15
  format is mandatory: plan basis · supported price detail · scope notes · unresolved
  work excluded with component and reason · reverse-bid status · validation statement.
- **HC-4** — every priced line cites its source (R16.3). A line with no citable source
  isn't priced; it goes to unresolved and is excluded from the supported total.

> **`NOT YET BUILT`:** there is no generator for the R15 client proposal format.
> `make-agreement.js` produces the crew document only. Until that exists, a bid
> assembled from the internal brief risks violating HC-3 and HC-6.
