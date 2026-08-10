# Generated agreements

**Do not hand-edit anything in this folder.** These files are generated from the
job JSON and will be overwritten.

```bash
node playbooks/framing/make-agreement.js jobs/murdock.json
```

The agreements used to be hand-maintained markdown. That broke the first time a
job changed: the piece rate, schedule and draw table in the document silently
stopped matching the model. Generating them makes that impossible — the numbers
have one source.

To change the price or schedule, edit the job file and re-run:

| Want to change | Field in `jobs/<job>.json` |
|---|---|
| The awarded piece rate | `job.awardedPieceRate` |
| The schedule | `job.crewDaysTarget` (pins it) or let it derive |
| Crew size / hours | `crew.size`, `crew.hoursPerDay` |
| Phases or draw split | `phases[]`, `draws[]` |

The generator asserts the draw schedule sums to the awarded piece rate exactly
and exits non-zero if it doesn't, so a document that doesn't tie out can't be
produced.
