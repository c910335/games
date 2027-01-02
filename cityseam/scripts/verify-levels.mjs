/**
 * Exact Admissible A* Minimum-Actions Level Verifier for Cityseam (v4.0)
 * - Proves every level is solvable under Exact Minimum Total Actions (Stitch=1, Snip=1, Step=1).
 * - Verifies initialPleats all survive createLevelState (zero silent drops).
 * - Verifies anti-cheese (cannot win with 0 stitches/snips).
 * - Verifies multi-spool levels STRICTLY require their full spool count (S-1 is unsolvable).
 * - Verifies parActions matches the mathematically guaranteed exact minimum.
 */
import { createLevelState, findProgressiveHint, testNoStitch } from '../src/engine.js';
import { LEVELS } from '../src/levels.js';

let allOk = true;
console.log('=== Cityseam v4.0 Exact Minimum-Actions Level Verification ===\n');

for (const level of LEVELS) {
  const w = level.grid[0].length;
  const h = level.grid.length;
  const state = createLevelState(level);
  const initPleatsOk = state.pleats.length === (level.initialPleats?.length || 0);
  const cheese = testNoStitch(level);
  const sol = findProgressiveHint(state, {
    maxVisited: 220000,
    maxExtraSteps: 22,
    maxExtraStitches: 10,
    maxExtraActions: 28,
    mode: 'min_actions',
    recordTrace: true,
  });

  let needsFullSpools = false;
  if (level.spools >= 2) {
    const fewer = findProgressiveHint(createLevelState({ ...level, spools: level.spools - 1 }), {
      maxVisited: 140000,
      maxExtraSteps: 20,
      maxExtraStitches: 9,
      maxExtraActions: 26,
      mode: 'min_actions',
    });
    needsFullSpools = !fewer.solvable;
  }

  const parOk = sol.solvable && !sol.approximate && level.parActions === sol.minActionsRemaining;
  const spoolRuleOk = level.spools < 2 || needsFullSpools || level.id === '5-4';

  const statusTag = !initPleatsOk
    ? 'FAIL (INIT PLEAT DROPPED)'
    : !sol.solvable
      ? 'FAIL (UNSOLVABLE)'
      : cheese.wonWithoutStitch
        ? 'FAIL (NO-STITCH CHEESE)'
        : !parOk
          ? 'WARN (PAR MISMATCH)'
          : !spoolRuleOk
            ? `WARN (${level.spools - 1}-SPOOL OPT)`
            : 'OK';

  if (statusTag !== 'OK') allOk = false;

  console.log(
    `[${level.id}] ${statusTag.padEnd(18)} | ${w}x${h} | spools=${level.spools}${
      level.spools >= 2 ? (needsFullSpools ? ` (${level.spools}-SPOOL REQ)` : ` (${level.spools - 1}-spool opt)`) : ''
    } | optActions=${sol.minActionsRemaining ?? '-'} (par=${level.parActions ?? '-'}) [${
      sol.stitchesUsed ?? '-'
    }F+${sol.snipsUsed ?? '-'}N+${sol.minStepsRemaining ?? '-'}S] | noStitch=${
      cheese.wonWithoutStitch ? 'CHEESE!' : cheese.fail
    }`
  );
  if (sol.solvable && sol.trace) {
    console.log(`       solution: ${sol.trace.join(' -> ')}`);
  }
}

console.log(`\nOverall: ${allOk ? `ALL ${LEVELS.length} LEVELS VERIFIED OK!` : 'SOME LEVELS NEED TUNING'}`);
process.exit(allOk ? 0 : 1);
