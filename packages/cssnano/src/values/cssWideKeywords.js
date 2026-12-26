import data from './data/cssWideKeywords.json' with { type: 'json' };

/** The keywords every property accepts, which no custom identifier can be. */
export const cssWideKeywords = new Set(data.keywords);
