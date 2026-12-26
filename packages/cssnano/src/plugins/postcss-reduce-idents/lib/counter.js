import addToCache from './cache.js';
import {
  collectOpaqueIdents,
  encodedIdent,
  takesKeptName,
  tokenEdits,
  TokenType,
  walkTokens,
} from './value.js';
import {
  editDeclaration,
  readDeclaration,
  writeChanged,
} from './declarations.js';
import { cssWideKeywords } from '../../../values/cssWideKeywords.js';
import { counter, resolveProperty } from './slots.js';
import { DECLARATION } from '../../../ir/blockRecord.js';
import { whitespace } from '../../../values/punctuationTokens.js';

/** @import {ArenaIndex} from '../../../ir/blockRecord.js' */
/** @import {BlockRecords} from '../../../ir/blockRecords.js' */
/** @import {RunContext} from '../../../run/runContext.js' */
/** @import {ValueBuffer} from '../../../values/valueBuffer.js' */
/** @import {CustomPropertyNames, ReadDeclaration} from './declarations.js' */

/*
 * page counter (CSS Paged Media 3) and the
 * list-item counter (CSS Lists 3)
 */
const RESERVED = new Set([
  ...cssWideKeywords,
  ...counter.reservedKeywords,
  'list-item',
  'page',
]);

// reversed()` wraps the counter name it resets
const REVERSED_FUNCTIONS = new Map([['reversed', [0]]]);

/**
 * Rename the counters a document both defines and references. Rename nothing
 * when a new name would match a counter name that keeps its spelling.
 *
 * @param {(value: string, index: number) => string} encoder
 */
export default function counterReducer(encoder) {
  /** @type {Map<string, string>} */
  const symbolTable = new Map();
  /** @type {ArenaIndex[]} */
  let definitionSites = [];
  /** @type {ArenaIndex[]} */
  let useSites = [];

  return {
    /**
     * @param {ArenaIndex} index
     * @param {BlockRecords} records
     */
    collect(index, records) {
      const entry = records.entry(index);
      if (entry.kind !== DECLARATION) return;
      const property = resolveProperty(entry.prop);
      if (counter.properties.has(property)) {
        definitionSites.push(index);
      } else if (counter.functionProperties.has(property)) {
        useSites.push(index);
      }
    },
    /**
     * @param {BlockRecords} records
     * @param {RunContext} context
     * @param {CustomPropertyNames} custom
     */
    transform(records, context, custom) {
      const { tokenLists } = context;
      if (definitionSites.length === 0 || useSites.length === 0) {
        definitionSites = [];
        useSites = [];
        return;
      }
      /** @param {ArenaIndex} index */
      const read = (index) => readDeclaration(index, records, tokenLists);
      const definitions = definitionSites.map(read);
      const uses = useSites.map(read);

      // Symbol binding pass: only names defined in the document being
      // transformed rename, since counter names are case-sensitive custom
      // identifiers and the symbol table is reused across documents.
      const defined = new Set();
      for (const { tokens } of definitions) {
        walkTokens(
          tokens,
          (token, position) => {
            if (token[0] !== TokenType.Ident) return;
            if (position === 'nested') return;
            const name = token[4].value;
            if (RESERVED.has(name.toLowerCase())) return;
            defined.add(name);
            addToCache(name, encoder, symbolTable);
          },
          REVERSED_FUNCTIONS
        );
      }

      // Leave names such as var() fallbacks unrenamed
      const opaque = new Set(custom.idents);
      for (const { tokens } of definitions) collectOpaqueIdents(tokens, opaque);
      for (const { tokens } of uses) collectOpaqueIdents(tokens, opaque);

      // Rewrite references and collect live symbols. A name is spelled as the
      // encoder wrote it, so its token keeps that text. Write nothing until
      // every name is read: a new name may match one that stays.
      const liveSymbols = new Set();
      const seen = new Set(defined);
      for (const name of opaque) seen.add(name);
      /** @type {{declaration: ReadDeclaration, buffer: ValueBuffer}[]} */
      const rewrites = [];
      for (const declaration of uses) {
        const buffer = editDeclaration(
          declaration,
          (token, position) => {
            if (token[0] !== TokenType.Ident) return;
            if (position !== 'argument') return;
            const name = token[4].value;
            seen.add(name);
            if (!defined.has(name) || opaque.has(name)) return;
            liveSymbols.add(name);
            const encoded = /** @type {string} */ (symbolTable.get(name));
            return encodedIdent(encoded);
          },
          counter.functions
        );
        // Normalize whitespace between counter-function arguments only when
        // the value is rewritten; leave untouched declarations as they are.
        if (buffer === undefined || buffer.text() === declaration.value) {
          continue;
        }
        buffer.replaceRanges(
          tokenEdits(buffer.tokens(), (token) =>
            token[0] === TokenType.Whitespace ? whitespace() : undefined
          )
        );
        rewrites.push({ declaration, buffer });
      }

      if (
        liveSymbols.size > 0 &&
        !takesKeptName(liveSymbols, symbolTable, seen)
      ) {
        for (const { declaration, buffer } of rewrites) {
          writeChanged(records, context, declaration, buffer);
        }
        for (const declaration of definitions) {
          const buffer = editDeclaration(
            declaration,
            (token, position) => {
              if (token[0] !== TokenType.Ident) return;
              if (position === 'nested') return;
              const name = token[4].value;
              if (!liveSymbols.has(name)) return;
              const encoded = /** @type {string} */ (symbolTable.get(name));
              return encodedIdent(encoded);
            },
            REVERSED_FUNCTIONS
          );
          writeChanged(records, context, declaration, buffer);
        }
      }

      definitionSites = [];
      useSites = [];
    },
  };
}
