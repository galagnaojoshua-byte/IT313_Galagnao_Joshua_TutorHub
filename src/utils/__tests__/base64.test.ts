import { base64ToBytes, stripBase64Prefix } from '../base64';

describe('base64ToBytes', () => {
  it('decodes a known string', () => {
    expect(Array.from(base64ToBytes('VHV0b3JIdWI='))).toEqual([
      84, 117, 116, 111, 114, 72, 117, 98,
    ]);
  });

  it('ignores a data URL prefix', () => {
    const bytes = base64ToBytes('data:image/png;base64,iVBORw0KGgo=');
    expect(Array.from(bytes.slice(0, 4))).toEqual([0x89, 0x50, 0x4e, 0x47]);
  });

  it('decodes binary data without losing bytes', () => {
    expect(Array.from(base64ToBytes('/9j/4AAQ'))).toEqual([
      0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10,
    ]);
  });

  it('strips the prefix only when it is a data URL', () => {
    expect(stripBase64Prefix('abc')).toBe('abc');
    expect(stripBase64Prefix('data:image/jpeg;base64,abc')).toBe('abc');
  });
});
