/**
 * Cityseam — Off-Main-Thread Solver Web Worker
 * Keeps 3D rendering at 60 FPS during live City Studio checks AND in-game Smart Hints (e.g. 4-6 / 5-6).
 */
import { createLevelState, findProgressiveHint, testNoStitch } from './engine.js';

self.onmessage = (e) => {
  const { reqId, rev, kind, def, state, options } = e.data || {};
  try {
    if (kind === 'exact_par') {
      const levelState = createLevelState(def);
      const res = findProgressiveHint(levelState, {
        maxVisited: 360000,
        maxTimeMs: 4500,
        allowApproxFallback: false,
        mode: 'min_actions',
        recordTrace: true,
        ...(options || {}),
      });
      self.postMessage({
        reqId,
        kind: 'exact_par',
        ok: true,
        solvable: res.solvable && !res.approximate,
        minActions: res.minActionsRemaining,
        minSteps: res.minStepsRemaining,
        minStitches: res.stitchesUsed,
        trace: res.trace || [],
      });
      return;
    }

    if (kind === 'hint') {
      const res = findProgressiveHint(state, {
        maxVisited: 160000,
        maxTimeMs: 3500,
        allowApproxFallback: true,
        mode: 'min_actions',
        ...(options || {}),
      });
      self.postMessage({
        reqId,
        kind: 'hint',
        ok: true,
        res,
      });
      return;
    }

    const noStitch = testNoStitch(def);
    const levelState = createLevelState(def);
    const res = findProgressiveHint(levelState, {
      maxVisited: 220000,
      maxTimeMs: 6000,
      allowApproxFallback: true,
      mode: 'min_actions',
      recordTrace: true,
      ...(options || {}),
    });
    self.postMessage({
      reqId,
      rev,
      kind: 'verify',
      ok: true,
      noStitch,
      solvable: res.solvable,
      exhausted: Boolean(res.exhausted),
      approximate: Boolean(res.approximate),
      minActions: res.minActionsRemaining,
      minSteps: res.minStepsRemaining,
      minStitches: res.stitchesUsed,
      minSnips: res.snipsUsed,
      trace: res.trace || [],
    });
  } catch (err) {
    self.postMessage({ reqId, rev, kind: kind || 'verify', ok: false, error: String(err) });
  }
};
