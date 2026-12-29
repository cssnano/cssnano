import zeroUnits from '../data/zeroUnits.json' with { type: 'json' };

/*
 * The functions in which a zero can lose its unit, by lowercased name without a
 * vendor prefix. The data follows their grammars, and any other function keeps
 * its units. The names taken away are those where browsers or the meaning of
 * `0%` differ from the grammar. `zeroUnitPositions.js` has the functions where
 * it depends on the argument.
 */

export const dropsZeroLengthIn = new Set(
  zeroUnits.dropsZeroLengthIn
).difference(
  new Set([
    // Its fallback goes where a size does, such as `width`.
    'anchor-size',
    // Chromium's timeline insets keep their units.
    'view',
  ])
);

export const dropsZeroPercentIn = new Set(zeroUnits.dropsZeroPercentIn)
  // WebKit's old -webkit-gradient(), which webref does not define, reads a bare
  // number as a position.
  .union(new Set(['gradient', 'color-stop']))
  // Browsers take a percentage for every radius and position.
  .union(new Set(['circle', 'ellipse']))
  // A percentage computes to the number it stands for.
  .union(
    new Set([
      'scale',
      'scalex',
      'scaley',
      'scalez',
      'scale3d',
      'brightness',
      'contrast',
      'grayscale',
      'invert',
      'opacity',
      'saturate',
      'sepia',
    ])
  )
  .difference(
    new Set([
      'anchor-size',
      'view',
      // The rect() of `clip` takes lengths only.
      'rect',
      // A percentage of an indefinite size behaves as auto, while 0 is a length.
      'fit-content',
      'minmax',
      'stretch',
    ])
  );
