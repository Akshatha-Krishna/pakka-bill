import { describe, expect, it } from 'vitest';
import { LANGUAGES, MESSAGES, translate, type Language } from './i18n';

function placeholders(template: string): string[] {
  return Array.from(template.matchAll(/\{(\w+)\}/g))
    .map((match) => match[1])
    .sort();
}

describe('translations', () => {
  const languages = LANGUAGES.map((option) => option.code) as Language[];
  const englishKeys = Object.keys(MESSAGES.en).sort();

  it('supports English and Hindi', () => {
    expect(languages).toEqual(['en', 'hi']);
  });

  it('has every key in both languages with no extras or missing keys', () => {
    expect(Object.keys(MESSAGES.hi).sort()).toEqual(englishKeys);
    expect(englishKeys.length).toBeGreaterThan(0);
  });

  it('has a text value for every key in both languages', () => {
    const intentionalFragments = new Set([
      'detail.boughtOnPrefix',
      'detail.boughtSuffix',
    ]);
    for (const language of languages) {
      for (const key of englishKeys) {
        const value = MESSAGES[language][key as keyof typeof MESSAGES.en];
        expect(typeof value, `${language}.${key}`).toBe('string');
        if (!intentionalFragments.has(key)) {
          expect(value.trim(), `${language}.${key}`).not.toBe('');
        }
      }
      expect(
        MESSAGES[language]['detail.boughtOnPrefix'] ||
          MESSAGES[language]['detail.boughtSuffix'],
        `${language} bought-on text`,
      ).not.toBe('');
    }
  });

  it('uses the same interpolation placeholders in both languages', () => {
    for (const key of englishKeys) {
      const typedKey = key as keyof typeof MESSAGES.en;
      expect(placeholders(MESSAGES.hi[typedKey]), key).toEqual(
        placeholders(MESSAGES.en[typedKey]),
      );
    }
  });

  it('translates and interpolates values', () => {
    expect(translate('en', 'home.purchaseMany', { count: 3 })).toBe(
      '3 purchases',
    );
    expect(translate('hi', 'home.purchaseMany', { count: 3 })).toBe(
      '3 खरीद',
    );
    expect(translate('en', 'status.detail.daysLeft', { days: 12 })).toBe(
      '12 days left',
    );
  });
});
