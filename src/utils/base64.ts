/**
 * Converts a base64 string to bytes without extra packages.
 * `expo-image-picker` returns base64 when `base64: true` is set, and
 * `supabase.storage.upload` accepts a Uint8Array in React Native.
 */

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

const LOOKUP = (() => {
  const table = new Int16Array(256).fill(-1);
  for (let index = 0; index < ALPHABET.length; index += 1) {
    table[ALPHABET.charCodeAt(index)] = index;
  }
  // Accept URL-safe base64 too.
  table['-'.charCodeAt(0)] = 62;
  table['_'.charCodeAt(0)] = 63;
  return table;
})();

/** Removes a `data:image/...;base64,` prefix when it is present. */
export function stripBase64Prefix(base64: string): string {
  const commaIndex = base64.indexOf(',');
  if (base64.startsWith('data:') && commaIndex !== -1) {
    return base64.slice(commaIndex + 1);
  }
  return base64;
}

/** Decodes base64 into bytes. Whitespace, newlines and padding are ignored. */
export function base64ToBytes(base64: string): Uint8Array {
  const data = stripBase64Prefix(base64);
  const bytes = new Uint8Array(Math.floor((data.length * 3) / 4));
  let byteIndex = 0;
  let buffer = 0;
  let bits = 0;

  for (let index = 0; index < data.length; index += 1) {
    const code = data.charCodeAt(index);
    if (code > 255) {
      continue;
    }
    const value = LOOKUP[code];
    if (value < 0) {
      continue;
    }
    buffer = (buffer << 6) | value;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      bytes[byteIndex] = (buffer >> bits) & 0xff;
      byteIndex += 1;
    }
  }

  return byteIndex === bytes.length ? bytes : bytes.slice(0, byteIndex);
}
