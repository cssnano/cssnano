import { TokenType } from './value.js';
import { readDeclaration } from './declarations.js';
import { atRuleAt, preludeListOf } from '../../../ir/declaredText.js';
import { isRecordAttached } from '../../../run/symbolLists.js';
import { AT_RULE_BLOCK } from '../../../ir/blockRecord.js';

/** @import {ArenaIndex} from '../../../ir/blockRecord.js' */
/** @import {BlockRecords} from '../../../ir/blockRecords.js' */
/** @import {DeclarationRecord} from '../../../ir/declarationRecord.js' */
/** @import {RunContext} from '../../../run/runContext.js' */
/** @import {CustomPropertyNames} from './declarations.js' */
/** @typedef {import('@csstools/css-tokenizer').CSSToken} CSSToken */

/**
 * Whether a declaration holds a value that var() or a custom function call
 * substitutes: a custom property, the initial value `@property` gives one, or
 * the `result` of `@function`, which is no property elsewhere.
 *
 * @param {ArenaIndex} index
 * @param {BlockRecords} records
 * @return {boolean}
 */
function isSubstitutedValue(index, records) {
  const { prop } = /** @type {DeclarationRecord} */ (records.entry(index));
  if (prop.startsWith('--')) return true;
  const descriptor = prop.toLowerCase();
  if (descriptor === 'result') return true;
  if (descriptor !== 'initial-value') return false;
  const container = records.enclosingContainer(index);
  return (
    container?.kind === AT_RULE_BLOCK &&
    container.name.toLowerCase() === 'property'
  );
}

/**
 * @param {readonly CSSToken[]} tokens
 * @param {CustomPropertyNames} names
 */
function addSpelledNames(tokens, names) {
  for (const token of tokens) {
    if (token[0] === TokenType.Ident) names.idents.add(token[4].value);
    else if (token[0] === TokenType.String) names.strings.add(token[4].value);
  }
}

/**
 * @param {readonly ArenaIndex[]} declarations
 * @param {readonly ArenaIndex[]} parameterRules the `@function`, `@mixin` and
 *   `@apply` rules, whose preludes hold parameter defaults and arguments
 * @param {BlockRecords} records
 * @param {RunContext} context
 * @return {CustomPropertyNames}
 */
export function collectCustomPropertyNames(
  declarations,
  parameterRules,
  records,
  context
) {
  const { tokenLists } = context;
  const names = { idents: new Set(), strings: new Set() };
  for (const index of declarations) {
    if (!isRecordAttached(records, index)) continue;
    if (!isSubstitutedValue(index, records)) continue;
    addSpelledNames(readDeclaration(index, records, tokenLists).tokens, names);
  }
  for (const index of parameterRules) {
    if (!isRecordAttached(records, index)) continue;
    addSpelledNames(preludeListOf(tokenLists, atRuleAt(records, index)), names);
  }
  return names;
}
