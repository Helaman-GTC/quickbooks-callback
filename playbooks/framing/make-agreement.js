/**
 * Generate the crew-facing agreement (English + Spanish) from a job file.
 *
 * The agreements used to be hand-maintained markdown, which meant the numbers
 * in them drifted out of sync with the model the moment a job changed. Now they
 * are generated, so the price, schedule, draws and incentive table can never
 * disagree with piece-rate.js.
 *
 * Run:
 *   node playbooks/framing/make-agreement.js jobs/murdock.json
 *   node playbooks/framing/make-agreement.js jobs/murdock.json --out-dir agreements/
 */

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve, join } from 'node:path';
import { model } from './piece-rate.js';

const money = (n) => `$${Math.round(n).toLocaleString('en-US')}`;

/** Crew hourly across a spread of finish times, for the incentive table. */
function incentiveRows(m) {
  const { cfg, schedule, target } = m;
  const base = schedule.crewDays;
  const offsets = [-6, -4, -2, 0, 2, 4].map((d) => base + d).filter((d) => d > 0);
  return offsets.map((days) => ({
    days,
    onTarget: days === base,
    hourly: target.pieceRate / (days * cfg.crew.size * cfg.crew.hoursPerDay),
  }));
}

const EN = (m) => {
  const { cfg, schedule, target, draws } = m;
  const inc = incentiveRows(m);
  const best = inc[0];
  const L = [];
  L.push('# Framing Agreement — Piece Rate & Schedule');
  L.push('');
  L.push(`**Job:** ${cfg.job.name}`);
  L.push('');
  L.push('**Address:** _______________________  **Crew lead:** _______________________');
  L.push('');
  L.push('**Start date:** ____________');
  L.push('');
  L.push('---');
  L.push('');
  L.push('## 1. The price');
  L.push('');
  L.push(`**${money(target.pieceRate)} for the complete framing package**, paid on the milestone`);
  L.push('schedule in section 4.');
  L.push('');
  L.push('This is a fixed piece rate. It does not change based on how many days you take');
  L.push('or how many men you run.');
  L.push('');
  // Who buys holdowns, straps and hangers is the single most argued-about line
  // on a framing job. Derive it from the cost config so the document can never
  // claim Green Tech supplies hardware that was priced into the lumber package.
  const hwBuilder = (cfg.costs.hardwareSuppliedBy ?? 'greentech') === 'builder';
  L.push(`**What Green Tech supplies:** ${hwBuilder ? 'nails' : 'all nails and hardware'}, crane, forklift/telehandler,`);
  L.push('and the lumber package from the builder.');
  if (hwBuilder) {
    L.push('');
    L.push('**Holdowns, straps, hangers and shear hardware come in the builder\'s lumber');
    L.push('package** — not from Green Tech and not from you. If something is missing or');
    L.push('short, tell Kurt the same day; that\'s an excused delay under section 5, not');
    L.push('something for you to go buy.');
  }
  L.push('');
  L.push('**What the crew supplies:** labor, hand and power tools, consumable blades, and');
  L.push('your own fall protection.');
  L.push('');
  L.push('---');
  L.push('');
  L.push('## 2. The schedule');
  L.push('');
  L.push(`**${schedule.crewDays} working days**, ${cfg.crew.size} framers, ${cfg.crew.hoursPerDay}-hour days. About ${Math.round(schedule.calendarWeeks)} weeks.`);
  L.push('');
  L.push('| # | Phase | Done by workday |');
  L.push('|---:|---|---:|');
  schedule.phases.forEach((p, i) => L.push(`| ${i + 1} | ${p.name} | ${p.dueByWorkday} |`));
  L.push('');
  L.push('---');
  L.push('');
  L.push('## 3. Finish early, make more');
  L.push('');
  L.push('The price is fixed, so the days you save go straight into your pocket:');
  L.push('');
  L.push('| Days to finish | What the crew earns per man-hour |');
  L.push('|---:|---:|');
  for (const r of inc) {
    const label = r.onTarget ? `**${r.days} days (target)**` : `${r.days} days`;
    const val = r.onTarget || r === best ? `**$${r.hourly.toFixed(2)}**` : `$${r.hourly.toFixed(2)}`;
    L.push(`| ${label} | ${val} |`);
  }
  L.push('');
  const gain = best.hourly - inc.find((r) => r.onTarget).hourly;
  L.push(`Same house. Same money. Finishing ${schedule.crewDays - best.days} days early is a`);
  L.push(`$${gain.toFixed(2)}-an-hour raise.`);
  L.push('');
  L.push('---');
  L.push('');
  L.push('## 4. How you get paid');
  L.push('');
  L.push('| Milestone | Due by day | Amount | What has to be true to release it |');
  L.push('|---|---:|---:|---|');
  for (const d of draws) L.push(`| ${d.milestone} | ${d.dueByWorkday} | ${money(d.amount)} | ${d.gate} |`);
  L.push(`| **Total** | | **${money(target.pieceRate)}** | |`);
  L.push('');
  L.push('Kurt walks each milestone with the lead before the draw is released. Payment');
  L.push('goes out within 5 business days of the walk.');
  L.push('');
  L.push('---');
  L.push('');
  L.push('## 5. Days that do not count against you');
  L.push('');
  L.push(`The clock stops when the delay isn't yours. These days are added to the ${schedule.crewDays}:`);
  L.push('');
  L.push('- Lumber package late, short, or wrong');
  L.push('- Plan or engineering change issued mid-phase');
  L.push('- Crane or forklift not available on a scheduled set day');
  L.push('- Inspector delay');
  L.push('- Weather — snow or ice on the deck, sustained wind over 25 mph on a crane or');
  L.push('  wall-stand day, or lightning');
  L.push('');
  L.push('**Log it the same day.** The lead texts Kurt the date and the reason. Days that');
  L.push("aren't logged the same day count as working days.");
  L.push('');
  L.push('---');
  L.push('');
  L.push('## 6. Changes to the plan');
  L.push('');
  L.push('If the plan changes — added square footage, revised structure, extra beams, or');
  L.push('re-framing something already built to the old plan — you get a **written change');
  L.push('order with added days and added money before the work starts.**');
  L.push('');
  L.push("You don't eat plan changes. Ask for the change order; don't just build it.");
  L.push('');
  L.push('---');
  L.push('');
  L.push('## 7. Rework');
  L.push('');
  L.push('Work that fails the milestone walk or the inspection because it was built wrong');
  L.push('gets fixed at no added price and no added days.');
  L.push('');
  L.push('Work that fails because of a plan or engineering error is a change order under');
  L.push('section 6.');
  L.push('');
  L.push('---');
  L.push('');
  L.push('## 8. Quality standards');
  L.push('');
  L.push('These are what the milestone walk checks. Nothing here is a surprise on');
  L.push('inspection day.');
  L.push('');
  L.push('**Walls**');
  L.push('- Plates snapped to layout; room dimensions match the plan');
  L.push('- Studs at spec spacing, crowns consistent');
  L.push('- Headers per schedule; king and trimmer count per plan');
  L.push('- Walls plumb within ¼", lined straight');
  L.push('- Corners square — measure the diagonals');
  L.push('- Shear panels nailed to the schedule on the plan; **no nails overdriven past 1/16"**');
  L.push('- Holdowns and anchor bolts installed and torqued');
  L.push('- Temporary bracing adequate for wind');
  L.push('');
  L.push('**Roof**');
  L.push('- Trusses at spec spacing, fully seated on bearing, no gaps');
  L.push('- Truss clips and hurricane ties per plan — **every nail hole filled**');
  L.push('- Permanent bracing per the truss engineering package');
  L.push('- Sheathing joints staggered, H-clips or blocked edges per plan');
  L.push('- Fascia straight within ¼" in 10 feet');
  L.push('');
  L.push('**Steel and beams**');
  L.push('- Steel beams and columns set to the structural sheets, fully seated and bolted');
  L.push('- Beam pockets and bearing verified before load is transferred');
  L.push('- All hangers fully nailed — every hole');
  L.push('');
  L.push('**Backing and details**');
  L.push('- Backing for cabinets, closet rods and shelves, TV mounts, handrails, towel');
  L.push('  bars, grab bars');
  L.push('- Blocking per the shear plan');
  L.push("- Stairs: rise and run within code variance, headroom 6'-8\"");
  L.push('');
  L.push('**Punch**');
  L.push('- No missed holdowns or straps');
  L.push('- Site broom-clean, cutoffs bundled, scrap in the dumpster');
  L.push('');
  L.push('---');
  L.push('');
  L.push('## 9. Weekly check-in');
  L.push('');
  L.push('Every Friday, 20 minutes, Kurt and the lead. We look at five numbers:');
  L.push('');
  L.push('| | Target |');
  L.push('|---|---|');
  L.push('| Days used vs. plan | on plan |');
  L.push('| Milestones hit by their due day | 100% |');
  L.push('| Rework hours | 0 |');
  L.push('| Safety incidents | 0 |');
  L.push('| Frame inspection first-time pass | yes |');
  L.push('');
  L.push('If something is off track, the lead brings the reason and the plan to fix it.');
  L.push('');
  L.push('---');
  L.push('');
  L.push('## 10. Safety');
  L.push('');
  L.push('Fall protection above 6 feet, no exceptions. Eye protection when cutting.');
  L.push('Ladders tied off. Housekeeping daily — most job-site injuries are trip hazards');
  L.push('nobody picked up.');
  L.push('');
  L.push('Any injury gets reported to Kurt the same day, no matter how small.');
  L.push('');
  L.push('---');
  L.push('');
  L.push('**Crew lead** ______________________________ **Date** ____________');
  L.push('');
  L.push('**Green Tech Construction** ______________________________ **Date** ____________');
  L.push('');
  return L.join('\n');
};

const ES = (m) => {
  const { cfg, schedule, target, draws } = m;
  const inc = incentiveRows(m);
  const best = inc[0];
  const L = [];
  L.push('# Acuerdo de Armazón — Precio a Destajo y Programa');
  L.push('');
  L.push('> Esta es la versión en español del acuerdo. Si algo no queda claro o si las dos');
  L.push('> versiones no concuerdan, pregúntele a Kurt antes de firmar. Se usan los');
  L.push('> términos en inglés que se hablan en la obra, con la traducción entre paréntesis.');
  L.push('');
  L.push(`**Obra:** ${cfg.job.name}`);
  L.push('');
  L.push('**Dirección:** _______________________  **Líder de cuadrilla:** _______________________');
  L.push('');
  L.push('**Fecha de inicio:** ____________');
  L.push('');
  L.push('---');
  L.push('');
  L.push('## 1. El precio');
  L.push('');
  L.push(`**${money(target.pieceRate)} por el paquete completo de armazón (framing)**, pagado según el`);
  L.push('programa de pagos de la sección 4.');
  L.push('');
  L.push('Este es un precio fijo a destajo. No cambia según cuántos días se tomen ni');
  L.push('cuántos hombres trabajen.');
  L.push('');
  const hwBuilderEs = (cfg.costs.hardwareSuppliedBy ?? 'greentech') === 'builder';
  L.push(`**Lo que aporta Green Tech:** ${hwBuilderEs ? 'los clavos' : 'todos los clavos y herrajes'}, la grúa (crane), el`);
  L.push('montacargas (forklift/telehandler), y el paquete de madera del constructor.');
  if (hwBuilderEs) {
    L.push('');
    L.push('**Los holdowns, amarres, hangers y herrajes de shear vienen en el paquete de');
    L.push('madera del constructor** — no los pone Green Tech ni ustedes. Si algo falta o');
    L.push('está incompleto, avísele a Kurt el mismo día; eso es una demora justificada');
    L.push('bajo la sección 5, no algo que ustedes tengan que ir a comprar.');
  }
  L.push('');
  L.push('**Lo que aporta la cuadrilla:** la mano de obra, herramientas manuales y');
  L.push('eléctricas, discos y hojas de corte, y su propia protección contra caídas.');
  L.push('');
  L.push('---');
  L.push('');
  L.push('## 2. El programa');
  L.push('');
  L.push(`**${schedule.crewDays} días de trabajo**, ${cfg.crew.size} armadores, jornadas de ${cfg.crew.hoursPerDay} horas. Aproximadamente ${Math.round(schedule.calendarWeeks)} semanas.`);
  L.push('');
  L.push('| # | Fase | Terminado para el día |');
  L.push('|---:|---|---:|');
  const ESP = {
    layout_sill: 'Trazo, solera inferior (mudsill), pernos de anclaje',
    main_deck: 'Piso principal — TJI/LVL y vigas FB sobre el sótano',
    basement_walls: 'Muros divisorios interiores del sótano',
    main_walls: "Muros del piso principal — soleras de 10', shear, holdowns",
    steel_set: 'Acero estructural — vigas y columnas HSS',
    roof_structure: 'Techo — trusses, trusses abovedados (vaulted), TJI',
    roof_sheathing: 'Forro de techo, fascia, aleros',
    garage: 'Armazón de las cocheras — ambos niveles',
    patio_porch: 'Estructura del patio cubierto y el pórtico',
    ext_sheathing: 'Forro exterior, paneles de corte (shear), herrajes',
    backing_stairs: 'Refuerzos (backing), bloqueo, escaleras, ducto del elevador',
    punch: 'Detalles finales, limpieza, inspección de armazón',
  };
  schedule.phases.forEach((p, i) => L.push(`| ${i + 1} | ${ESP[p.key] ?? p.name} | ${p.dueByWorkday} |`));
  L.push('');
  L.push('---');
  L.push('');
  L.push('## 3. Terminar antes = ganar más');
  L.push('');
  L.push('El precio es fijo, así que cada día que ahorren se les queda a ustedes:');
  L.push('');
  L.push('| Días para terminar | Lo que gana la cuadrilla por hora-hombre |');
  L.push('|---:|---:|');
  for (const r of inc) {
    const label = r.onTarget ? `**${r.days} días (meta)**` : `${r.days} días`;
    const val = r.onTarget || r === best ? `**$${r.hourly.toFixed(2)}**` : `$${r.hourly.toFixed(2)}`;
    L.push(`| ${label} | ${val} |`);
  }
  L.push('');
  const gain = best.hourly - inc.find((r) => r.onTarget).hourly;
  L.push(`La misma casa. El mismo dinero. Terminar ${schedule.crewDays - best.days} días antes son`);
  L.push(`$${gain.toFixed(2)} más por hora.`);
  L.push('');
  L.push('---');
  L.push('');
  L.push('## 4. Cómo se les paga');
  L.push('');
  L.push('| Etapa | Para el día | Monto | Lo que se requiere para liberar el pago |');
  L.push('|---|---:|---:|---|');
  const GATE_ES = {
    main_deck: 'Piso a escuadra y a nivel, vigas FB y columnas HSS colocadas según S-2, pegado y clavado según el plano',
    main_walls: 'Muros a plomo y alineados, esquinas a escuadra, los 74 paneles de shear clavados según el plano, holdowns apretados',
    roof_structure: 'Trusses y trusses abovedados colocados y arriostrados según la ingeniería, vigas de acero asentadas y atornilladas',
    roof_sheathing: 'Forro de techo mínimo 15/32" clavado según el plano, fascia derecha, listo para impermeabilizar',
    ext_sheathing: 'Forro exterior y shear completos, cada amarre y hanger completamente clavado',
    punch: 'La inspección de armazón pasa A LA PRIMERA, obra limpia con escoba',
  };
  for (const d of draws) {
    L.push(`| ${ESP[d.phaseKey] ?? d.milestone} | ${d.dueByWorkday} | ${money(d.amount)} | ${GATE_ES[d.phaseKey] ?? d.gate} |`);
  }
  L.push(`| **Total** | | **${money(target.pieceRate)}** | |`);
  L.push('');
  L.push('Kurt recorre cada etapa con el líder de cuadrilla antes de liberar el pago. El');
  L.push('pago sale dentro de los 5 días hábiles después del recorrido.');
  L.push('');
  L.push('---');
  L.push('');
  L.push('## 5. Días que no cuentan en su contra');
  L.push('');
  L.push('El reloj se detiene cuando la demora no es de ustedes. Estos días se suman a');
  L.push(`los ${schedule.crewDays}:`);
  L.push('');
  L.push('- Paquete de madera tarde, incompleto o equivocado');
  L.push('- Cambio de plano o de ingeniería a medio trabajo');
  L.push('- Grúa o montacargas no disponible en un día programado');
  L.push('- Demora del inspector');
  L.push('- Clima — nieve o hielo en el piso, viento sostenido de más de 25 mph en día de');
  L.push('  grúa o de levantar muros, o rayos');
  L.push('');
  L.push('**Repórtelo el mismo día.** El líder le manda un mensaje a Kurt con la fecha y');
  L.push('el motivo. Los días que no se reportan el mismo día cuentan como días de trabajo.');
  L.push('');
  L.push('---');
  L.push('');
  L.push('## 6. Cambios al plano');
  L.push('');
  L.push('Si el plano cambia — pies cuadrados adicionales, estructura revisada, vigas');
  L.push('extra, o volver a armar algo que ya se construyó con el plano anterior — se les');
  L.push('da una **orden de cambio por escrito con días adicionales y dinero adicional');
  L.push('antes de empezar el trabajo.**');
  L.push('');
  L.push('Ustedes no pagan los cambios de plano. Pidan la orden de cambio; no lo construyan');
  L.push('sin ella.');
  L.push('');
  L.push('---');
  L.push('');
  L.push('## 7. Trabajo rehecho');
  L.push('');
  L.push('El trabajo que no pase el recorrido o la inspección porque se construyó mal se');
  L.push('corrige sin precio adicional y sin días adicionales.');
  L.push('');
  L.push('El trabajo que falle por un error del plano o de ingeniería es una orden de');
  L.push('cambio bajo la sección 6.');
  L.push('');
  L.push('---');
  L.push('');
  L.push('## 8. Estándares de calidad');
  L.push('');
  L.push('Esto es lo que se revisa en el recorrido de cada etapa. Nada de esto es sorpresa');
  L.push('el día de la inspección.');
  L.push('');
  L.push('**Muros**');
  L.push('- Soleras trazadas según el plano; medidas de los cuartos verificadas contra el plano');
  L.push('- Postes (studs) a la separación especificada, con la curvatura hacia el mismo lado');
  L.push('- Cabezales según el plano; cantidad de king y trimmer según el plano');
  L.push('- Muros a plomo dentro de ¼ de pulgada, alineados derechos');
  L.push('- Esquinas a escuadra — midiendo las diagonales, no a ojo');
  L.push('- Paneles de corte (shear) clavados según el plano; **ningún clavo hundido más de 1/16 de pulgada**');
  L.push('- Holdowns y pernos de anclaje instalados y apretados');
  L.push('- Arriostrado temporal suficiente para el viento');
  L.push('');
  L.push('**Techo**');
  L.push('- Trusses a la separación especificada, bien asentados en su apoyo, sin huecos');
  L.push('- Clips de truss y amarres según el plano — **todos los agujeros de clavo llenos**');
  L.push('- Arriostrado permanente según el paquete de ingeniería de los trusses');
  L.push('- Juntas del forro alternadas, H-clips o bloqueo en los bordes según el plano');
  L.push('- Fascia derecha dentro de ¼ de pulgada en 10 pies');
  L.push('');
  L.push('**Acero y vigas**');
  L.push('- Vigas y columnas de acero colocadas según los planos estructurales, bien asentadas y atornilladas');
  L.push('- Apoyos y bolsas de viga verificados antes de transferir la carga');
  L.push('- Todos los hangers completamente clavados — todos los agujeros');
  L.push('');
  L.push('**Refuerzos y detalles**');
  L.push('- Backing para gabinetes, tubos y repisas de clóset, soportes de televisión,');
  L.push('  pasamanos, toalleros, barras de apoyo');
  L.push('- Bloqueo según el plano de shear');
  L.push('- Escaleras: huella y contrahuella dentro de la tolerancia del código, altura');
  L.push('  libre de 6 pies 8 pulgadas');
  L.push('');
  L.push('**Detalles finales**');
  L.push('- Ningún holdown ni amarre olvidado');
  L.push('- Obra limpia con escoba, recortes amarrados, basura en el contenedor');
  L.push('');
  L.push('---');
  L.push('');
  L.push('## 9. Revisión semanal');
  L.push('');
  L.push('Cada viernes, 20 minutos, Kurt y el líder de cuadrilla. Revisamos cinco números:');
  L.push('');
  L.push('| | Meta |');
  L.push('|---|---|');
  L.push('| Días usados contra el plan | según el plan |');
  L.push('| Etapas terminadas en su día | 100% |');
  L.push('| Horas de trabajo rehecho | 0 |');
  L.push('| Accidentes de seguridad | 0 |');
  L.push('| Inspección de armazón a la primera | sí |');
  L.push('');
  L.push('Si algo va atrasado, el líder trae el motivo y el plan para corregirlo.');
  L.push('');
  L.push('---');
  L.push('');
  L.push('## 10. Seguridad');
  L.push('');
  L.push('Protección contra caídas arriba de 6 pies, sin excepciones. Protección para los');
  L.push('ojos al cortar. Escaleras amarradas. Limpieza diaria — la mayoría de los');
  L.push('accidentes en la obra son tropiezos con cosas que nadie recogió.');
  L.push('');
  L.push('Cualquier lesión se le reporta a Kurt el mismo día, por pequeña que sea.');
  L.push('');
  L.push('---');
  L.push('');
  L.push('**Líder de cuadrilla** ______________________________ **Fecha** ____________');
  L.push('');
  L.push('**Green Tech Construction** ______________________________ **Fecha** ____________');
  L.push('');
  return L.join('\n');
};

const args = process.argv.slice(2);
const jobArg = args.find((a) => !a.startsWith('--'));
if (!jobArg) {
  console.error('usage: node make-agreement.js <job.json> [--out-dir DIR]');
  process.exit(1);
}
const here = dirname(new URL(import.meta.url).pathname);
const jobPath = resolve(jobArg.startsWith('/') ? jobArg : join(process.cwd(), jobArg));
const outDir = args.includes('--out-dir')
  ? resolve(args[args.indexOf('--out-dir') + 1])
  : join(here, 'agreements');

const m = model(JSON.parse(readFileSync(jobPath, 'utf8')));
const slug = (m.cfg.job.name || 'job').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);

mkdirSync(outDir, { recursive: true });
const en = join(outDir, `${slug}.en.md`);
const es = join(outDir, `${slug}.es.md`);
writeFileSync(en, EN(m));
writeFileSync(es, ES(m));

const drawSum = m.draws.reduce((s, d) => s + d.amount, 0);
if (drawSum !== Math.round(m.target.pieceRate)) {
  console.error(`FAIL: draws sum ${drawSum} != piece rate ${m.target.pieceRate}`);
  process.exit(1);
}
console.log(`piece rate ${money(m.target.pieceRate)} | ${m.schedule.crewDays} crew-days | ${m.cfg.crew.size} framers`);
console.log(`margin ${money(m.target.marginDollars)} (${(m.target.marginPct * 100).toFixed(1)}%) | draws tie out OK`);
console.log(`wrote ${en}`);
console.log(`wrote ${es}`);
