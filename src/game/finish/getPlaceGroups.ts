import type { Standing } from './getStandings';

export type PlaceGroup = {
  place: number;
  standings: Standing[];
};

type RevealParams = {
  // Индекс группы сверху: 0 — первое место
  groupIndex: number;
  groupCount: number;
  revealedPlaceCount: number;
};

// Команды одного места — одна группа: на табло они открываются вместе (спека 008, FR-4). Сверху вниз
export const getPlaceGroups = (standings: Standing[]): PlaceGroup[] =>
  [...new Set(standings.map(({ place }) => place))].map((place) => ({
    place,
    standings: standings.filter((standing) => standing.place === place),
  }));

// Места открываются снизу вверх: открыто revealedPlaceCount последних групп
export const isPlaceRevealed = ({ groupIndex, groupCount, revealedPlaceCount }: RevealParams): boolean =>
  groupIndex >= groupCount - revealedPlaceCount;
