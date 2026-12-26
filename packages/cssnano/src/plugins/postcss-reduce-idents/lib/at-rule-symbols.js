import cssnanoUtils from '#utils';
import addToCache from './cache.js';
import {
  atRuleNameToken,
  collectOpaqueIdents,
  encodedIdent,
  tokenEdits,
  TokenType,
} from './value.js';
import { resolveAtRule, resolveProperty } from './slots.js';
import {
  atRuleAt,
  declaredValue,
  declaredValueTokens,
  preludeListOf,
  preludeTextOf,
} from '../../../ir/declaredText.js';
import {
  AT_RULE_BLOCK,
  AT_RULE_STATEMENT,
  DECLARATION,
} from '../../../ir/blockRecord.js';
import { writePrelude } from '../../../ir/rawEdits.js';
import { writeValue } from '../../../ir/valueEdits.js';
import { ValueBuffer } from '../../../values/valueBuffer.js';

/** @import {ArenaIndex} from '../../../ir/blockRecord.js' */
/** @import {BlockRecords} from '../../../ir/blockRecords.js' */
/** @import {RunContext} from '../../../run/runContext.js' */
/** @typedef {import('@csstools/css-tokenizer').CSSToken} CSSToken */

/**
 * Name the slots of an at-rule-defined name: where it is defined, what
 * references it, which keywords are not names, and whether a string can spell
 * a name.
 *
 * @typedef {{
 *   atRule: string,
 *   reserved: Set<string>,
 *   properties: Set<string>,
 *   functionProperties?: Set<string>,
 *   functions?: Map<string, number[]>,
 *   descriptors?: Set<string>,
 *   stringNames?: boolean,
 * }} AtRuleSymbols
 */

/**
 * Rename the names an at-rule defines and declaration values reference,
 * such as `@keyframes` names. Rename only when definition and reference
 * occur in the same document; names are case-sensitive custom identifiers.
 * Rename nothing when a new name would match a definition that keeps its own.
 * A name that is quoted anywhere is never renamed.
 *
 * @param {AtRuleSymbols} slots
 * @param {(value: string, index: number) => string} encoder
 */
export default function atRuleReducer(
  {
    atRule,
    reserved,
    properties,
    functionProperties,
    functions,
    descriptors,
    stringNames = false,
  },
  encoder
) {
  const cache = new Map();
  /** @type {{name: string, rule: ArenaIndex}[]} */
  let atRules = [];
  /** @type {Set<string>} */
  let quotedNames = new Set();
  /** @type {{index: ArenaIndex, property: string, functionProperty: boolean}[]} */
  let references = [];

  return {
    /**
     * @param {ArenaIndex} index
     * @param {BlockRecords} records
     * @param {RunContext} context
     */
    collect(index, records, context) {
      const entry = records.entry(index);
      if (entry.kind === AT_RULE_BLOCK || entry.kind === AT_RULE_STATEMENT) {
        if (resolveAtRule(entry.name) === atRule) {
          const token = atRuleNameToken(
            preludeListOf(context.tokenLists, entry)
          );
          if (token === undefined) return;
          const name = token[4].value;
          if (token[0] === TokenType.String) {
            quotedNames.add(name);
            atRules.push({ name, rule: index });
          } else if (!reserved.has(cssnanoUtils.asciiLowerCase(name))) {
            addToCache(name, encoder, cache);
            atRules.push({ name, rule: index });
          }
        }
        return;
      }
      if (entry.kind !== DECLARATION) return;
      const property = resolveProperty(entry.prop);
      const functionProperty = functionProperties?.has(property) ?? false;
      const parent = /** @type {ArenaIndex} */ (records.links.parentOf(index));
      const parentEntry = records.entry(parent);
      if (
        properties.has(property) ||
        functionProperty ||
        ((parentEntry.kind === AT_RULE_BLOCK ||
          parentEntry.kind === AT_RULE_STATEMENT) &&
          resolveAtRule(parentEntry.name) === atRule &&
          descriptors?.has(entry.prop.toLowerCase()))
      ) {
        references.push({ index, property, functionProperty });
      }
    },
    /**
     * @param {BlockRecords} records
     * @param {RunContext} context
     */
    transform(records, context) {
      const { tokenLists } = context;
      const defined = new Set(atRules.map((entry) => entry.name));
      const opaque = new Set(quotedNames);
      /** @type {Map<ArenaIndex, readonly CSSToken[]>} */
      const parsedValues = new Map();
      /** @type {Map<ArenaIndex, string>} */
      const values = new Map();
      for (const { index } of references) {
        const record =
          /** @type {import('../../../ir/declarationRecord.js').DeclarationRecord} */ (
            records.entry(index)
          );
        const value = declaredValue(tokenLists, record);
        const parsedTokens = declaredValueTokens(tokenLists, record, value);
        values.set(index, value);
        parsedValues.set(index, parsedTokens);
        collectOpaqueIdents(value, opaque, parsedTokens);
        if (stringNames) {
          for (const token of parsedTokens) {
            if (token[0] === TokenType.String) opaque.add(token[4].value);
          }
        }
      }
      const referenced = new Set();
      /** @type {{index: ArenaIndex, value: string, buffer: ValueBuffer}[]} */
      const rewrites = [];
      for (const { index, functionProperty } of references) {
        const parsedTokens = /** @type {readonly CSSToken[]} */ (
          parsedValues.get(index)
        );
        const value = /** @type {string} */ (values.get(index));
        const edits = tokenEdits(
          parsedTokens,
          (token, position) => {
            if (token[0] !== TokenType.Ident) return;
            if (position !== (functionProperty ? 'argument' : 'bare')) return;
            const name = token[4].value;
            if (!defined.has(name) || opaque.has(name)) return;
            referenced.add(name);
            return encodedIdent(cache.get(name));
          },
          functionProperty ? functions : undefined
        );
        if (edits.length === 0) continue;
        const buffer = new ValueBuffer(value, undefined, parsedTokens);
        buffer.replaceRanges(edits);
        rewrites.push({ index, value, buffer });
      }
      const newNames = new Set(
        Array.from(referenced, (name) => cache.get(name))
      );
      const collides = atRules.some(
        ({ name }) => !referenced.has(name) && newNames.has(name)
      );
      if (!collides) {
        for (const { index, value, buffer } of rewrites) {
          // Keep the raw of a value that renaming left as it was.
          if (buffer.text() !== value) {
            writeValue(records, context, index, buffer.tokens());
          }
        }
        for (const { name, rule } of atRules) {
          const encoded = cache.get(name);
          const entry = atRuleAt(records, rule);
          if (
            referenced.has(name) &&
            encoded !== preludeTextOf(tokenLists, entry)
          ) {
            writePrelude(context, entry, [encodedIdent(encoded)]);
          }
        }
      }
      atRules = [];
      quotedNames = new Set();
      references = [];
    },
  };
}
