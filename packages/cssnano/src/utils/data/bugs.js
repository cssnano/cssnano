/**
 * Browser bugs cssnano works around: the browserslist entries each bug
 * affects, and where the bug is documented. Browsers older than IE 11 are
 * unsupported, so their bugs are not listed and they count as unaffected.
 */
export default {
  'media-all-ie11': {
    browsers: ['ie 11', 'ie_mob 11'],
    source:
      'https://github.com/cssnano/cssnano/commit/cd92638e14760025ab348239a3a216047a904d5c',
  },
  'ie-zero-unit-retention': {
    browsers: ['ie 11', 'ie_mob 11'],
    source: 'https://codepen.io/nex3/full/XWVqJrJ',
  },
  'unicode-range-lowercase-u': {
    browsers: [
      'edge 12',
      'edge 13',
      'edge 14',
      'edge 15',
      'ie 11',
      'ie_mob 11',
    ],
    source: 'https://caniuse.com/#search=unicode-range',
  },
};
