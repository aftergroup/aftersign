import Konva from 'konva';

import { getLanguageDirection } from '../../constants/i18n';

/**
 * Aftersign: text on the signing certificate and audit log. Inter has no Arabic or Han glyphs, so
 * the Noto families registered in `ensureFontLibrary` fill in for whatever it can't draw.
 */
export const PDF_FONT_FAMILY =
  'Inter, "Noto Sans", "Noto Sans Arabic", "Noto Sans Chinese", "Noto Sans Japanese", "Noto Sans Korean", sans-serif';

const MIRRORED_ALIGNMENT: Record<string, string> = {
  left: 'right',
  right: 'left',
};

/**
 * Flips a laid out page horizontally for right-to-left languages: every shape keeps its size and
 * vertical position and moves to the mirrored horizontal position. Languages written left to right
 * are left alone.
 */
export const mirrorPageForRtl = (page: Konva.Layer, pageWidth: number, locale: string) => {
  if (getLanguageDirection(locale) !== 'rtl') {
    return;
  }

  const shapes = page.find<Konva.Shape>((node: Konva.Node) => node instanceof Konva.Shape);
  const positions = shapes.map((shape) => shape.getAbsolutePosition().x);

  for (const group of page.find<Konva.Group>('Group')) {
    group.x(0);
  }

  for (const [index, shape] of shapes.entries()) {
    const width = shape instanceof Konva.Circle ? 0 : shape.width();

    shape.x(pageWidth - positions[index] - width);

    if (shape instanceof Konva.Text) {
      // A trailing space separates a label from its value. Drawn right to left it would end up on the
      // label's outer edge, so it is kept as free width instead.
      if (shape.text().endsWith(' ')) {
        shape.width(width);
        shape.text(shape.text().trimEnd());
      }

      shape.direction('rtl');
      shape.align(MIRRORED_ALIGNMENT[shape.align()] ?? shape.align());
    }
  }
};
