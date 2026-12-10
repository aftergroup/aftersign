import type { SVGAttributes } from 'react';

import { AFTER_A_STROKE, AFTER_A_TILE } from './branding-logo';

export type LogoProps = SVGAttributes<SVGSVGElement>;

// The Aftergroup A on its white tile.
export const BrandingLogoIcon = ({ ...props }: LogoProps) => {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 896 896" aria-label="Aftersign" role="img" {...props}>
      <path fill="#fff" d={AFTER_A_TILE} />
      <path fill="#000" d={AFTER_A_STROKE} />
    </svg>
  );
};
