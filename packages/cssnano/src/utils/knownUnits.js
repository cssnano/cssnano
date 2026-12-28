import lengthUnits from './lengthUnits.js';

/* The CSS units whose spelling may be lowercased. */
const knownUnits = new Set([
  ...lengthUnits,
  // Angles
  'deg',
  'grad',
  'rad',
  'turn',
  // Times
  's',
  'ms',
  // Frequencies
  'hz',
  'khz',
  // Resolutions
  'dpcm',
  'dpi',
  'dppx',
  'x',
  // Flexible lengths
  'fr',
]);

export default knownUnits;
