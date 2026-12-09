import type { SVGAttributes } from 'react';

export type LogoProps = SVGAttributes<SVGSVGElement>;

export const BrandingLogoIcon = ({ ...props }: LogoProps) => {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" aria-label="AfterSign" role="img" {...props}>
      <g fill="currentColor" stroke="currentColor">
        <path transform="translate(246.4 706.6) scale(0.4167)" d="M15 0 370 -1278H909L1260 0H895L830 -277H446L380 0ZM765 -553 651 -1041H628L512 -553Z" strokeWidth="0" />
        <path d="M232 812 C 360 760, 470 846, 590 790 S 760 742, 812 770" fill="none" strokeWidth="44" strokeLinecap="round" />
      </g>
    </svg>
  );
};
