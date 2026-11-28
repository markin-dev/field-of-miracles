import { describe, expect, it } from 'vitest';
import { decodeText } from './decodeText';

// «Ёлка\nёлка» в Windows-1251
const WINDOWS_1251_BYTES = new Uint8Array([0xa8, 0xeb, 0xea, 0xe0, 0x0a, 0xb8, 0xeb, 0xea, 0xe0]);

describe('decodeText', () => {
  it('Should decode UTF-8', () => {
    expect(decodeText(new TextEncoder().encode('Ёлка\nёлка'))).toBe('Ёлка\nёлка');
  });

  it('Should decode UTF-8 with byte order mark', () => {
    expect(decodeText(new Uint8Array([0xef, 0xbb, 0xbf, ...new TextEncoder().encode('Ёлка')]))).toBe('Ёлка');
  });

  it('Should decode Windows-1251', () => {
    expect(decodeText(WINDOWS_1251_BYTES)).toBe('Ёлка\nёлка');
  });
});
