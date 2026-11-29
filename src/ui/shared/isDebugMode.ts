// Админская панель — только по метке ?debug в адресе пульта; ничего не запоминается (спека 007, FR-1, Q1)
export const isDebugMode = (search: string): boolean => new URLSearchParams(search).has('debug');
