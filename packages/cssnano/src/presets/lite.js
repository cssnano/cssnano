import { definePreset } from './configurePlugins.js';
import { litePluginEntries } from './litePlugins.js';

/** @import {NamedPreset} from './presetEntries.js' */
/** @import {LitePluginOptions} from './litePlugins.js' */

/** @typedef {import('./configurePlugins.js').PresetOptions<LitePluginOptions>} PresetOptions */

/**
 * Removes comments and empty rules and normalises whitespace, leaving selectors
 * and at-rule parameters as written.
 * @see https://cssnano.github.io/cssnano/docs/presets/
 * @type {NamedPreset<'lite', LitePluginOptions>}
 */
const litePreset = definePreset('lite', litePluginEntries);

export { litePreset as default, litePreset as 'module.exports' };
