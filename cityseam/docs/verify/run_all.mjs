#!/usr/bin/env node
/**
 * Master runner for the Cityseam Complexity Proof reproducible verification suite.
 * Usage: node cityseam/docs/verify/run_all.mjs
 */
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const scripts = [
  'verify_lemmas_and_fig4.mjs',
  'verify_thm3_dp.mjs',
  'verify_thm4_vc.mjs',
  'verify_thm2_ncl.mjs',
  'verify_thm5_3sat.mjs',
];

const t0 = Date.now();
for (const s of scripts) {
  console.log(`\n========== Running ${s} ==========`);
  execFileSync(process.execPath, [path.join(__dirname, s)], { stdio: 'inherit' });
}
console.log(`\nALL 5 VERIFICATION SUITES PASSED in ${((Date.now() - t0) / 1000).toFixed(1)}s!`);
