import '../konva/skia-backend';

import Konva from 'konva';
import { describe, expect, it } from 'vitest';

import { mirrorPageForRtl } from './aftersign-pdf-text';

const createPage = () => {
  const text = new Konva.Text({
    x: 5,
    width: 40,
    text: 'Label',
  });
  const group = new Konva.Group({ x: 10 });
  const page = new Konva.Layer();

  group.add(text);
  page.add(group);

  return { page, text };
};

describe('mirrorPageForRtl', () => {
  it('moves shapes to the mirrored position and right-aligns text for Arabic', () => {
    const { page, text } = createPage();

    mirrorPageForRtl(page, 100, 'ar');

    expect(text.getAbsolutePosition().x).toBe(45);
    expect(text.align()).toBe('right');
  });

  it('leaves left-to-right languages untouched', () => {
    const { page, text } = createPage();

    mirrorPageForRtl(page, 100, 'el');

    expect(text.getAbsolutePosition().x).toBe(15);
    expect(text.align()).toBe('left');
  });
});
