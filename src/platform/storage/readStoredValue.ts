import { parseStoredJson } from './parseStoredJson';

export const readStoredValue = (key: string): unknown => parseStoredJson(localStorage.getItem(key));
