import { describe, expect, it } from 'vitest';
import { getStageFit, type StageFit } from './getStageFit';

type StageFitCase = {
  title: string;
  viewportWidth: number;
  viewportHeight: number;
  expected: StageFit;
};

describe('getStageFit', () => {
  it.each([
    { title: 'same size', viewportWidth: 1920, viewportHeight: 1080, expected: { scale: 1, offsetX: 0, offsetY: 0 } },
    { title: 'smaller 16:9', viewportWidth: 1280, viewportHeight: 720, expected: { scale: 1280 / 1920, offsetX: 0, offsetY: 0 } },
    { title: '4K', viewportWidth: 3840, viewportHeight: 2160, expected: { scale: 2, offsetX: 0, offsetY: 0 } },
    { title: 'wide', viewportWidth: 2560, viewportHeight: 1080, expected: { scale: 1, offsetX: 320, offsetY: 0 } },
    { title: 'square', viewportWidth: 1000, viewportHeight: 1000, expected: { scale: 1000 / 1920, offsetX: 0, offsetY: 219 } },
    { title: 'narrow', viewportWidth: 960, viewportHeight: 1080, expected: { scale: 0.5, offsetX: 0, offsetY: 270 } },
  ] satisfies StageFitCase[])('Should fit stage into $title viewport', ({ viewportWidth, viewportHeight, expected }) => {
    expect(getStageFit({ viewportWidth, viewportHeight, stageWidth: 1920, stageHeight: 1080 })).toEqual(expected);
  });
});
