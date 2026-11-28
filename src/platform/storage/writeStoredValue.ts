export const writeStoredValue = ({ key, value }: { key: string; value: unknown }): void => {
  localStorage.setItem(key, JSON.stringify(value));
};
