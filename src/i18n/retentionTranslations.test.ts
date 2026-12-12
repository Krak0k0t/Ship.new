import test from 'node:test';
import assert from 'node:assert/strict';
import { LANGUAGE_OPTIONS } from './translations';
import { RETENTION_TRANSLATIONS, getRetentionTranslations } from './retentionTranslations';

test('RETENTION_TRANSLATIONS defines all keys non-empty for all 16 languages', () => {
  const enKeys = Object.keys(RETENTION_TRANSLATIONS.en) as Array<keyof typeof RETENTION_TRANSLATIONS.en>;
  assert.ok(enKeys.length >= 120);

  for (const langOpt of LANGUAGE_OPTIONS) {
    const dict = getRetentionTranslations(langOpt.code);
    assert.ok(dict, `Missing retention translations for ${langOpt.code}`);
    for (const key of enKeys) {
      assert.equal(typeof dict[key], 'string', `Missing key ${key} in ${langOpt.code}`);
      assert.ok(dict[key].trim().length > 0, `Empty key ${key} in ${langOpt.code}`);
    }
  }
});
