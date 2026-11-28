import { describe, expect, it } from 'vitest';
import { parseStoredJson } from './parseStoredJson';

describe('parseStoredJson', () => {
  it.each([
    ['{"a":1}', { a: 1 }],
    [null, null],
    ['{испорчено', null],
  ] satisfies [string | null, unknown][])('Should parse %s', (raw, expected) => {
    expect(parseStoredJson(raw)).toEqual(expected);
  });
});
