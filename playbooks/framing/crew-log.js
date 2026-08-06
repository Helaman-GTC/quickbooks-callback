/**
 * Crew day log — the lead's phone view AND v2.9's missing measurement.
 *
 * These are the same artifact, which is the whole point of this file.
 *
 * The lead needs to know on any given morning whether he is ahead or behind and
 * what the next gate is. Scout v2.9 needs measured SF per man-hour — its own
 * capture sheet says "This is the missing number... Every rate on the card is
 * currently a price GTC ASKED FOR. None carries a measured cost." (R18 / gap
 * G-04.) One 30-second entry at the end of the day serves both.
 *
 * Deliberately NOT re-implementing anything v2.9 already owns. v2.9 prices the
 * bid (R13 rate card, R14 production, R17 crew-days). This only covers the
 * post-award crew execution layer, which v2.9 does not touch at all.
 *
 * Run:
 *   node crew-log.js add jobs/murdock.json --date 2026-08-10 --phase main_deck \
 *        --men 5 --hours 9 --sqft 420
 *   node crew-log.js add jobs/murdock.json --date 2026-08-11 --excused "lumber late"
 *   node crew-log.js status jobs/murdock.json          # phone view, English
 *   node crew-log.js status jobs/murdock.json --es      # Spanish
 *   node crew-log.js export jobs/murdock.json           # v2.9 crew-day-log rows (CSV)
 */

import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, resolve, join, basename } from 'node:path';
import { model } from './piece-rate.js';

const money = (n) => `$${Math.round(n).toLocaleString('en-US')}`;
const r2 = (n) => Math.round(n * 100) / 100;

function logPathFor(jobPath) {
  return join(dirname(jobPath), basename(jobPath).replace(/\.json$/, '-log.json'));
}

function loadLog(jobPath) {
  const p = logPathFor(jobPath);
  if (!existsSync(p)) return { entries: [] };
  return JSON.parse(readFileSync(p, 'utf8'));
}

function saveLog(jobPath, log) {
  writeFileSync(logPathFor(jobPath), JSON.stringify(log, null, 2) + '\n');
}

function arg(args, name) {
  const i = args.indexOf(`--${name}`);
  return i === -1 ? null : args[i + 1];
}

/**
 * Roll the log up against the plan. Excused days advance the calendar but never
 * consume a scheduled crew-day — that is the clause the agreement promises, and
 * it has to be enforced here or it is just words on a signed document.
 */
function rollup(m, log) {
  const worked = log.entries.filter((e) => !e.excused);
  const excused = log.entries.filter((e) => e.excused);

  const manHours = worked.reduce((s, e) => s + e.men * e.hours, 0);
  const sqft = worked.reduce((s, e) => s + (e.sqft || 0), 0);
  const crewDaysUsed = worked.length;

  const { schedule, draws, cfg } = m;
  const planPct = crewDaysUsed / schedule.crewDays;

  // Which phase should be running on this crew-day, per the plan?
  const currentPhase =
    schedule.phases.find((p) => p.dueByWorkday >= crewDaysUsed) ??
    schedule.phases[schedule.phases.length - 1];
  const nextDraw = draws.find((d) => d.dueByWorkday >= crewDaysUsed) ?? null;

  // SF per man-hour, by phase and overall. Phase-level is what actually fixes
  // the rate card — decking, walls and roof produce at very different rates.
  const byPhase = {};
  for (const e of worked) {
    if (!e.sqft) continue;
    const b = (byPhase[e.phase] ??= { manHours: 0, sqft: 0 });
    b.manHours += e.men * e.hours;
    b.sqft += e.sqft;
  }

  return {
    crewDaysUsed,
    crewDaysPlanned: schedule.crewDays,
    crewDaysLeft: schedule.crewDays - crewDaysUsed,
    excusedDays: excused.length,
    manHours,
    sqft,
    measuredSqftPerManHour: manHours ? r2(sqft / manHours) : null,
    planPct,
    currentPhase,
    nextDraw,
    byPhase: Object.entries(byPhase).map(([k, v]) => ({
      phase: k,
      sqftPerManHour: r2(v.sqft / v.manHours),
      manHours: v.manHours,
      sqft: v.sqft,
    })),
    // Pace: gross SF booked vs gross SF that should be booked by now.
    expectedSqftByNow: Math.round(schedule.grossSqft * planPct),
    crewEarnedToDate: nextDraw
      ? draws.filter((d) => d.dueByWorkday < crewDaysUsed).reduce((s, d) => s + d.amount, 0)
      : m.target.pieceRate,
    hoursPerDay: cfg.crew.hoursPerDay,
  };
}

const T = {
  en: {
    title: 'FRAMING STATUS',
    day: 'Day', of: 'of', left: 'left',
    onPlan: 'ON PLAN', ahead: 'AHEAD', behind: 'BEHIND',
    nowOn: 'Should be on', dueDay: 'due day',
    nextPay: 'NEXT PAYMENT', toRelease: 'To release it',
    paidSoFar: 'Paid so far',
    production: 'PRODUCTION', perManHour: 'SF per man-hour', noData: 'no days logged yet',
    excused: 'Excused days (added to the schedule)', none: 'none',
    byPhase: 'By phase',
    footer: 'Questions on any of this — call Kurt. Log the day before you leave site.',
  },
  es: {
    title: 'ESTADO DEL ARMAZÓN',
    day: 'Día', of: 'de', left: 'restantes',
    onPlan: 'AL DÍA', ahead: 'ADELANTADO', behind: 'ATRASADO',
    nowOn: 'Debería ir en', dueDay: 'para el día',
    nextPay: 'SIGUIENTE PAGO', toRelease: 'Para liberarlo',
    paidSoFar: 'Pagado hasta ahora',
    production: 'PRODUCCIÓN', perManHour: 'pies² por hora-hombre', noData: 'aún no hay días registrados',
    excused: 'Días justificados (se suman al programa)', none: 'ninguno',
    byPhase: 'Por fase',
    footer: 'Cualquier duda, llame a Kurt. Registre el día antes de salir de la obra.',
  },
};

const PHASE_ES = {
  layout_sill: 'Trazo, solera inferior, pernos de anclaje',
  main_deck: 'Piso principal — TJI/LVL y vigas FB',
  basement_walls: 'Muros divisorios del sótano',
  main_walls: "Muros del piso principal — soleras de 10', shear, holdowns",
  steel_set: 'Acero estructural — vigas y columnas HSS',
  roof_structure: 'Techo — trusses, trusses abovedados, TJI',
  roof_sheathing: 'Forro de techo, fascia, aleros',
  garage: 'Armazón de las cocheras',
  patio_porch: 'Patio cubierto y pórtico',
  ext_sheathing: 'Forro exterior, shear, herrajes',
  backing_stairs: 'Refuerzos, bloqueo, escaleras, elevador',
  punch: 'Detalles finales, limpieza, inspección',
};

const GATE_ES = {
  main_deck: 'Piso a escuadra y a nivel, vigas FB y columnas HSS según S-2',
  main_walls: 'Muros a plomo y alineados, los 74 paneles de shear clavados, holdowns apretados',
  roof_structure: 'Trusses colocados y arriostrados, vigas de acero asentadas y atornilladas',
  roof_sheathing: 'Forro clavado según el plano, fascia derecha, listo para impermeabilizar',
  ext_sheathing: 'Forro exterior y shear completos, cada amarre y hanger clavado',
  punch: 'Inspección de armazón A LA PRIMERA, obra limpia',
};

/** Narrow, phone-shaped output. No tables — they wrap badly on a phone. */
function statusView(m, roll, lang = 'en') {
  const t = T[lang];
  const es = lang === 'es';
  const L = [];
  const line = () => L.push('─'.repeat(34));

  L.push(`${t.title} — ${m.cfg.job.name.split('—')[0].trim()}`);
  line();

  const pace = roll.sqft - roll.expectedSqftByNow;
  const paceWord = roll.crewDaysUsed === 0 ? t.onPlan
    : pace > roll.expectedSqftByNow * 0.05 ? t.ahead
    : pace < -roll.expectedSqftByNow * 0.05 ? t.behind
    : t.onPlan;

  L.push(`${t.day} ${roll.crewDaysUsed} ${t.of} ${roll.crewDaysPlanned}  ·  ${roll.crewDaysLeft} ${t.left}`);
  L.push(`${paceWord}`);
  L.push('');

  const ph = roll.currentPhase;
  L.push(`${t.nowOn}:`);
  L.push(`  ${es ? (PHASE_ES[ph.key] ?? ph.name) : ph.name}`);
  L.push(`  (${t.dueDay} ${ph.dueByWorkday})`);
  L.push('');

  if (roll.nextDraw) {
    const d = roll.nextDraw;
    L.push(`${t.nextPay}: ${money(d.amount)}`);
    L.push(`  ${es ? (PHASE_ES[d.phaseKey] ?? d.milestone) : d.milestone}`);
    L.push(`  ${t.dueDay} ${d.dueByWorkday}`);
    L.push(`  ${t.toRelease}:`);
    for (const chunk of wrap(es ? (GATE_ES[d.phaseKey] ?? d.gate) : d.gate, 30)) L.push(`    ${chunk}`);
    L.push('');
  }
  L.push(`${t.paidSoFar}: ${money(roll.crewEarnedToDate)}`);
  L.push('');

  line();
  L.push(`${t.production}`);
  L.push(roll.measuredSqftPerManHour
    ? `  ${roll.measuredSqftPerManHour} ${t.perManHour}`
    : `  ${t.noData}`);
  if (roll.byPhase.length > 1) {
    L.push(`  ${t.byPhase}:`);
    for (const b of roll.byPhase) {
      // Phone width is the constraint here, so clip the label rather than let
      // it wrap — the number is what the lead is reading for.
      const label = (es ? (PHASE_ES[b.phase] ?? b.phase) : b.phase);
      const clipped = label.length > 22 ? label.slice(0, 21) + '…' : label;
      L.push(`    ${clipped.padEnd(23)}${b.sqftPerManHour}`);
    }
  }
  L.push('');
  L.push(`${t.excused}: ${roll.excusedDays || t.none}`);
  L.push('');
  line();
  for (const chunk of wrap(t.footer, 34)) L.push(chunk);
  return L.join('\n');
}

function wrap(s, w) {
  const words = s.split(' ');
  const out = [];
  let cur = '';
  for (const word of words) {
    if ((cur + ' ' + word).trim().length > w) { out.push(cur.trim()); cur = word; }
    else cur += ' ' + word;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

/**
 * What actually needs Kurt. Exception-first, per the operating playbook's
 * interrupt-vs-brief split (§0.7): routine status goes in the brief, only real
 * exceptions get called out. A push that says "everything is fine" every day
 * stops being read within a week.
 */
function attention(m, roll, log, asOf) {
  const items = [];
  const worked = log.entries.filter((e) => !e.excused);
  const last = log.entries[log.entries.length - 1];

  // Lead stopped reporting. Silence is the failure mode that hides every other one.
  if (last && asOf) {
    const gapDays = Math.floor((Date.parse(asOf) - Date.parse(last.date)) / 86400000);
    if (gapDays >= 2) {
      items.push({ level: 'action', text: `No day logged since ${last.date} (${gapDays} days). Lead has stopped reporting.` });
    }
  }
  if (!worked.length) {
    items.push({ level: 'info', text: 'Job has not started — no days logged yet.' });
  }

  // Pace against plan.
  if (roll.crewDaysUsed > 0) {
    const behind = roll.expectedSqftByNow - roll.sqft;
    if (behind > roll.expectedSqftByNow * 0.05) {
      items.push({ level: 'action', text: `Behind pace — ${Math.round(behind).toLocaleString()} SF short of where day ${roll.crewDaysUsed} should be.` });
    }
  }

  // A gate is due — that's a walk on Kurt's calendar, and a payment.
  if (roll.nextDraw && roll.nextDraw.dueByWorkday - roll.crewDaysUsed <= 1) {
    items.push({
      level: 'action',
      text: `Milestone walk due: ${roll.nextDraw.milestone} (day ${roll.nextDraw.dueByWorkday}) — releases ${money(roll.nextDraw.amount)}.`,
    });
  }

  // Excused days are a schedule change and often a supplier problem.
  const recentExcused = log.entries.filter((e) => e.excused).slice(-3);
  for (const e of recentExcused) {
    items.push({ level: 'info', text: `Excused day ${e.date} — ${e.reason}` });
  }

  // Production outside the band is either a real problem or a bad rate card.
  const band = m.schedule.bandCheck.band;
  if (roll.measuredSqftPerManHour !== null && roll.crewDaysUsed >= 3) {
    if (roll.measuredSqftPerManHour < band.low) {
      items.push({ level: 'action', text: `Production ${roll.measuredSqftPerManHour} SF/man-hour is below the ${band.low}-${band.high} band.` });
    } else if (roll.measuredSqftPerManHour > band.high) {
      items.push({ level: 'info', text: `Production ${roll.measuredSqftPerManHour} SF/man-hour is above the band — worth confirming the SF figures are real.` });
    }
  }
  return items;
}

/**
 * The message Scout pushes to Kurt. Two parts: a short exception block for him,
 * then a clean block he forwards straight to the lead without editing.
 */
function pushView(m, roll, log, asOf, crewLang) {
  const items = attention(m, roll, log, asOf);
  const actions = items.filter((i) => i.level === 'action');
  const L = [];

  const pace = roll.crewDaysUsed === 0 ? 'NOT STARTED'
    : roll.sqft - roll.expectedSqftByNow > roll.expectedSqftByNow * 0.05 ? 'AHEAD'
    : roll.expectedSqftByNow - roll.sqft > roll.expectedSqftByNow * 0.05 ? 'BEHIND'
    : 'ON PLAN';

  L.push(`FRAMING — ${m.cfg.job.name.split('—')[0].trim()}`);
  L.push(`Day ${roll.crewDaysUsed} of ${roll.crewDaysPlanned} · ${pace}` +
    (roll.measuredSqftPerManHour ? ` · ${roll.measuredSqftPerManHour} SF/mh` : ''));
  L.push('');

  if (!items.length) {
    L.push('Nothing needs you.');
  } else {
    L.push(actions.length ? `${actions.length} need${actions.length === 1 ? 's' : ''} you:` : 'FYI:');
    for (const i of items) L.push(`${i.level === 'action' ? '!' : '·'} ${i.text}`);
  }
  L.push('');
  L.push('─── forward to lead ───');
  L.push('');
  L.push(statusView(m, roll, crewLang));
  return L.join('\n');
}

/** Machine projection, same role as Scout's framing-fifo-current.json. */
function pushJson(m, roll, log, asOf, crewLang) {
  return {
    schema: 'gtc.framing.crew_status/v1',
    generated_asof: asOf ?? null,
    job: {
      name: m.cfg.job.name,
      scout_project_id: (m.cfg._scout ?? '').match(/GTC-SCOUT-\d{4}-\d{4}/)?.[0] ?? null,
      contract_price: m.cfg.job.contractPrice,
      piece_rate: m.target.pieceRate,
    },
    schedule: {
      crew_days_used: roll.crewDaysUsed,
      crew_days_planned: roll.crewDaysPlanned,
      crew_days_left: roll.crewDaysLeft,
      excused_days: roll.excusedDays,
      current_phase: roll.currentPhase.key,
      current_phase_due_day: roll.currentPhase.dueByWorkday,
    },
    production: {
      measured_sqft_per_man_hour: roll.measuredSqftPerManHour,
      band: m.schedule.bandCheck.band,
      by_phase: roll.byPhase,
      man_hours: roll.manHours,
      sqft_booked: roll.sqft,
      // R18.1: the band is a borrowed norm. This measured figure is the real
      // article and is what should feed the rate card at close-out (G-04/G-20).
      measurement_is_authoritative: roll.measuredSqftPerManHour !== null,
    },
    next_draw: roll.nextDraw
      ? { phase_key: roll.nextDraw.phaseKey, milestone: roll.nextDraw.milestone,
          due_by_workday: roll.nextDraw.dueByWorkday, amount: roll.nextDraw.amount,
          gate: roll.nextDraw.gate }
      : null,
    paid_to_date: roll.crewEarnedToDate,
    attention: attention(m, roll, log, asOf),
    forward_to_lead: { language: crewLang, text: statusView(m, roll, crewLang) },
  };
}

/** Rows in the shape v2.9's capture/GTC_Crew_Day_Log.xlsx expects. */
function exportCsv(m, log, roll) {
  const rows = [['Date', 'Phase', '# Men', 'Hours each', 'SF completed today', 'Man-hours', 'SF per man-hour']];
  for (const e of log.entries) {
    if (e.excused) { rows.push([e.date, `EXCUSED: ${e.reason}`, 0, 0, 0, 0, '']); continue; }
    const mh = e.men * e.hours;
    rows.push([e.date, e.phase, e.men, e.hours, e.sqft ?? 0, mh, e.sqft ? r2(e.sqft / mh) : '']);
  }
  rows.push([]);
  rows.push(['JOB SETUP', m.cfg.job.name]);
  rows.push(['Total framed SF (from the bid)', m.schedule.grossSqft]);
  rows.push(['Bid amount — labor lines only', m.cfg.job.contractPrice]);
  rows.push(['Crew-day cost', 'see HC-5 $1293.01 @9hr']);
  rows.push([]);
  rows.push(['MEASURED SF per man-hour', roll.measuredSqftPerManHour ?? 'NOT YET MEASURED']);
  rows.push(['Crew-days consumed', roll.crewDaysUsed]);
  rows.push(['Piece rate awarded', m.target.pieceRate]);
  // Quote anything holding a comma or quote — an excused-day reason is free
  // text and will eventually contain one.
  const cell = (v) => {
    const s = String(v ?? '');
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return rows.map((r) => r.map(cell).join(',')).join('\n');
}

// ---------------------------------------------------------------------------

const [cmd, jobArg, ...rest] = process.argv.slice(2);
if (!cmd || !jobArg) {
  console.error('usage: node crew-log.js <add|status|export> <job.json> [opts]');
  process.exit(1);
}
const jobPath = resolve(jobArg.startsWith('/') ? jobArg : join(process.cwd(), jobArg));
const m = model(JSON.parse(readFileSync(jobPath, 'utf8')));
const log = loadLog(jobPath);

if (cmd === 'add') {
  const date = arg(rest, 'date');
  if (!date) { console.error('--date YYYY-MM-DD required'); process.exit(1); }
  const excusedReason = arg(rest, 'excused');
  if (excusedReason) {
    log.entries.push({ date, excused: true, reason: excusedReason });
  } else {
    const phase = arg(rest, 'phase');
    const men = Number(arg(rest, 'men'));
    const hours = Number(arg(rest, 'hours'));
    const sqft = arg(rest, 'sqft') ? Number(arg(rest, 'sqft')) : null;
    if (!phase || !men || !hours) {
      console.error('--phase KEY --men N --hours N required (or use --excused "reason")');
      process.exit(1);
    }
    const known = m.schedule.phases.map((p) => p.key);
    if (!known.includes(phase)) {
      console.error(`unknown phase "${phase}". one of:\n  ${known.join('\n  ')}`);
      process.exit(1);
    }
    log.entries.push({ date, phase, men, hours, sqft });
  }
  log.entries.sort((a, b) => a.date.localeCompare(b.date));
  saveLog(jobPath, log);
  const roll = rollup(m, log);
  console.log(`logged ${date} — day ${roll.crewDaysUsed} of ${roll.crewDaysPlanned}` +
    (roll.measuredSqftPerManHour ? ` | measured ${roll.measuredSqftPerManHour} SF/man-hour` : ''));
} else if (cmd === 'status') {
  console.log(statusView(m, rollup(m, log), rest.includes('--es') ? 'es' : 'en'));
} else if (cmd === 'push') {
  // Written for a cron to run. --asof keeps it deterministic and testable;
  // without it, today.
  const asOf = arg(rest, 'asof') ?? new Date().toISOString().slice(0, 10);
  const crewLang = arg(rest, 'lang') ?? m.cfg.crew?.language ?? 'es';
  const roll = rollup(m, log);
  const slug = basename(jobPath).replace(/\.json$/, '');
  const outDir = arg(rest, 'out-dir') ?? join(dirname(dirname(jobPath)), 'status');
  const text = pushView(m, roll, log, asOf, crewLang);

  if (!rest.includes('--stdout-only')) {
    mkdirSync(outDir, { recursive: true });
    writeFileSync(join(outDir, `framing-status-${slug}.md`), text + '\n');
    writeFileSync(join(outDir, `framing-status-${slug}.json`),
      JSON.stringify(pushJson(m, roll, log, asOf, crewLang), null, 2) + '\n');
  }
  console.log(text);
} else if (cmd === 'export') {
  console.log(exportCsv(m, log, rollup(m, log)));
} else {
  console.error(`unknown command "${cmd}"`);
  process.exit(1);
}
