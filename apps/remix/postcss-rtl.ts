import type { Plugin, Rule } from 'postcss';
import postcssRtlcss from 'postcss-rtlcss';

/**
 * Aftersign: mirrors the stylesheet for right-to-left languages, so components keep using
 * physical utilities such as `pl-4` or `left-0` exactly as upstream writes them.
 *
 * `:where()` adds no specificity, which keeps the cascade between utilities untouched.
 */
const RTL_PREFIX = ':where([dir="rtl"])';

const HORIZONTAL_OFFSET_VARIABLES = ['--tw-translate-x', '--tw-enter-translate-x', '--tw-exit-translate-x'];

const isInsideKeyframes = (rule: Rule) =>
  rule.parent?.type === 'atrule' && 'name' in rule.parent && String(rule.parent.name).endsWith('keyframes');

/**
 * Tailwind moves elements through CSS variables, which rtlcss leaves alone. Without this an
 * element centred with `left-1/2 -translate-x-1/2` ends up off centre once `left` is mirrored.
 */
const mirrorTranslateVariables = (): Plugin => ({
  postcssPlugin: 'aftersign-mirror-translate-variables',
  OnceExit: (root) => {
    root.walkRules((rule) => {
      // Popover sides are physical in both directions, so their entry offsets stay as they are.
      const isPhysicalSide = rule.selector.includes('[data-side=');

      if (isInsideKeyframes(rule) || isPhysicalSide || rule.selector.startsWith(RTL_PREFIX)) {
        return;
      }

      const mirrored = rule.clone({
        nodes: [],
        selectors: rule.selectors.map((selector) => `${RTL_PREFIX} ${selector}`),
      });

      rule.each((node) => {
        const isHorizontalOffset = node.type === 'decl' && HORIZONTAL_OFFSET_VARIABLES.includes(node.prop);

        // Radix reports swipe distances in physical pixels.
        const isMirrored = isHorizontalOffset && !/^0(px)?$/.test(node.value) && !node.value.includes('--radix-');

        if (isMirrored) {
          mirrored.append(node.clone({ value: `calc(${node.value} * -1)` }));
        }
      });

      if (mirrored.nodes.length > 0) {
        rule.after(mirrored);
      }
    });
  },
});

export const rtlPlugins = [
  postcssRtlcss({
    ltrPrefix: ':where([dir="ltr"])',
    rtlPrefix: RTL_PREFIX,
    bothPrefix: ':where([dir])',
  }),
  mirrorTranslateVariables(),
];
