import cssnanoUtils from '#utils';
import { isCssWideKeyword } from '../isCssWideKeyword.js';
import { cssWideKeywords } from '../../../values/cssWideKeywords.js';
import isCustomProp from '../isCustomProp.js';
import { splitValue } from '../valueComponents.js';
import { withoutVendorPrefix } from '../../../ir/vendorPrefix.js';
import { decodedPropertyName } from './importanceLanes.js';
import { componentPairText } from '../writeComponents.js';
import shorthandData from '../data/shorthandIdentities.json' with { type: 'json' };

const { asciiLowerCase, trimCSSWhitespace } = cssnanoUtils;

/** @import {DeclarationItem} from '../blockDeclarations.js'; */

/**
 * @typedef {{
 *   shorthand: string,
 *   slots: Map<string, number>,
 *   allProps: Set<string>,
 *   symmetricForms: Set<string>,
 *   alignForms: Set<string>,
 *   justifyForms: Set<string>,
 * }} AlignmentFamilyConfig
 */

/**
 * @param {Record<string, string[]>} forms
 * @return {Map<string, Set<string>>}
 */
function formSets(forms) {
  return new Map(
    Object.entries(forms).map(([property, values]) => [
      property,
      new Set(values),
    ])
  );
}

export const shorthandForms = formSets(shorthandData.alignment);
const longhandForms = formSets(shorthandData.alignmentLonghands);

/**
 * @param {string} shorthand
 * @param {string} align
 * @param {string} justify
 * @return {AlignmentFamilyConfig}
 */
function createFamily(shorthand, align, justify) {
  return {
    shorthand,
    slots: new Map([
      [align, 0],
      [justify, 1],
    ]),
    allProps: new Set([shorthand, align, justify]),
    symmetricForms: /** @type {Set<string>} */ (shorthandForms.get(shorthand)),
    alignForms: /** @type {Set<string>} */ (longhandForms.get(align)),
    justifyForms: /** @type {Set<string>} */ (longhandForms.get(justify)),
  };
}

/** @type {Record<string, AlignmentFamilyConfig>} */
export const alignmentFamilies = {
  'place-content': createFamily(
    'place-content',
    'align-content',
    'justify-content'
  ),
  'place-items': createFamily('place-items', 'align-items', 'justify-items'),
  'place-self': createFamily('place-self', 'align-self', 'justify-self'),
};

/** @type {Map<string, AlignmentFamilyConfig>} */
export const alignmentProperties = new Map();
for (const family of Object.values(alignmentFamilies)) {
  for (const prop of family.allProps) {
    alignmentProperties.set(prop, family);
  }
}

/**
 * Whether a value holds a CSS whitespace or a backslash, so its components
 * need the token split rather than the raw text.
 *
 * @param {string} text
 * @return {boolean}
 */
function needsTokenSplit(text) {
  for (let index = 0; index < text.length; index++) {
    const code = text.charCodeAt(index);
    if (code === 92 || cssnanoUtils.isCSSWhitespace(code)) return true;
  }
  return false;
}

/**
 * @param {import('../valueComponents.js').Component[]} components
 * @return {string} the components as written, one space apart
 */
function rawText(components) {
  return components.map((c) => c.raw).join(' ');
}

/**
 * Parses a 1- or 2-value alignment shorthand value into its component slots.
 * Returns null if the value is invalid or malformed per CSS Box Alignment 3.
 *
 * @param {AlignmentFamilyConfig} family
 * @param {DeclarationItem} decl
 * @return {[string, string] | null}
 */
function parseAlignmentShorthand(family, decl) {
  const trimmed = trimCSSWhitespace(decl.value);
  const lower = asciiLowerCase(trimmed);
  // A set member has one ASCII space between its words, so the trimmed text
  // is the joined raw components that the token path below would return.
  if (cssWideKeywords.has(lower) || family.symmetricForms.has(lower)) {
    return [trimmed, trimmed];
  }

  const parsed = splitValue(decl.value, undefined, decl.tokens);
  if (!parsed || parsed.length !== 1) return null;
  const components = parsed[0].components;
  if (components.length < 1 || components.length > 4) return null;

  if (components.length <= 2) {
    const fullRaw = rawText(components);
    const fullNorm = asciiLowerCase(fullRaw);
    if (cssWideKeywords.has(fullNorm) || family.symmetricForms.has(fullNorm)) {
      return [fullRaw, fullRaw];
    }
  }

  // With first|last baseline as the only order, at most one split is valid.
  for (let split = 1; split < components.length; split++) {
    const firstStr = rawText(components.slice(0, split));
    const secondStr = rawText(components.slice(split));
    if (
      family.alignForms.has(asciiLowerCase(firstStr)) &&
      family.justifyForms.has(asciiLowerCase(secondStr))
    ) {
      return [firstStr, secondStr];
    }
  }
  return null;
}

/**
 * Parses the value of one alignment declaration into its [align, justify]
 * slots, `null` in the slot a longhand leaves untouched. Returns `null` when
 * the browser would ignore the declaration, so callers need not validate
 * separately. CSS-wide keywords and substitutions are taken as written.
 *
 * @param {AlignmentFamilyConfig} family
 * @param {DeclarationItem} decl
 * @return {[string | null, string | null] | null}
 */
export function parseAlignmentDeclaration(family, decl) {
  const value = trimCSSWhitespace(decl.value ?? '');
  if (!value) return null;
  const prop = asciiLowerCase(decl.prop);
  if (prop === family.shorthand) {
    return parseAlignmentShorthand(family, decl);
  }
  const slot = family.slots.get(prop);
  if (slot === undefined) return null;

  let normalized = value;
  if (!isCssWideKeyword(value) && !isCustomProp(decl)) {
    if (needsTokenSplit(value)) {
      const parsed = splitValue(decl.value, undefined, decl.tokens);
      if (!parsed || parsed.length !== 1) return null;
      const components = parsed[0].components;
      if (components.length > 2) return null;
      normalized = rawText(components);
    }
    const forms = slot === 0 ? family.alignForms : family.justifyForms;
    if (!forms.has(asciiLowerCase(normalized))) return null;
  }
  return slot === 0 ? [normalized, null] : [null, normalized];
}

/* Keywords every engine with place-* has long parsed. Any other keyword may
 * be new to some target: a place-* shorthand is dropped whole for one unknown
 * keyword, whereas separate longhands lose only the axis that uses it. Listing
 * the safe ones keeps a keyword added to the grammar from merging unreviewed. */
export const widelySupported = new Set([
  'normal',
  'stretch',
  'center',
  'start',
  'end',
  'flex-start',
  'flex-end',
  'self-start',
  'self-end',
  'space-between',
  'space-around',
  'space-evenly',
  'baseline',
  'first',
  'auto',
]);

/**
 * The keywords of a value that a target may not support. `safe normal` and
 * `unsafe normal` are recent additions to <overflow-position>, so each pair
 * counts as a feature of its own.
 *
 * @param {string} value - a parsed alignment value, components joined by one space
 * @return {Set<string>}
 */
function supportFeatures(value) {
  const keywords = asciiLowerCase(value).split(' ');
  /** @type {Set<string>} */
  const features = new Set();
  for (const [index, keyword] of keywords.entries()) {
    if (cssWideKeywords.has(keyword) || widelySupported.has(keyword)) {
      continue;
    }
    features.add(keyword);
    if (keywords[index + 1] === 'normal') features.add(`${keyword} normal`);
  }
  return features;
}

/**
 * Whether one shorthand can replace the declarations without changing what
 * an engine lacking a keyword drops. That engine ignores every declaration
 * using the keyword, so all replaced declarations must need the same ones;
 * this includes a keyword on a shorthand axis a later longhand overrides.
 *
 * @param {string[]} values - each merged declaration's parsed value
 * @return {boolean}
 */
export function sharesKeywordSupport(values) {
  const [first, ...rest] = values.map(supportFeatures);
  return rest.every((features) => !features.symmetricDifference(first).size);
}

/**
 * Normalizes two alignment slot values into an emitted shorthand string.
 * Collapses to single value if identical and permitted by symmetricForms or global keywords.
 *
 * @param {AlignmentFamilyConfig} family
 * @param {[string, string]} values
 * @return {string}
 */
export function normalizeAlignment(family, [val0, val1]) {
  const v0 = asciiLowerCase(val0);
  const v1 = asciiLowerCase(val1);
  if (v0 === v1 && (family.symmetricForms.has(v0) || cssWideKeywords.has(v0))) {
    return val0;
  }
  return componentPairText(val0, val1);
}

/**
 * Prefixed aliases such as -webkit-justify-content and escaped spellings
 * share the cascade with the property they name, so the alignment reducer
 * must see them. It cannot parse an alias, so any alias leaves the whole
 * family unmerged in that run, which keeps the cascade intact.
 *
 * @param {string} prop - lowercased property name
 * @return {AlignmentFamilyConfig | undefined}
 */
export function alignmentFamilyOf(prop) {
  const escaped = prop.includes('\\');
  if (!escaped && !prop.startsWith('-')) return alignmentProperties.get(prop);
  if (prop.startsWith('--')) return undefined;
  const name = escaped ? decodedPropertyName(prop) : prop;
  return name === undefined
    ? undefined
    : alignmentProperties.get(withoutVendorPrefix(name));
}
