import type { RoundRandom } from '@/game/types';

// Случайность генерирует пульт и передаёт в действии — правила игры её не создают (docs/architecture.md)
export const createRoundRandom = (): RoundRandom => ({ questionRoll: Math.random(), teamRoll: Math.random() });
