// BOM — чтобы старый «Блокнот» тоже открыл файл в UTF-8
const UTF8_BOM = '﻿';

export const downloadTextFile = ({ fileName, text }: { fileName: string; text: string }): void => {
  const url = URL.createObjectURL(new Blob([UTF8_BOM, text], { type: 'text/plain;charset=utf-8' }));
  const link = document.createElement('a');

  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
};
