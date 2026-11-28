// Новый «Блокнот» сохраняет в UTF-8, старый — в Windows-1251. Русский текст в Windows-1251
// почти никогда не бывает корректным UTF-8, поэтому строгая проверка UTF-8 надёжно их различает.
export const decodeText = (bytes: Uint8Array): string => {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder('windows-1251').decode(bytes);
  }
};
