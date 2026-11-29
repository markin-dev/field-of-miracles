export type ScatterPoint = {
  x: number;
  y: number;
  size: number;
  // Сдвиг анимации: чтобы снежинки и звёзды не двигались в такт
  phase: number;
};

type ScatterParams = {
  count: number;
  seed: number;
};

// Генератор Парка — Миллера: целые числа, равномерно и без накопления ошибок дробей
const MODULUS = 2147483647;
const MULTIPLIER = 48271;

// Украшения стоят на одних и тех же местах при каждой загрузке — поэтому сид, а не случайность (specs/010-new-year-look/plan.md)
export const scatter = ({ count, seed }: ScatterParams): ScatterPoint[] => {
  const generator = { value: (Math.abs(Math.floor(seed)) % (MODULUS - 1)) + 1 };

  const roll = (): number => {
    generator.value = (generator.value * MULTIPLIER) % MODULUS;

    return generator.value / MODULUS;
  };

  return Array.from({ length: count }, () => ({ x: roll(), y: roll(), size: roll(), phase: roll() }));
};
