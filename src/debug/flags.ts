/**
 * Debug tools (engine on `window`, performance overlay and its key) are on in dev builds and in
 * the `perf` build that `npm run perf` measures (production code, debug hooks kept).
 */
export const DEBUG_TOOLS: boolean = import.meta.env.DEV || import.meta.env.MODE === 'perf';
