import type { Sector } from './types';

const points = (value: number): Sector => ({ kind: 'points', value });

// По часовой стрелке. Специальные разнесены: между любыми двумя — хотя бы один сектор очков (спека 004, FR-2).
// «Поздравления» нет — 17 секторов (спека 006, FR-17)
export const WHEEL_SECTORS: Sector[] = [
  points(500),
  { kind: 'bankrupt' },
  points(250),
  points(750),
  { kind: 'plus' },
  points(300),
  points(1000),
  { kind: 'prize' },
  points(200),
  points(600),
  { kind: 'zero' },
  points(350),
  points(450),
  { kind: 'double' },
  points(100),
  { kind: 'snowball' },
  points(400),
];
