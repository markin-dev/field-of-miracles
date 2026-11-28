import type { Sector, Spin } from '@/game/types';
import { WHEEL_SECTORS } from '@/game/wheel';

type SectorColors = {
  fill: string;
  text: string;
};

const POINTS_COLORS: SectorColors[] = [
  { fill: '#c62f3a', text: '#fff7e0' },
  { fill: '#1f8a4c', text: '#fff7e0' },
  { fill: '#2453a8', text: '#fff7e0' },
];

export const getSectorLabel = (sector: Sector): string => {
  switch (sector.kind) {
    case 'points':
      return String(sector.value);
    case 'bankrupt':
      return 'БАНКРОТ';
    case 'zero':
      return 'НОЛЬ';
    case 'double':
      return '×2';
    case 'plus':
      return 'ПЛЮС';
    case 'prize':
      return 'ПРИЗ';
    case 'greeting':
      return 'ПОЗДРАВЛЕНИЕ';
    case 'snowball':
      return 'СНЕЖОК';
  }
};

export const getSpinLabel = (spin: Spin | null): string => {
  const sector = spin === null ? undefined : WHEEL_SECTORS[spin.sectorIndex];

  return sector === undefined ? '' : getSectorLabel(sector);
};

// Соседние сектора очков различаются цветом: у соседних индексов разный остаток от деления на 3
export const getSectorColors = ({ sector, index }: { sector: Sector; index: number }): SectorColors => {
  switch (sector.kind) {
    case 'points':
      return POINTS_COLORS[index % POINTS_COLORS.length];
    case 'bankrupt':
      return { fill: '#111111', text: '#ffffff' };
    case 'zero':
      return { fill: '#6b7280', text: '#ffffff' };
    case 'double':
      return { fill: '#f2c230', text: '#1a1200' };
    case 'plus':
      return { fill: '#14a3a3', text: '#ffffff' };
    case 'prize':
      return { fill: '#7b3fbf', text: '#ffffff' };
    case 'greeting':
      return { fill: '#e0569b', text: '#ffffff' };
    case 'snowball':
      return { fill: '#e8f3ff', text: '#1d3f8a' };
  }
};
