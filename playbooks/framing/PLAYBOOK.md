# Green Tech Framing Playbook — Piece Rate, Schedule & Expectations

**Owner:** Kurt · **Version:** 1.0 · **Applies to:** labor-only residential framing, Utah market

This is the operating playbook for awarding framing work to a crew on piece rate,
setting the schedule they commit to, and holding the number all the way to the
frame inspection.

The numbers below are for the **$42,000 house with the new crew**. Every number
regenerates from `piece-rate.js` for any other job.

---

## 0. Two assumptions you need to confirm before you award

The model needed two inputs I don't have from the plan set. They are in
`jobs/new-house-42k.json` — change them and re-run.

| Input | Assumed | Why it matters |
|---|---|---|
| `framedSqft` | **3,800 sf** | Drives everything. See the underbid warning in §2. |
| `crew.size` | **4 framers** | 5 pays the crew *and* you more. See §6. |

Everything else is a Green Tech default you can tune once and reuse.

---

## 1. How this job makes money

Utah residential framing is labor-only. The builder brings lumber. You bring
labor, nails, crane and forklift. So the $42,000 has to cover four things:

```
$42,000 contract
  − $12,676   Green Tech carried costs (crane, forklift, nails, fuel, super, warranty)
  − $20,924   crew piece rate
  = $ 8,400   margin  (20%)
```

**Green Tech carried costs**

| Line | Amount |
|---|---:|
| Crane — 12 hrs @ $275/hr | $3,300 |
| Telehandler — 1.11 mo @ $2,600/mo | $2,886 |
| Nails & hardware — 3,800 sf @ $0.35/sf | $1,330 |
| Consumables — 3,800 sf @ $0.15/sf | $570 |
| Fuel & truck — 24 crew-days @ $45 | $1,080 |
| Supervision — 24 crew-days @ $120 | $2,880 |
| Warranty / callback reserve — 1.5% | $630 |
| **Total** | **$12,676** |

Of that, **$285/day is time-dependent** — forklift, fuel and your supervision
keep burning whether the crew is producing or not. That is your real schedule
exposure, and it's the whole reason the crew day count matters.

---

## 2. The piece rate — red / yellow / green

| Tier | Margin | Your profit | Piece rate | $/sf to crew | Crew's effective $/hr |
|---|---:|---:|---:|---:|---:|
| 🔴 Red | 12% | $5,040 | $24,284 | $6.39 | $28.11 |
| 🟡 **Yellow** | **20%** | **$8,400** | **$20,924** | **$5.51** | **$24.22** |
| 🟢 Green | 30% | $12,600 | $16,724 | $4.40 | $19.36 |

**Award at yellow: $20,924.**

Use the exact number, not a rounded $20,900 — the milestone draws in §7 are
percentages of it and they need to tie out on a document the crew signs.

Green is not awardable on this job. $4.40/sf is below what a competent Utah
framing crew will take, and a crew that signs it either walks mid-job or slows
down and argues every change. Green is a tier you reach by bidding better or
building faster — not by squeezing the piece rate below market.

Red is your floor. If the crew negotiates past $24,284 you are under 12% and
should re-bid or pass.

### ⚠️ The underbid warning

$42,000 only works if the house is around 3,800 sf or under. Here is the same
$42,000 across plan sizes at 20% margin:

| Framed sf | Crew-days (4 crew) | Piece rate @ 20% | $/sf to crew | Crew $/hr | Verdict |
|---:|---:|---:|---:|---:|---|
| 3,000 | 19 | $22,435 | $7.48 | $32.80 | Healthy — 30% is reachable |
| 3,400 | 22 | $21,688 | $6.38 | $27.38 | Healthy |
| **3,800** | **24** | **$20,924** | **$5.51** | **$24.22** | **Workable — award here** |
| 4,200 | 27 | $19,865 | $4.73 | $20.44 | Thin — below market for the crew |
| 4,600 | 29 | $19,101 | $4.15 | $18.30 | Underbid |
| 5,000 | 32 | $18,042 | $3.61 | $15.66 | Underbid — no structure saves this |

**Measure the plan before you award.** If it comes back over ~4,000 sf, the
problem is the $42,000, not the crew, and you need a change order or a
conversation with the builder — not a lower piece rate.

---

## 3. The schedule the crew commits to

Production target: **40 sf per man-day** (custom work). That gives:

- **95 man-days** total
- **24 crew-days** with a 4-man crew ← *this is the number they sign*
- **4.8 calendar weeks** at 5 days/week

| # | Phase | Crew-days | Done by workday |
|---:|---|---:|---:|
| 1 | Layout, mudsill, anchor bolts | 1.2 | 2 |
| 2 | Main floor deck — joists + sheathing | 2.9 | 5 |
| 3 | Main floor walls — build, stand, plumb & line | 4.3 | 9 |
| 4 | Upper floor deck | 1.9 | 11 |
| 5 | Upper floor walls | 3.3 | 14 |
| 6 | Roof — trusses set / stick framing | 3.3 | 17 |
| 7 | Roof sheathing, fascia, overhangs | 2.1 | 19 |
| 8 | Exterior sheathing, shear, hardware | 2.4 | 22 |
| 9 | Backing, blocking, stairs, interior details | 1.7 | 24 |
| 10 | Punch, clean, frame inspection | 0.7 | 24 |

Frame inspection itself may land a day or two past workday 24 depending on the
inspector's calendar. That's not the crew's delay — see §5.

---

## 4. Why the crew should want to go fast

The piece rate is **fixed at $20,924**. It does not change if they take 18 days
or 30. So every day they save is a raise:

| Crew days | vs target | Crew's $/hr | Your margin | Your margin % |
|---:|---:|---:|---:|---:|
| 18 | −6 | **$32.29** | $10,110 | 24.1% |
| 20 | −4 | $29.06 | $9,540 | 22.7% |
| 22 | −2 | $26.42 | $8,970 | 21.4% |
| **24** | **target** | **$24.22** | **$8,400** | **20.0%** |
| 26 | +2 | $22.35 | $7,830 | 18.6% |
| 28 | +4 | $20.76 | $7,260 | 17.3% |
| 30 | +6 | $19.37 | $6,690 | 15.9% |

This is the conversation to have with the lead on day one. Not "you guys are
slow" — *"here is what finishing in 20 days pays you versus 28."* A crew that
sees $29/hr versus $21/hr for the same job will find the six days themselves.

**On your side**, note what the fixed piece rate actually does: it protects your
labor line completely. Your margin only moves by the $285/day burn. The bigger
prize isn't the $1,700 swing on this job — it's that 24-day jobs let you run
more houses a year than 30-day jobs. You told the story yourself: a 10-month job
that takes 12 costs you two months of the next job. Same math, smaller unit.

---

## 5. What makes the expectation reasonable

You said the number has to be reasonable or it doesn't stick. These are the
clauses that make it fair, and they go in the crew agreement:

**Excused days — do not count against the 24.** The clock stops and restarts;
nobody loses money on things they don't control.
- Lumber package late, short, or wrong
- Engineering or plan revision issued mid-phase
- Crane or forklift unavailable on a scheduled set day
- Inspector delay
- Weather: measurable snow/ice on the deck, sustained wind over 25 mph on a
  crane or wall-stand day, or lightning

Excused days get logged the same day by the lead — a text with the date and
reason is enough. Undocumented days are working days.

**Change orders.** Any change to the plan set — added square footage, revised
structure, extra beams, re-framing something already built to the old plan —
gets a written change order with **added crew-days AND added piece rate** before
the work starts. This is non-negotiable in both directions: they don't eat your
plan changes, and you don't eat scope creep.

**Rework.** Work that fails inspection or the milestone walk because the crew
built it wrong is on them, at no added piece rate and no added days. Work that
fails because of a plan error is a change order.

---

## 6. Run a 5-man crew if you can get one

Counter-intuitive but the math is clear. The $285/day time-dependent burn is
spread over calendar days, so a bigger crew compresses it:

| Crew size | Crew-days | Calendar | Piece rate @ 20% | $/sf to crew |
|---:|---:|---:|---:|---:|
| 4 | 24 | 4.8 wk | $20,924 | $5.51 |
| **5** | **19** | **3.8 wk** | **$22,035** | **$5.80** |

Five framers finish a week sooner, get paid **$1,111 more**, and you still hold
20%. It's the rare lever that pays both sides. Same total man-days — you're just
buying back five days of forklift, fuel and your own time.

---

## 7. Payout schedule

Nothing gets paid ahead of completed, walked, and accepted work. 10% holds to
frame inspection.

| Milestone | Due by day | Amount | Cumulative | Gate to release |
|---|---:|---:|---:|---|
| Main floor walls | 9 | $5,231 | $5,231 | Plumb & lined, corners square, shear nailed to schedule |
| Upper floor walls | 14 | $4,185 | $9,416 | Standing, plumb & lined, temp bracing in place |
| Roof sheathing | 19 | $5,231 | $14,647 | Sheathing nailed to schedule, fascia straight, ready for dry-in |
| Backing, blocking, stairs | 24 | $4,185 | $18,832 | All backing per checklist, stairs within code rise/run |
| Punch & inspection | 24 | $2,092 | $20,924 | **Frame inspection passed first try**, site broom-clean |

That last $2,092 is deliberately tied to a **first-try** inspection pass. It is
the cheapest quality insurance you will ever buy.

---

## 8. Quality gates — the milestone walk

Walk these with the lead before you release each draw. This is the pre-flight
checklist. It takes 15 minutes and it's what stops the callback.

**Walls (draws 1 & 2)**
- [ ] Plates snapped to layout; room dimensions spot-checked against plan
- [ ] Studs at spec spacing, crowns consistent
- [ ] Headers per schedule; king/trimmer count per plan
- [ ] Walls plumb within ¼", lined straight
- [ ] Corners square — diagonals measured, not eyeballed
- [ ] Shear panels nailed to the schedule on the plan; **no nails overdriven past 1/16"**
- [ ] Holdowns and anchor bolts installed, nuts torqued
- [ ] Temporary bracing adequate for wind

**Roof (draw 3)**
- [ ] Trusses at spec spacing, fully seated on bearing, no gaps
- [ ] Truss clips / hurricane ties per plan — **every nail hole filled**
- [ ] Permanent bracing per the truss engineering package
- [ ] Sheathing joints staggered, H-clips or blocked edges per plan
- [ ] Fascia straight within ¼" in 10'

**Backing & details (draw 4)**
- [ ] Backing for cabinets, closet rods and shelves, TV mounts, handrails, towel bars, grab bars
- [ ] Blocking per shear plan
- [ ] Stairs: rise and run within code variance, headroom 6'-8" verified
- [ ] Medicine cabinets, niches, and any owner-specific backing from the plan notes

**Punch & inspection (draw 5)**
- [ ] Every hanger fully nailed — all holes
- [ ] No missed holdowns
- [ ] Frame inspection **passed first try**
- [ ] Site broom-clean, cutoffs bundled, scrap in the dumpster

---

## 9. KPIs — the crew scorecard

Reviewed every Friday. Five numbers, not twenty.

| KPI | Target | 🔴 Red | 🟡 Yellow | 🟢 Green |
|---|---|---|---|---|
| Sq ft per man-day | 40 | < 34 | 34–44 | > 44 |
| Cumulative crew-days vs plan | on plan | > +2 | −1 to +2 | < −1 |
| Milestones hit by due day | 100% | missed | on day | early |
| Rework hours | 0 | > 8 | 1–8 | 0 |
| Safety incidents | 0 | any | — | 0 |

**Your job scorecard** (per job, at close-out): margin % actual vs bid ·
crew-days actual vs bid · time-dependent burn actual vs bid · change orders
signed *before* work started.

Yellow on the crew scorecard isn't a punishment — it's the trigger for a
conversation where **the lead tells you** why it's yellow and how it goes green
next week. That's where ownership starts.

---

## 10. Meeting rhythm

| When | Who | Length | Purpose |
|---|---|---|---|
| Daily, first thing | Lead + crew | 10 min | Today's phase target, blockers, material/crane needs |
| Friday | Kurt + lead | 20 min | Scorecard review, next week's milestones, excused-day log |
| At each draw gate | Kurt + lead | 15 min | Walk the §8 checklist, sign, release the draw |
| Job close-out | Kurt + lead | 30 min | Actuals vs plan → **update `sqftPerManDay` for the next bid** |

That last one is the flywheel. Every job you close makes the next bid more
accurate. After three or four jobs you'll know your real production rate instead
of my 40 sf/man-day estimate, and the whole model tightens up.

---

## 11. Day-one conversation with the new crew

Order matters. Run it like this:

1. **Walk the plans together** — before any numbers. You need their read on the
   complexity, and you need to know if they see something you didn't.
2. **Give them the schedule** — 24 crew-days, phase by phase. Ask directly: *is
   this reasonable?* If they push back, listen — either your rate is wrong or
   they've spotted something. Adjust before you award, never after.
3. **Show the incentive table (§4).** Not the margin column — just their $/hr at
   18, 24 and 30 days. Let it land.
4. **Give them the piece rate: $20,924.**
5. **Walk the excused-day and change-order clauses (§5)** so they know the
   schedule is fair and they're protected.
6. **Walk the quality gates (§8)** and be explicit that the last $2,092 rides on
   a first-try inspection pass.
7. **Both sign.** Use `crew-agreement.md` (or `crew-agreement.es.md`).

Give them the one-pager, not this document. This one is yours.
