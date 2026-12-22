/**
 * Debug tools (engine on `window`, performance overlay, level hashes, test keys) are on in dev
 * builds, in the `perf` build that `npm run perf` measures, and in Vercel's previews of a branch,
 * so a level can be tried on a phone. The published game never has them.
 */
export const DEBUG_TOOLS: boolean = import.meta.env.DEV || import.meta.env.MODE === 'perf' || __BRANCH_PREVIEW__;
