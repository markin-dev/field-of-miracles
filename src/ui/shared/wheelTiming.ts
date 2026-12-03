import type { BezierCurve } from './getBezierTime';

// От нажатия до остановки — 5–7 с (спека 004, NFR-1)
export const SPIN_DURATION_MS = 6000;

// Сколько название сектора держится крупно после остановки (спека 004, FR-10)
export const RESULT_DURATION_MS = 2000;

// Быстрый разгон и долгое замедление. Одна кривая для диска (CSS) и треска (спека 009, NFR-1) — чтобы не разошлись
export const SPIN_EASING: BezierCurve = [0.12, 0.6, 0.1, 1];
