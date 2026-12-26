import cssnanoUtils from '#utils';
import addToCache from './cache.js';
import {
  atRuleNameToken,
  collectOpaqueIdents,
  encodedIdent,
  takesKeptName,
  TokenType,
} from './value.js';
import {
  editDeclaration,
  readDeclaration,
  writeChanged,
} from './declarations.js';
import { resolveAtRule, resolveProperty } from './slots.js';
import {
  atRuleAt,
  preludeListOf,
  preludeTextOf,
} from '../../../ir/declaredText.js';
import {
  AT_RULE_BLOCK,
  AT_RULE_STATEMENT,
  DECLARATION,
} from '../../../ir/blockRecord.js';
import { writePrelude } from '../../../ir/rawEdits.js';

/** @import {ArenaIndex} from '../../../ir/blockRecord.js' */
/** @import {BlockRecords} from '../../../ir/blockRecords.js' */
/** @import {RunContext} from '../../../run/runContext.js' */
/** @import {ValueBuffer} from '../../../values/valueBuffer.js' */
/** @import {CustomPropertyNames, ReadDeclaration} from './declarations.js' */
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
 * Rename nothing when a new name would match a definition or reference that
 * keeps its own.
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
     * @param {CustomPropertyNames} custom
     */
    transform(records, context, custom) {
      const { tokenLists } = context;
      const defined = new Set(atRules.map((entry) => entry.name));
      const opaque = new Set(quotedNames);
      for (const name of custom.idents) opaque.add(name);
      if (stringNames) {
        for (const name of custom.strings) opaque.add(name);
      }
      const reads = references.map(({ index, functionProperty }) => ({
        functionProperty,
        declaration: readDeclaration(index, records, tokenLists),
      }));
      for (const {
        declaration: { tokens },
      } of reads) {
        collectOpaqueIdents(tokens, opaque);
        if (stringNames) {
          for (const token of tokens) {
            if (token[0] === TokenType.String) opaque.add(token[4].value);
          }
        }
      }
      const referenced = new Set();
      const seen = new Set(defined);
      for (const name of opaque) seen.add(name);
      /** @type {{declaration: ReadDeclaration, buffer: ValueBuffer | undefined}[]} */
      const rewrites = [];
      for (const { declaration, functionProperty } of reads) {
        const buffer = editDeclaration(
          declaration,
          (token, position) => {
            if (token[0] !== TokenType.Ident) return;
            if (position !== (functionProperty ? 'argument' : 'bare')) return;
            const name = token[4].value;
            seen.add(name);
            if (!defined.has(name) || opaque.has(name)) return;
            referenced.add(name);
            return encodedIdent(cache.get(name));
          },
          functionProperty ? functions : undefined
        );
        rewrites.push({ declaration, buffer });
      }
      if (!takesKeptName(referenced, cache, seen)) {
        for (const { declaration, buffer } of rewrites) {
          writeChanged(records, context, declaration, buffer);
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
