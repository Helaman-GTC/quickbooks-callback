# Murdock Plan — bid review

**4174 S Cumorah Dr, Salt Lake City** · City Point Homes · plans dated 3/3/2026
**Contract offered: $42,000 labor-only** · Reviewed against the full plan set

> **Recommendation: do not award this at $42,000.** The number is short by
> roughly $22,000–37,000. Details and the arithmetic below.

---

## 1. What the plans actually show

This is not the house the original $42,000 estimate was sized against.

| | Assumed earlier | Actual, from plans |
|---|---|---|
| Layout | 2-story, 3,800 sf | **Rambler on a finished basement** — no upper floor |
| Gross framed area | 3,800 sf | **7,177 sf** across both levels |
| Garage | none counted | **6-car, split across two levels** (~1,404 sf) |
| Roof | conventional trusses | Trusses + **vaulted trusses** + TJI, **21 beam types** |
| Steel | none | **W14x132**, W12x87, W10x60, HSS4×4 columns both levels |
| Ceilings | 8–9' | **10' main floor**, butterfly vaults, vaulted office |
| Shear walls | not counted | **74 segments** (36 SW-1, 28 SW-3, 10 SW-2) + holdowns, HST25 straps |
| Other | — | Elevator shaft, steel screen wall, 36'×12' covered patio |

Area breakdown (cover sheet + A-1/A-2, garage scaled):

| Area | Gross sf | Labor weight | Labor-equivalent sf |
|---|---:|---:|---:|
| Main floor living | 2,883 | 1.00 | 2,883 |
| Basement living (finished) | 2,348 | 0.35 | 822 |
| Garage — main level | 855 | 0.60 | 513 |
| Garage — basement level | 549 | 0.60 | 329 |
| Covered patio (36'×12') | 432 | 0.50 | 216 |
| Covered porch | 110 | 0.50 | 55 |
| **Total** | **7,177** | | **4,818** |

The basement is weighted at 0.35 because the shell is concrete foundation wall —
the framer builds interior partitions only. Counting it at full weight would
overstate the job; leaving it out entirely would understate it.

---

## 2. The problem, in one number

At $42,000, after the costs you're carrying (crane, forklift, nails, fuel,
supervision), here is what's left for the crew:

| Your margin | What the crew clears |
|---|---:|
| 30% | $5.73/hr |
| 20% | $8.80/hr |
| 12% | $11.25/hr |
| **0% — you take nothing at all** | **$14.94/hr** |

**Even if you work this job for free, the crew makes $14.94/hr.** That last row
is the robust one — it doesn't depend on any margin assumption, only on the
schedule. No framing crew in Utah sets W14x132 steel and butterfly vaults for
fifteen dollars an hour.

Schedule at 4 framers: **38 crew-days, 7.6 calendar weeks.** Your carried costs
alone are **$21,565** — over half the contract before anyone picks up a nail gun.

---

## 3. What it should bid

Solving backwards from a fair crew rate:

| Crew rate | Your margin | Required contract | $/sf gross |
|---:|---:|---:|---:|
| $28/hr | 12% (floor) | $68,484 | $9.54 |
| $28/hr | 20% | $75,464 | $10.51 |
| **$30/hr** | **20% (target)** | **$78,949** | **$11.00** |
| $32/hr | 20% | $82,434 | $11.49 |

**$77,000–79,000 is the number.** At $11.00/sf gross that lands squarely in the
Utah range for complex custom labor-only ($9–14/sf), which is the independent
check that the model isn't drifting.

---

## 4. I tried to argue myself out of this

Every assumption pushed in the direction most favorable to $42,000:

| Scenario | Crew-days | Crew $/hr at $42k (20%) | Needed at $28/hr |
|---|---:|---:|---:|
| As modeled | 38 | $8.80 | $75,464 |
| Basement partitions out of scope | 32 | $12.96 | $64,074 |
| Rated "custom" not "complex" | 31 | $12.59 | $63,911 |
| Custom **and** no basement | 25 | $18.82 | $52,521 |
| All of the above + 5 crew + light crane | 20 | $23.12 | $47,597 |

The bottom row strips out the steel crane premium and the entire basement — both
of which are unambiguously in these plans. Even so it needs **$47,597**.

There is no reading of this plan set where $42,000 works.

---

## 5. What to do

1. **Don't send the crew agreement.** The $20,924 piece rate in it was built for
   the 3,800 sf assumption and is meaningless here. Holding it back also keeps
   you from having to walk a number back with a crew you haven't hired yet.
2. **Go back to the builder with the takeoff in §1.** You're not asking for a
   favor — you're showing that the scope priced and the scope drawn are different
   buildings. The 6-car garage, finished basement, and structural steel are the
   specific line items to name.
3. **If the builder won't move**, this is a pass. At $42,000 you'd be paying to
   work, and you'd burn a new crew relationship on the first job.
4. **If they do move**, re-run with the new price and re-cut the agreement:
   ```bash
   node playbooks/framing/piece-rate.js playbooks/framing/jobs/murdock.json
   ```

---

## 6. Where I could be wrong

Stated plainly so you can check the parts that matter:

- **Production rate is my estimate, not your data.** 32 sf/man-day for complex
  work drives the 38-day schedule. If your crews genuinely run faster on
  ramblers, the number moves — but §4 shows even a 40 sf/man-day rate doesn't
  close the gap.
- **The main-floor garage (855 sf) is scaled off A-2, not read from a schedule.**
  The cover sheet says only "6-Car Garage." The basement garage is dimensioned
  (20'-10"×26'-4"); the main one isn't. Worth confirming, though at 0.60 weight
  it moves the total by only a few hundred labor-sf.
- **Crane at 20 hrs @ $325 is a judgment call** based on the steel schedule.
  Get a real quote from your crane outfit for the W14x132 pick — it could be
  higher.
- **Weights (0.35 basement, 0.60 garage, 0.50 covered) are conventional, not
  measured.** Tune them from your own close-out data over the next few jobs.

None of these move the conclusion. The gap is too wide.
