// Формы для 1, 2 и 5: ['вопрос', 'вопроса', 'вопросов']
type PluralForms = [string, string, string];

export const pluralize = ({ count, forms }: { count: number; forms: PluralForms }): string => {
  const lastDigit = count % 10;
  const lastTwoDigits = count % 100;

  if (lastDigit === 1 && lastTwoDigits !== 11) {
    return forms[0];
  }

  if (lastDigit >= 2 && lastDigit <= 4 && (lastTwoDigits < 12 || lastTwoDigits > 14)) {
    return forms[1];
  }

  return forms[2];
};
