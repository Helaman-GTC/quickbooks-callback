/**
 * Generate the INTERNAL job brief from a job file.
 *
 * Companion to make-agreement.js. Same principle, opposite audience:
 *   make-agreement.js -> crew-facing, hides margin
 *   make-brief.js     -> Kurt-facing, shows everything
 *
 * PLAYBOOK.md used to carry one job's numbers inline. That went stale the first
 * time a job changed and stayed wrong across three edits. Now the playbook holds
 * only method, and every job number lives here, generated.
 *
 * Run:
 *   node playbooks/framing/make-brief.js jobs/murdock.json
 */

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve, join } from 'node:path';
import { model, crewHourlyAtPrice, solveContractPrice } from './piece-rate.js';

const money = (n) => `$${Math.round(n).toLocaleString('en-US')}`;
const pct = (n) => `${(n * 100).toFixed(1)}%`;

function incentiveRows(m) {
  const { cfg, schedule, target, costStack } = m;
  const base = schedule.crewDays;
  return [-6, -4, -2, 0, 2, 4, 6]
    .map((d) => base + d)
    .filter((d) => d > 0)
    .map((days) => {
      const manHours = days * cfg.crew.size * cfg.crew.hoursPerDay;
      const burnDelta = (days - base) * costStack.perCrewDayBurn;
      const margin = cfg.job.contractPrice - costStack.total - burnDelta - target.pieceRate;
      return {
        days,
        onTarget: days === base,
        crewHourly: target.pieceRate / manHours,
        margin,
        marginPct: margin / cfg.job.contractPrice,
      };
    });
}

/** What each piece rate costs you — the negotiation lever. */
function leverRows(m) {
  const { cfg, schedule, costStack, target } = m;
  const hours = schedule.crewDays * cfg.crew.size * cfg.crew.hoursPerDay;
  const step = 1000;
  const base = Math.round(target.pieceRate / step) * step;
  return [-3, -2, -1, 0, 1, 2, 3]
    .map((i) => base + i * step)
    .filter((pr) => pr > 0)
    .map((pr) => {
      const margin = cfg.job.contractPrice - costStack.total - pr;
      return {
        pieceRate: pr,
        awarded: pr === Math.round(target.pieceRate),
        crewHourly: pr / hours,
        margin,
        marginPct: margin / cfg.job.contractPrice,
        belowFloor: margin / cfg.job.contractPrice < (cfg.marginTiers.red ?? 0.12),
      };
    });
}

function brief(m) {
  const { cfg, schedule, costStack, tiers, target, draws } = m;
  const L = [];
  const inc = incentiveRows(m);
  const best = inc[0];

  L.push(`# Job brief — ${cfg.job.name}`);
  L.push('');
  L.push('> **Generated from the job file. Do not hand-edit — re-run `make-brief.js`.**');
  L.push('> **Internal only: this shows your margin. The crew gets the agreement, not this.**');
  L.push('');
  L.push('---');
  L.push('');
  L.push('## The deal');
  L.push('');
  L.push('```');
  L.push(`${money(cfg.job.contractPrice).padStart(9)}  contract`);
  L.push(`${('−' + money(costStack.total)).padStart(9)}  carried costs`);
  L.push(`${('−' + money(target.pieceRate)).padStart(9)}  crew piece rate`);
  L.push(`${('=' + money(target.marginDollars)).padStart(9)}  margin (${pct(target.marginPct)})`);
  L.push('```');
  L.push('');
  L.push('| | |');
  L.push('|---|---:|');
  L.push(`| Crew | ${cfg.crew.size} framers × ${cfg.crew.hoursPerDay} hrs |`);
  L.push(`| Schedule | ${schedule.crewDays} crew-days (${schedule.calendarWeeks} weeks) |`);
  L.push(`| Crew earns at target | ${money(target.crewPerManHour)}/man-hour |`);
  L.push(`| Gross framed | ${schedule.grossSqft.toLocaleString()} sf |`);
  L.push(`| Labor-weighted | ${schedule.weightedSqft.toLocaleString()} sf |`);
  L.push(`| Sell rate | $${(cfg.job.contractPrice / schedule.grossSqft).toFixed(2)}/sf gross |`);
  L.push(`| Burn per extra crew-day | ${money(costStack.perCrewDayBurn)} |`);
  L.push('');
  if (cfg.costs.supervisionPerCrewDay === 0) {
    L.push('**Margin is gross — before your own time.** Supervision is booked to');
    L.push('overhead on this job, not charged to it. Not comparable to a net figure.');
    L.push('');
  }

  if (schedule.takeoff.areas) {
    L.push('## Takeoff');
    L.push('');
    L.push('| Area | Gross sf | Weight | Labor sf | Note |');
    L.push('|---|---:|---:|---:|---|');
    for (const a of schedule.takeoff.areas) {
      L.push(`| ${a.name} | ${a.sqft.toLocaleString()} | ${a.weight.toFixed(2)} | ${a.weightedSqft.toLocaleString()} | ${a.note ?? ''} |`);
    }
    L.push(`| **Total** | **${schedule.grossSqft.toLocaleString()}** | | **${schedule.weightedSqft.toLocaleString()}** | |`);
    L.push('');
  }

  L.push('## Carried costs');
  L.push('');
  L.push('| Line | Amount |');
  L.push('|---|---:|');
  for (const l of costStack.lines) L.push(`| ${l.name} | ${money(l.amount)} |`);
  L.push(`| **Total** | **${money(costStack.total)}** |`);
  L.push('');

  L.push('## Schedule');
  L.push('');
  if (schedule.scheduleSource === 'pinned') {
    L.push(`Schedule **pinned by hand** at ${schedule.crewDays} crew-days, implying`);
    L.push(`**${schedule.impliedSqftPerManDay} weighted sf per man-day** against a model default of`);
    L.push(`${schedule.defaultSqftPerManDay} for '${cfg.job.complexity}'. Log actual crew-days at close-out —`);
    L.push('if the crew lands this, raise the default and every future bid gets sharper.');
  } else {
    L.push(`Derived from ${schedule.sqftPerManDay} weighted sf per man-day ('${cfg.job.complexity}').`);
  }
  L.push('');
  L.push('| # | Phase | Crew-days | Done by day |');
  L.push('|---:|---|---:|---:|');
  schedule.phases.forEach((p, i) => L.push(`| ${i + 1} | ${p.name} | ${p.crewDays} | ${p.dueByWorkday} |`));
  L.push('');

  L.push('## Margin tiers');
  L.push('');
  L.push('| Tier | Margin | Your profit | Piece rate | $/sf gross | Crew $/hr |');
  L.push('|---|---:|---:|---:|---:|---:|');
  for (const t of tiers) {
    L.push(`| ${t.tier} | ${(t.marginPct * 100).toFixed(0)}% | ${money(t.marginDollars)} | ${money(t.pieceRate)} | $${t.pieceRatePerSqft.toFixed(2)} | $${t.crewPerManHour.toFixed(2)} |`);
  }
  if (target.tier === 'awarded') {
    L.push(`| **awarded** | **${pct(target.marginPct)}** | **${money(target.marginDollars)}** | **${money(target.pieceRate)}** | **$${target.pieceRatePerSqft.toFixed(2)}** | **$${target.crewPerManHour.toFixed(2)}** |`);
  }
  L.push('');

  L.push('## The lever — if the crew negotiates');
  L.push('');
  L.push('| Piece rate | Crew $/hr | Your margin | Margin % | |');
  L.push('|---:|---:|---:|---:|---|');
  for (const r of leverRows(m)) {
    const flag = r.awarded ? '**awarded**' : (r.belowFloor ? 'below your red floor' : '');
    const row = `| ${money(r.pieceRate)} | $${r.crewHourly.toFixed(2)} | ${money(r.margin)} | ${pct(r.marginPct)} | ${flag} |`;
    L.push(r.awarded ? row.replace(/\| /g, '| **').replace(/ \|/g, '** |').replace(/\*\*\*\*/g, '**') : row);
  }
  L.push('');

  L.push('## Incentive curve');
  L.push('');
  L.push(`Piece rate is fixed at ${money(target.pieceRate)}, so every day saved is the crew's raise.`);
  L.push('');
  L.push('| Crew days | vs target | Crew $/hr | Your margin | Margin % |');
  L.push('|---:|---:|---:|---:|---:|');
  for (const r of inc) {
    const d = r.days - schedule.crewDays;
    const delta = d === 0 ? '**target**' : (d > 0 ? `+${d}` : `${d}`);
    L.push(`| ${r.days} | ${delta} | $${r.crewHourly.toFixed(2)} | ${money(r.margin)} | ${pct(r.marginPct)} |`);
  }
  L.push('');
  L.push(`Show the lead the **Crew $/hr column only** — never your margin. ${best.days} days`);
  L.push(`pays them $${best.crewHourly.toFixed(2)}/hr against $${inc.find((r) => r.onTarget).crewHourly.toFixed(2)} at target.`);
  L.push('');

  L.push('## Payout schedule');
  L.push('');
  L.push('| Milestone | Due by day | Amount | Cumulative | Gate |');
  L.push('|---|---:|---:|---:|---|');
  for (const d of draws) {
    L.push(`| ${d.milestone} | ${d.dueByWorkday} | ${money(d.amount)} | ${money(d.cumulative)} | ${d.gate} |`);
  }
  L.push('');
  const first = draws[0], second = draws[1];
  L.push(`**Days ${first.dueByWorkday} and ${second.dueByWorkday} are your canaries.** They tell you whether the`);
  L.push(`${schedule.crewDays}-day schedule is real while you're a quarter of the way in, not at the end.`);
  L.push('');

  L.push('## Day-one script');
  L.push('');
  L.push('1. **Walk the plans together** — before any numbers. You need their read on');
  L.push('   the complexity, and whether they see something you did not.');
  L.push(`2. **Give them the schedule** — ${schedule.crewDays} crew-days, phase by phase. Ask directly:`);
  L.push('   *is this reasonable?* If they push back, listen. Adjust before you award,');
  L.push('   never after.');
  L.push(`3. **Show the incentive table** — the crew column only. $${best.crewHourly.toFixed(2)}/hr at ${best.days} days`);
  L.push(`   versus $${inc[inc.length - 1].crewHourly.toFixed(2)} at ${inc[inc.length - 1].days}. Let it land.`);
  L.push(`4. **Give them the piece rate: ${money(target.pieceRate)}.**`);
  L.push('5. **Walk the excused-day and change-order clauses** so they know the schedule');
  L.push('   is fair and they are protected.');
  L.push(`6. **Walk the quality gates** and be explicit that the last ${money(draws[draws.length - 1].amount)} rides on a`);
  L.push('   first-try inspection pass.');
  L.push('7. **Both sign** the generated agreement in `agreements/`.');
  L.push('');
  L.push('Method, gates and KPI definitions live in `PLAYBOOK.md`.');
  L.push('');
  return L.join('\n');
}

const args = process.argv.slice(2);
const jobArg = args.find((a) => !a.startsWith('--'));
if (!jobArg) {
  console.error('usage: node make-brief.js <job.json> [--out-dir DIR]');
  process.exit(1);
}
const here = dirname(new URL(import.meta.url).pathname);
const jobPath = resolve(jobArg.startsWith('/') ? jobArg : join(process.cwd(), jobArg));
const outDir = args.includes('--out-dir')
  ? resolve(args[args.indexOf('--out-dir') + 1])
  : join(here, 'briefs');

const m = model(JSON.parse(readFileSync(jobPath, 'utf8')));
const slug = (m.cfg.job.name || 'job').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);
mkdirSync(outDir, { recursive: true });
const out = join(outDir, `${slug}.md`);
writeFileSync(out, brief(m));

const drawSum = m.draws.reduce((s, d) => s + d.amount, 0);
if (drawSum !== Math.round(m.target.pieceRate)) {
  console.error(`FAIL: draws sum ${drawSum} != piece rate ${m.target.pieceRate}`);
  process.exit(1);
}
console.log(`${money(m.target.pieceRate)} piece rate | ${money(m.target.marginDollars)} margin (${pct(m.target.marginPct)}) | draws tie out`);
console.log(`wrote ${out}`);
