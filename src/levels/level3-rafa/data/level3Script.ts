import type { LevelDef } from '../../../game/level/LevelDef';
import type { ScriptTrigger } from '../../../game/script/LevelScript';
import { LEVEL3_MAP } from './level3Map';

/** Level 3's script (plan 13 §4). The skeleton only has its end; the cutscenes come with the sections. */
const LEVEL3_SCRIPT: ScriptTrigger[] = [
  {
    id: 'end',
    when: { kind: 'signal', name: 'finish' },
    steps: [
      { type: 'controls', locked: true },
      { type: 'fade', duration: 0.8 },
      { type: 'complete', at: 0.9 },
    ],
  },
];

export const LEVEL3: LevelDef = { ...LEVEL3_MAP, script: LEVEL3_SCRIPT };
