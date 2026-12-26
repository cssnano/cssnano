import { pluginCase } from './bench-case-utils.js';

export const normalizeCases = {
  // Integer-only properties, nested functions and numbers that shorten. Every
  // integer is valid, so revisions that differ on invalid ones agree here.
  'convert-values-dense': pluginCase(
    'postcss-convert-values',
    Array.from(
      { length: 1000 },
      (_, index) =>
        `.convert-${index}{z-index:${index};order:+2;margin:0px 0.50em 10.0px;` +
        `grid-template-columns:repeat(2,minmax(0px,1.0fr));` +
        `transition:opacity 0.${index}0s steps(4);` +
        `width:calc(100% - var(--gap,${index}.50px))}`
    ).join('')
  ),
  'normalize-display-values-cache-misses': pluginCase(
    'postcss-normalize-display-values',
    Array.from(
      { length: 1000 },
      (_, index) => `.display-${index}{display:inline/**/${index}*/flow-root}`
    ).join('')
  ),
  'normalize-display-values-cache-hits': pluginCase(
    'postcss-normalize-display-values',
    Array.from(
      { length: 1000 },
      (_, index) => `.display-${index}{display:inline flow-root}`
    ).join('')
  ),
  'reduce-transforms-cache-hits': pluginCase(
    'postcss-reduce-transforms',
    Array.from(
      { length: 1000 },
      (_, index) => `.transform-${index}{transform:scale(1,1)}`
    ).join('')
  ),
  'normalize-unicode-cache-misses': pluginCase(
    'postcss-normalize-unicode',
    Array.from(
      { length: 1000 },
      (_, index) =>
        `@font-face{font-family:font-${index};unicode-range:u+2b00-2bff/**/${index}*/}`
    ).join('')
  ),
  'normalize-unicode-cache-hits': pluginCase(
    'postcss-normalize-unicode',
    Array.from(
      { length: 1000 },
      (_, index) =>
        `@font-face{font-family:font-${index};unicode-range:u+2b00-2bff}`
    ).join('')
  ),
  'normalize-whitespace-nested-fallbacks': pluginCase(
    'postcss-normalize-whitespace',
    (() => {
      let inner = Array.from({ length: 20 }, (_, i) => ` ${i}px `).join(',');
      for (let d = 0; d < 50; d++) {
        inner = `fn( ${inner} , ${d}px )`;
      }
      return Array.from(
        { length: 20 },
        (_, index) => `.rule-${index}{width:var(  --x  , ${inner}  )}`
      ).join('');
    })()
  ),
};
