import { describe, expect, it } from 'vitest';
import { translate, translationKeys, type TranslationKey } from '../index';

describe('i18n', () => {
  it('defines every key in both languages', () => {
    const pl = translationKeys('pl').sort();
    const en = translationKeys('en').sort();
    expect(en.filter((k) => !pl.includes(k))).toEqual([]);
    expect(pl.filter((k) => !en.includes(k))).toEqual([]);
  });

  it('has no empty texts', () => {
    for (const lang of ['pl', 'en'] as const) {
      for (const key of translationKeys(lang)) {
        expect(translate(lang, key as TranslationKey).trim(), `${lang}.${key}`).not.toBe('');
      }
    }
  });

  it('translates the level 1 texts (sections, failures, summary)', () => {
    const keys: TranslationKey[] = [
      'level1_section_quarantine', 'level1_section_aquariums', 'level1_section_filtration', 'level1_section_lockdown',
      'level1_section_shaft', 'level_fail_hp', 'level_fail_caught', 'level_checkpoint', 'level_hint_first_shot',
      'level1_complete', 'complete_next', 'complete_replay', 'complete_record', 'level2_placeholder',
    ];
    for (const key of keys) expect(translate('pl', key)).not.toBe(translate('en', key));
  });
});
