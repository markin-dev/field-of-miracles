export const normalizeAnswer = (raw: string): string =>
  raw.trim().replace(/\s+/g, ' ').replace(/\s*-\s*/g, '-').toUpperCase();
