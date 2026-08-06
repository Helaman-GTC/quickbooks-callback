/**
 * Green Tech Construction — framing piece-rate + schedule model.
 *
 * Utah residential framing is LABOR-ONLY. We supply labor, nails, crane and
 * forklift. The builder supplies lumber. So the contract price has to cover
 * four things: the crew's piece rate, our fixed equipment/consumables, our
 * time-dependent burn, and margin.
 *
 * The model works backwards from a target margin:
 *
 *   piece rate = contract price - contractor-carried costs - target margin
 *
 * Run:
 *   node playbooks/framing/piece-rate.js
 *   node playbooks/framing/piece-rate.js playbooks/framing/jobs/<job>.json
 *   node playbooks/framing/piece-rate.js <job.json> --json    # Scout payload
 */

import { readFileSync } from 'node:fs';

// ---------------------------------------------------------------------------
// Defaults. Every one of these is overridable per job in the job JSON.
// ---------------------------------------------------------------------------

export const DEFAULTS = {
  job: {
    name: 'Unnamed job',
    contractPrice: 42000,
    framedSqft: 3800,          // used only when `areas` is not supplied
    complexity: 'custom',      // 'spec' | 'custom' | 'complex'
    startDate: null,           // 'YYYY-MM-DD'
    // Optional takeoff. When present it replaces framedSqft and splits two
    // numbers that are NOT the same thing:
    //   gross  = actual area, drives nails/consumables (material scales with area)
    //   weighted = labor-equivalent area, drives schedule and piece rate
    // A finished basement is real square footage but only interior partitions —
    // roughly a third of the labor of a main floor. Weighting it at 1.0 would
    // badly overstate the schedule; leaving it out entirely understates it.
    areas: null,               // [{ name, sqft, weight, note }]
  },

  crew: {
    size: 4,
    hoursPerDay: 9,
    daysPerWeek: 5,
    // Production rate. This is THE number that drives the whole schedule.
    // Track actuals against it and tune it after every job.
    sqftPerManDay: { spec: 60, custom: 40, complex: 32 },
  },

  // Costs Green Tech carries, on top of whatever we pay the crew.
  costs: {
    craneHours: 12,            // truss set + beam set, incl. travel/minimums
    craneRate: 275,            // $/hr
    // Owned equipment is not free, but it is not rental either. 'owned' bills
    // fuel + maintenance + wear per crew-day; 'rented' bills by the month with
    // a one-month minimum. Getting this wrong on a 4-week job is ~$1,700.
    forkliftMode: 'rented',    // 'rented' | 'owned'
    forkliftMonthly: 2600,     // telehandler rental, min 1 month
    forkliftOwnedPerDay: 45,   // fuel, maintenance and wear when you own it
    fastenersPerSqft: 0.35,    // nails, screws, hangers, straps
    consumablesPerSqft: 0.15,  // blades, glue, chalk, fall protection, layout
    fuelPerCrewDay: 45,
    supervisionPerCrewDay: 120, // Kurt / lead super time on the job
    warrantyReservePct: 0.015,  // callback + punch reserve
  },

  // Red / yellow / green margin bands from the call.
  marginTiers: { red: 0.12, yellow: 0.20, green: 0.30 },

  // Percent of total man-days per phase. Must sum to 1.
  phases: [
    { key: 'layout_sill',    name: 'Layout, mudsill, anchor bolts',        share: 0.05 },
    { key: 'main_deck',      name: 'Main floor deck — joists + sheathing',  share: 0.12 },
    { key: 'main_walls',     name: 'Main floor walls — build, stand, plumb & line', share: 0.18 },
    { key: 'upper_deck',     name: 'Upper floor deck',                      share: 0.08 },
    { key: 'upper_walls',    name: 'Upper floor walls',                     share: 0.14 },
    { key: 'roof_structure', name: 'Roof — trusses set / stick framing',    share: 0.14 },
    { key: 'roof_sheathing', name: 'Roof sheathing, fascia, overhangs',     share: 0.09 },
    { key: 'ext_sheathing',  name: 'Exterior sheathing, shear, hardware',   share: 0.10 },
    { key: 'backing_stairs', name: 'Backing, blocking, stairs, interior details', share: 0.07 },
    { key: 'punch',          name: 'Punch, clean, frame inspection',        share: 0.03 },
  ],

  // Piece rate is released against these milestones. Nothing is paid ahead of
  // completed, inspected work. Retainage is released at frame inspection pass.
  draws: [
    { after: 'main_walls',     pct: 0.25, gate: 'Walls plumb & lined, corners square, shear nailed to schedule' },
    { after: 'upper_walls',    pct: 0.20, gate: 'Upper walls standing, plumb & lined, temp bracing in place' },
    { after: 'roof_sheathing', pct: 0.25, gate: 'Roof dried-in ready, sheathing nailed to schedule, fascia straight' },
    { after: 'backing_stairs', pct: 0.20, gate: 'All backing/blocking per checklist, stairs cut to code rise/run' },
    { after: 'punch',          pct: 0.10, gate: 'Frame inspection PASSED first try, site broom-clean' },
  ],
};

// ---------------------------------------------------------------------------

const round = (n, p = 0) => Number(n.toFixed(p));
const money = (n) => `$${Math.round(n).toLocaleString('en-US')}`;

function deepMerge(base, override) {
  if (!override) return base;
  const out = Array.isArray(base) ? [...base] : { ...base };
  for (const [k, v] of Object.entries(override)) {
    out[k] = v && typeof v === 'object' && !Array.isArray(v) && typeof base?.[k] === 'object'
      ? deepMerge(base[k], v)
      : v;
  }
  return out;
}

/** Resolve the takeoff into gross (material) and weighted (labor) square feet. */
export function resolveAreas(job) {
  if (!job.areas || !job.areas.length) {
    return { gross: job.framedSqft, weighted: job.framedSqft, areas: null };
  }
  const areas = job.areas.map((a) => ({
    ...a,
    weight: a.weight ?? 1,
    weightedSqft: round(a.sqft * (a.weight ?? 1)),
  }));
  return {
    areas,
    gross: round(areas.reduce((s, a) => s + a.sqft, 0)),
    weighted: round(areas.reduce((s, a) => s + a.weightedSqft, 0)),
  };
}

/** Build the schedule: man-days -> crew-days -> calendar weeks. */
export function buildSchedule(cfg) {
  const { job, crew } = cfg;
  const rate = crew.sqftPerManDay[job.complexity];
  if (!rate) throw new Error(`Unknown complexity "${job.complexity}"`);

  const takeoff = resolveAreas(job);

  // A schedule set by judgment beats a schedule derived from a guessed
  // production rate. When crewDaysTarget is pinned, use it and back out the
  // rate it implies — that implied rate is the calibration point to check
  // against actuals at close-out.
  const pinned = job.crewDaysTarget ?? null;
  const crewDays = pinned ?? Math.ceil((takeoff.weighted / rate) / crew.size);
  const manDays = pinned ? pinned * crew.size : takeoff.weighted / rate;
  const impliedSqftPerManDay = round(takeoff.weighted / manDays, 1);
  const calendarWeeks = crewDays / crew.daysPerWeek;

  let cumulative = 0;
  const phases = cfg.phases.map((p) => {
    const phaseCrewDays = round((manDays * p.share) / crew.size, 1);
    cumulative += phaseCrewDays;
    return {
      ...p,
      manDays: round(manDays * p.share, 1),
      crewDays: phaseCrewDays,
      cumulativeCrewDays: round(cumulative, 1),
      // round(...,4) first: floating-point drift makes a clean 20.0 land on
      // 20.000000000000004, which ceils to 21 and puts the last milestone a
      // day past the schedule the crew signed.
      dueByWorkday: Math.min(crewDays, Math.ceil(round(cumulative, 4))),
    };
  });

  // Cross-check against Scout's productivity band. GTC-OPERATING-PLAYBOOK HC-4 /
  // R18.1: the 8–12 gross SF per MAN-HOUR band is a borrowed industry norm, NOT
  // measured GTC data (gap G-04 — no GTC job has a measured rate yet). Treat it
  // as a sanity rail on the schedule, never as evidence.
  const manHours = crewDays * crew.size * crew.hoursPerDay;
  const grossSqftPerManHour = round(takeoff.gross / manHours, 2);
  const band = cfg.productivityBand ?? { low: 8, high: 12 };
  const bandCheck = {
    grossSqftPerManHour,
    weightedSqftPerManHour: round(takeoff.weighted / manHours, 2),
    band,
    // Fewer SF per man-hour = slower = more forgiving schedule.
    verdict:
      grossSqftPerManHour < band.low ? 'conservative — below the band floor, schedule has slack'
      : grossSqftPerManHour > band.high ? 'AGGRESSIVE — above the band ceiling, schedule may not be real'
      : 'within the band',
    crewDaysAtBandLow: Math.ceil(takeoff.gross / band.low / (crew.size * crew.hoursPerDay)),
    crewDaysAtBandHigh: Math.ceil(takeoff.gross / band.high / (crew.size * crew.hoursPerDay)),
  };

  return {
    sqftPerManDay: pinned ? impliedSqftPerManDay : rate,
    scheduleSource: pinned ? 'pinned' : 'derived',
    impliedSqftPerManDay,
    defaultSqftPerManDay: rate,
    bandCheck,
    takeoff,
    grossSqft: takeoff.gross,
    weightedSqft: takeoff.weighted,
    manDays: round(manDays, 1),
    crewDays,
    manHours: round(manDays * crew.hoursPerDay, 0),
    calendarWeeks: round(calendarWeeks, 1),
    forkliftMonths: Math.max(1, round(calendarWeeks / 4.33, 2)),
    phases,
  };
}

/** Costs Green Tech carries regardless of what the crew is paid. */
export function buildCostStack(cfg, schedule) {
  const { costs, job } = cfg;
  // Materials track GROSS area — a basement partition still eats nails per
  // square foot of building. Labor tracks weighted area, handled in the schedule.
  const gross = schedule.grossSqft;
  const lines = [
    { key: 'crane',       name: `Crane — ${costs.craneHours} hrs @ ${money(costs.craneRate)}/hr`, amount: costs.craneHours * costs.craneRate },
    costs.forkliftMode === 'owned'
      ? { key: 'forklift', name: `Telehandler (owned) — ${schedule.crewDays} crew-days @ ${money(costs.forkliftOwnedPerDay)}/day fuel & maint`, amount: schedule.crewDays * costs.forkliftOwnedPerDay }
      : { key: 'forklift', name: `Telehandler (rented) — ${schedule.forkliftMonths} mo @ ${money(costs.forkliftMonthly)}/mo`, amount: schedule.forkliftMonths * costs.forkliftMonthly },
    { key: 'fasteners',   name: `Nails & hardware — ${gross.toLocaleString()} sf gross @ $${costs.fastenersPerSqft}/sf`, amount: gross * costs.fastenersPerSqft },
    { key: 'consumables', name: `Consumables — ${gross.toLocaleString()} sf gross @ $${costs.consumablesPerSqft}/sf`, amount: gross * costs.consumablesPerSqft },
    { key: 'fuel',        name: `Fuel & truck — ${schedule.crewDays} crew-days @ ${money(costs.fuelPerCrewDay)}`, amount: schedule.crewDays * costs.fuelPerCrewDay },
    { key: 'supervision', name: `Supervision — ${schedule.crewDays} crew-days @ ${money(costs.supervisionPerCrewDay)}`, amount: schedule.crewDays * costs.supervisionPerCrewDay },
    { key: 'warranty',    name: `Warranty / callback reserve — ${(costs.warrantyReservePct * 100).toFixed(1)}%`, amount: job.contractPrice * costs.warrantyReservePct },
  ].map((l) => ({ ...l, amount: round(l.amount) }))
   // A zeroed line means the cost isn't carried by the job at all (owned kit,
   // builder-supplied hardware, supervision booked to overhead). Drop it rather
   // than printing $0 rows that read like an oversight.
   .filter((l) => l.amount > 0);

  const total = lines.reduce((s, l) => s + l.amount, 0);

  // Costs that grow if the job runs long. This is the real schedule exposure.
  const timeDependent = lines
    .filter((l) => ['forklift', 'fuel', 'supervision'].includes(l.key))
    .reduce((s, l) => s + l.amount, 0);

  return { lines, total, timeDependent, perCrewDayBurn: round(timeDependent / schedule.crewDays) };
}

/** Piece rate at each margin tier, plus what the crew actually earns per hour. */
export function buildTiers(cfg, schedule, costStack) {
  const { contractPrice } = cfg.job;
  const grossSqft = schedule.grossSqft;
  // Base the crew's effective rate on the SCHEDULED crew-days they commit to,
  // not raw man-days. crewDays is rounded up to a whole day, so this is what
  // they will actually work — and it keeps this table consistent with the
  // incentive curve, which is anchored on the same crew-day count.
  const scheduledManDays = schedule.crewDays * cfg.crew.size;
  const scheduledManHours = scheduledManDays * cfg.crew.hoursPerDay;

  return Object.entries(cfg.marginTiers).map(([tier, pct]) => {
    const margin = contractPrice * pct;
    const pieceRate = contractPrice - costStack.total - margin;
    return {
      tier,
      marginPct: pct,
      marginDollars: round(margin),
      pieceRate: round(pieceRate),
      // Quoted against GROSS sf — that's how framers talk price, and how a
      // crew will sanity-check whether the number is worth taking.
      pieceRatePerSqft: round(pieceRate / grossSqft, 2),
      crewPerManDay: round(pieceRate / scheduledManDays),
      crewPerManHour: round(pieceRate / scheduledManHours, 2),
    };
  });
}

/**
 * The incentive math. Piece rate is FIXED at award, so the crew's effective
 * hourly rate is entirely a function of how fast they finish. Our margin moves
 * too — not on the labor line, but on the time-dependent burn.
 */
export function buildIncentiveCurve(cfg, schedule, costStack, pieceRate) {
  const { crew, job } = cfg;
  const baseline = schedule.crewDays;
  const offsets = [-6, -4, -2, 0, 2, 4, 6];

  return offsets
    .map((d) => baseline + d)
    .filter((days) => days > 0)
    .map((days) => {
      const manHours = days * crew.size * crew.hoursPerDay;
      const burnDelta = (days - baseline) * costStack.perCrewDayBurn;
      const margin = job.contractPrice - costStack.total - burnDelta - pieceRate;
      return {
        crewDays: days,
        vsTarget: days - baseline,
        crewHourly: round(pieceRate / manHours, 2),
        gtMargin: round(margin),
        gtMarginPct: round((margin / job.contractPrice) * 100, 1),
        onTarget: days === baseline,
      };
    });
}

export function buildDraws(cfg, schedule, pieceRate) {
  const byKey = Object.fromEntries(schedule.phases.map((p) => [p.key, p]));
  let cumulative = 0;
  const last = cfg.draws.length - 1;
  return cfg.draws.map((d, i) => {
    // The final draw absorbs the rounding remainder so the schedule sums to
    // the awarded piece rate exactly. A signed agreement has to tie out.
    const amount = i === last ? round(pieceRate) - cumulative : round(pieceRate * d.pct);
    cumulative += amount;
    const phase = byKey[d.after];
    return {
      milestone: phase?.name ?? d.after,
      phaseKey: d.after,
      dueByWorkday: phase?.dueByWorkday ?? null,
      pct: d.pct,
      amount,
      cumulative: round(cumulative),
      gate: d.gate,
    };
  });
}

/**
 * Solve the bid backwards: given what the crew must be paid per hour to take
 * the job, what does the contract have to be worth?
 *
 *   contract = (crew cost + carried costs) / (1 - margin)
 *
 * Carried costs are computed off the schedule, which doesn't depend on price,
 * so this is a direct solve rather than an iteration. Use it to sanity-check a
 * number a builder hands you BEFORE you sign it.
 */
export function solveContractPrice(cfg, schedule, costStack, crewHourlyTargets = [28, 30, 32]) {
  const scheduledManHours = schedule.crewDays * cfg.crew.size * cfg.crew.hoursPerDay;
  const out = [];
  for (const hourly of crewHourlyTargets) {
    const crewCost = hourly * scheduledManHours;
    for (const [tier, pct] of Object.entries(cfg.marginTiers)) {
      // Warranty reserve is a % of contract, so strip it out of the fixed
      // block and fold its rate into the divisor — otherwise the solved price
      // under-reserves.
      const fixed = costStack.total - cfg.job.contractPrice * cfg.costs.warrantyReservePct;
      const required = (crewCost + fixed) / (1 - pct - cfg.costs.warrantyReservePct);
      out.push({
        crewHourly: hourly,
        tier,
        marginPct: pct,
        requiredContract: round(required),
        perSqftGross: round(required / schedule.grossSqft, 2),
        crewPieceRate: round(crewCost),
      });
    }
  }
  return out;
}

/** What the crew actually clears at the current contract price, by margin. */
export function crewHourlyAtPrice(cfg, schedule, costStack) {
  const scheduledManHours = schedule.crewDays * cfg.crew.size * cfg.crew.hoursPerDay;
  const rows = Object.entries(cfg.marginTiers).map(([tier, pct]) => ({
    tier,
    marginPct: pct,
    crewHourly: round((cfg.job.contractPrice - costStack.total - cfg.job.contractPrice * pct) / scheduledManHours, 2),
  }));
  // The floor case: Green Tech takes nothing at all.
  rows.push({
    tier: 'zero margin',
    marginPct: 0,
    crewHourly: round((cfg.job.contractPrice - costStack.total) / scheduledManHours, 2),
  });
  return rows;
}

export function model(overrides = {}) {
  const cfg = deepMerge(DEFAULTS, overrides);
  const schedule = buildSchedule(cfg);
  const costStack = buildCostStack(cfg, schedule);
  const tiers = buildTiers(cfg, schedule, costStack);

  // Award an explicit number when you've negotiated one; otherwise fall back
  // to the yellow tier. Real awards are round numbers, not margin arithmetic.
  let target;
  if (cfg.job.awardedPieceRate != null) {
    const pr = cfg.job.awardedPieceRate;
    const scheduledManHours = schedule.crewDays * cfg.crew.size * cfg.crew.hoursPerDay;
    const margin = cfg.job.contractPrice - costStack.total - pr;
    target = {
      tier: 'awarded',
      marginPct: round(margin / cfg.job.contractPrice, 4),
      marginDollars: round(margin),
      pieceRate: round(pr),
      pieceRatePerSqft: round(pr / schedule.grossSqft, 2),
      crewPerManDay: round(pr / (schedule.crewDays * cfg.crew.size)),
      crewPerManHour: round(pr / scheduledManHours, 2),
    };
  } else {
    target = tiers.find((t) => t.tier === 'yellow') ?? tiers[0];
  }
  const incentive = buildIncentiveCurve(cfg, schedule, costStack, target.pieceRate);
  const draws = buildDraws(cfg, schedule, target.pieceRate);

  return { cfg, schedule, costStack, tiers, target, incentive, draws };
}

// ---------------------------------------------------------------------------
// Reporting
// ---------------------------------------------------------------------------

function report(m) {
  const { cfg, schedule, costStack, tiers, target, incentive, draws } = m;
  const { job, crew } = cfg;
  const L = [];
  const rule = (c = '─') => L.push(c.repeat(78));

  L.push('');
  L.push(`FRAMING PIECE RATE & SCHEDULE — ${job.name}`);
  rule('═');
  L.push(`Contract (labor-only)   ${money(job.contractPrice).padStart(12)}`);
  L.push(`Gross framed area       ${schedule.grossSqft.toLocaleString().padStart(12)} sf   (${job.complexity})`);
  L.push(`Labor-weighted area     ${schedule.weightedSqft.toLocaleString().padStart(12)} sf   <-- drives the schedule`);
  L.push(`Sell rate               ${('$' + (job.contractPrice / schedule.grossSqft).toFixed(2)).padStart(12)} /sf gross`);
  L.push(`Crew                    ${String(crew.size).padStart(12)} framers @ ${crew.hoursPerDay} hrs, ${crew.daysPerWeek} days/wk`);
  L.push('');

  if (schedule.takeoff.areas) {
    L.push('TAKEOFF');
    rule();
    L.push('  Area                                       Gross sf   Weight   Labor sf');
    for (const a of schedule.takeoff.areas) {
      L.push(`  ${a.name.padEnd(40)}${a.sqft.toLocaleString().padStart(10)}` +
             `${a.weight.toFixed(2).padStart(9)}${a.weightedSqft.toLocaleString().padStart(11)}`);
    }
    L.push(`  ${'TOTAL'.padEnd(40)}${schedule.grossSqft.toLocaleString().padStart(10)}` +
           `${''.padStart(9)}${schedule.weightedSqft.toLocaleString().padStart(11)}`);
    L.push('');
  }

  L.push('SCHEDULE');
  rule();
  if (schedule.scheduleSource === 'pinned') {
    L.push(`Schedule                       PINNED by hand (${schedule.crewDays} crew-days)`);
    L.push(`Implied production      ${String(schedule.impliedSqftPerManDay).padStart(12)} weighted sf per man-day`);
    L.push(`  (model default for '${cfg.job.complexity}' would be ${schedule.defaultSqftPerManDay} — track actuals to see who's right)`);
  } else {
    L.push(`Production target       ${String(schedule.sqftPerManDay).padStart(12)} sf per man-day`);
  }
  const bc = schedule.bandCheck;
  L.push(`Gross SF per man-hour   ${String(bc.grossSqftPerManHour).padStart(12)}   vs Scout band ${bc.band.low}-${bc.band.high}`);
  L.push(`  ${bc.verdict}`);
  L.push(`  band implies ${bc.crewDaysAtBandHigh}-${bc.crewDaysAtBandLow} crew-days; this schedule is ${schedule.crewDays}`);
  L.push('  (band is a borrowed industry norm per R18.1, not measured GTC data — gap G-04)');
  L.push(`Total man-days          ${String(schedule.manDays).padStart(12)}`);
  L.push(`CREW DAYS TO COMPLETE   ${String(schedule.crewDays).padStart(12)}  <-- the number the crew commits to`);
  L.push(`Calendar                ${String(schedule.calendarWeeks).padStart(12)} weeks`);
  L.push('');
  L.push('  Phase                                        Crew-days   Done by day');
  for (const p of schedule.phases) {
    L.push(`  ${p.name.padEnd(44)}${String(p.crewDays).padStart(9)}${String(p.dueByWorkday).padStart(14)}`);
  }
  L.push('');

  L.push('GREEN TECH CARRIED COSTS');
  rule();
  for (const l of costStack.lines) L.push(`  ${l.name.padEnd(58)}${money(l.amount).padStart(12)}`);
  L.push(`  ${'TOTAL'.padEnd(58)}${money(costStack.total).padStart(12)}`);
  L.push(`  ${'of which time-dependent (burn per extra crew-day)'.padEnd(58)}${(money(costStack.perCrewDayBurn) + '/day').padStart(12)}`);
  L.push('');

  L.push('PIECE RATE BY MARGIN TIER');
  rule();
  L.push('  Tier      Margin        GT profit    Piece rate      $/sf    Crew $/hr');
  for (const t of tiers) {
    L.push(
      `  ${t.tier.toUpperCase().padEnd(9)}${(t.marginPct * 100).toFixed(0).padStart(4)}%` +
      `${money(t.marginDollars).padStart(14)}${money(t.pieceRate).padStart(14)}` +
      `${('$' + t.pieceRatePerSqft.toFixed(2)).padStart(10)}${('$' + t.crewPerManHour.toFixed(2)).padStart(13)}`
    );
  }
  L.push('');

  L.push(`INCENTIVE CURVE — piece rate fixed at ${money(target.pieceRate)} (${target.tier})`);
  rule();
  L.push('  Crew days   vs target   Crew $/hr    GT margin $    GT margin %');
  for (const r of incentive) {
    const mark = r.onTarget ? '  <-- target' : '';
    const delta = r.vsTarget === 0 ? '—' : (r.vsTarget > 0 ? `+${r.vsTarget}` : `${r.vsTarget}`);
    L.push(
      `  ${String(r.crewDays).padStart(9)}${delta.padStart(12)}` +
      `${('$' + r.crewHourly.toFixed(2)).padStart(12)}${money(r.gtMargin).padStart(15)}` +
      `${(r.gtMarginPct.toFixed(1) + '%').padStart(15)}${mark}`
    );
  }
  L.push('');

  L.push('PAYOUT SCHEDULE');
  rule();
  L.push('  Milestone                                    Day    Amount   Cumulative');
  for (const d of draws) {
    L.push(
      `  ${d.milestone.slice(0, 42).padEnd(43)}${String(d.dueByWorkday).padStart(4)}` +
      `${money(d.amount).padStart(10)}${money(d.cumulative).padStart(13)}`
    );
  }
  L.push('');
  return L.join('\n');
}

/** Flat payload for Hermes / Scout ingestion. */
export function toScoutPayload(m) {
  const { cfg, schedule, costStack, tiers, target, draws } = m;
  return {
    schema: 'gtc.framing.piece_rate/v1',
    job: {
      name: cfg.job.name,
      contract_price: cfg.job.contractPrice,
      gross_sqft: schedule.grossSqft,
      weighted_sqft: schedule.weightedSqft,
      complexity: cfg.job.complexity,
      start_date: cfg.job.startDate,
      sell_rate_per_sqft: round(cfg.job.contractPrice / schedule.grossSqft, 2),
      areas: schedule.takeoff.areas
        ? schedule.takeoff.areas.map((a) => ({
            name: a.name, sqft: a.sqft, weight: a.weight,
            weighted_sqft: a.weightedSqft, note: a.note ?? null,
          }))
        : null,
    },
    crew: { size: cfg.crew.size, hours_per_day: cfg.crew.hoursPerDay, days_per_week: cfg.crew.daysPerWeek },
    schedule: {
      sqft_per_man_day_target: schedule.sqftPerManDay,
      man_days: schedule.manDays,
      crew_days: schedule.crewDays,
      man_hours: schedule.manHours,
      calendar_weeks: schedule.calendarWeeks,
      phases: schedule.phases.map((p) => ({
        key: p.key, name: p.name, crew_days: p.crewDays, due_by_workday: p.dueByWorkday,
      })),
    },
    costs: {
      lines: costStack.lines.map((l) => ({ key: l.key, label: l.name, amount: l.amount })),
      total: costStack.total,
      time_dependent_total: costStack.timeDependent,
      burn_per_extra_crew_day: costStack.perCrewDayBurn,
    },
    piece_rate: {
      awarded: target.pieceRate,
      awarded_tier: target.tier,
      per_sqft: target.pieceRatePerSqft,
      crew_hourly_equivalent: target.crewPerManHour,
      tiers: tiers.map((t) => ({
        tier: t.tier, margin_pct: t.marginPct, margin_dollars: t.marginDollars,
        piece_rate: t.pieceRate, per_sqft: t.pieceRatePerSqft, crew_hourly_equivalent: t.crewPerManHour,
      })),
    },
    draws: draws.map((d) => ({
      phase_key: d.phaseKey, milestone: d.milestone, due_by_workday: d.dueByWorkday,
      pct: d.pct, amount: d.amount, cumulative: d.cumulative, gate: d.gate,
    })),
    kpis: [
      { key: 'sqft_per_man_day', target: schedule.sqftPerManDay, unit: 'sf', direction: 'higher_is_better' },
      { key: 'crew_days_actual_vs_target', target: schedule.crewDays, unit: 'days', direction: 'lower_is_better' },
      { key: 'frame_inspection_first_pass', target: 1, unit: 'boolean', direction: 'higher_is_better' },
      { key: 'margin_pct_actual', target: target.marginPct, unit: 'pct', direction: 'higher_is_better' },
      { key: 'rework_hours', target: 0, unit: 'hours', direction: 'lower_is_better' },
    ],
  };
}

// ---------------------------------------------------------------------------

const isMain = process.argv[1] && import.meta.url.endsWith(process.argv[1].split('/').pop());
if (isMain) {
  const args = process.argv.slice(2);
  const wantJson = args.includes('--json');
  const jobFile = args.find((a) => !a.startsWith('--'));
  const overrides = jobFile ? JSON.parse(readFileSync(jobFile, 'utf8')) : {};
  const m = model(overrides);
  console.log(wantJson ? JSON.stringify(toScoutPayload(m), null, 2) : report(m));
}
