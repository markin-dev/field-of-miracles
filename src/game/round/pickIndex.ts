// roll — число 0…1 от пульта; min — на случай roll = 1
export const pickIndex = ({ roll, length }: { roll: number; length: number }): number =>
  Math.min(length - 1, Math.max(0, Math.floor(roll * length)));
