export const parseStoredJson = (raw: string | null): unknown => {
  if (raw === null) {
    return null;
  }

  try {
    return JSON.parse(raw);
  } catch {
    // Испорченное значение — как будто ничего не сохранено
    return null;
  }
};
