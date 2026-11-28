import { readStoredValue } from './readStoredValue';

type SubscribeParams = {
  key: string;
  onChange: (value: unknown) => void;
};

// Событие storage приходит только в другие окна того же сайта — так табло узнаёт об изменениях пульта
export const subscribeStoredValue = ({ key, onChange }: SubscribeParams): (() => void) => {
  const handleStorage = (event: StorageEvent): void => {
    // key === null — хранилище очистили целиком
    if (event.key === key || event.key === null) {
      onChange(readStoredValue(key));
    }
  };

  window.addEventListener('storage', handleStorage);

  return (): void => window.removeEventListener('storage', handleStorage);
};
