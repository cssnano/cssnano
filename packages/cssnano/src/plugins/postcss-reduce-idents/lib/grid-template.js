import addToCache from './cache.js';
import {
  TokenType,
  collectOpaqueIdents,
  encodedIdent,
  takesKeptName,
  walkTokens,
} from './value.js';
import {
  editDeclaration,
  readDeclaration,
  writeChanged,
} from './declarations.js';
import { cssWideKeywords } from '../../../values/cssWideKeywords.js';
import { grid, resolveProperty } from './slots.js';
import { DECLARATION } from '../../../ir/blockRecord.js';
import { whitespace } from '../../../values/punctuationTokens.js';
import { stringToken } from '../../../values/tokenConstructors.js';

/** @import {ArenaIndex} from '../../../ir/blockRecord.js' */
/** @import {BlockRecords} from '../../../ir/blockRecords.js' */
/** @import {RunContext} from '../../../run/runContext.js' */
/** @import {ValueBuffer} from '../../../values/valueBuffer.js' */
/** @import {CustomPropertyNames, ReadDeclaration} from './declarations.js' */
/** @typedef {import('@csstools/css-tokenizer').CSSToken} CSSToken */

const RESERVED = new Set([...cssWideKeywords, ...grid.reservedKeywords]);

// Treat an <area>-start/<area>-end line reference as a reference to its
// area (CSS Grid 2 §8.3).
const IMPLICIT_LINE_SUFFIXES = ['-start', '-end'];

/**
 * The area whose implicit start or end line a name spells, if it has the form.
 * @param {string} name
 * @return {string | undefined}
 */
function implicitAreaName(name) {
  const suffix = IMPLICIT_LINE_SUFFIXES.find((implicit) =>
    name.endsWith(implicit)
  );
  return suffix === undefined ? undefined : name.slice(0, -suffix.length);
}

/**
 * An explicit <area>-start or <area>-end line shares its name with that area's
 * implicit lines. Where the area exists or a placement names it, renaming
 * either alone would split them, so keep both.
 * @param {Set<string>} lineNames
 * @param {Set<string>} areas
 * @param {Set<string>} placed names that placements spell
 * @param {Set<string>} opaque
 */
function keepSharedLines(lineNames, areas, placed, opaque) {
  for (const name of lineNames) {
    const area = implicitAreaName(name);
    if (area === undefined) continue;
    if (!areas.has(area) && !placed.has(area) && !opaque.has(area)) continue;
    opaque.add(area);
    for (const suffix of IMPLICIT_LINE_SUFFIXES) opaque.add(area + suffix);
  }
}

/**
 * A kept <area>-start or <area>-end line belongs to an area of that name, so
 * renaming must not take the area's name either.
 * @param {Set<string>} seen
 * @param {Set<string>} renamed
 */
function addImplicitAreas(seen, renamed) {
  const areas = [];
  for (const name of seen) {
    const area = renamed.has(name) ? undefined : implicitAreaName(name);
    if (area !== undefined) areas.push(area);
  }
  for (const area of areas) seen.add(area);
}

/**
 * Split a decoded CSS string on whitespace.
 * @param {string} value
 * @return {string[]}
 */
function stringWords(value) {
  return value.split(/[ \t\n\f\r]+/v).filter(Boolean);
}

/**
 * The identifier token of a name the symbol table has encoded.
 * @param {Map<string, string>} symbolTable
 * @param {string} name
 * @return {CSSToken}
 */
function encodedName(symbolTable, name) {
  return encodedIdent(/** @type {string} */ (symbolTable.get(name)));
}

/**
 * Record the named areas and bracketed line names a grid template
 * declaration defines: areas from the strings, line names from between
 * brackets. Filter out names substituted through var()/env()/attr().
 * @param {readonly CSSToken[]} parsedTokens
 * @param {(value: string, index: number) => string} encoder
 * @param {Map<string, string>} symbolTable
 * @param {Set<string>} areas
 * @param {Set<string>} lineNames
 */
function bindTemplateSymbols(
  parsedTokens,
  encoder,
  symbolTable,
  areas,
  lineNames
) {
  walkTokens(parsedTokens, (token, position) => {
    if (position === 'nested') return;
    if (token[0] === TokenType.String) {
      for (const word of stringWords(token[4].value)) {
        if (!/^\.+$/v.test(word) && !RESERVED.has(word.toLowerCase())) {
          areas.add(word);
          addToCache(word, encoder, symbolTable);
        }
      }
    } else if (
      token[0] === TokenType.Ident &&
      position === 'bracketed' &&
      !RESERVED.has(token[4].value.toLowerCase())
    ) {
      lineNames.add(token[4].value);
      addToCache(token[4].value, encoder, symbolTable);
    }
  });
}

/**
 * Rename the area and line names a document both defines and references.
 * Rename nothing when a new name would match a grid name that keeps its
 * spelling; templates are still normalized.
 *
 * @param {(value: string, index: number) => string} encoder
 */
export default function gridTemplateReducer(encoder) {
  /** @type {Map<string, string>} */
  const symbolTable = new Map();
  /** @type {ArenaIndex[]} */
  let defSites = [];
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
      if (grid.templateProperties.has(property)) {
        defSites.push(index);
      } else if (grid.referenceProperties.has(property)) {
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
      if (defSites.length === 0 && useSites.length === 0) {
        defSites = [];
        useSites = [];
        return;
      }
      /** @param {ArenaIndex} index */
      const read = (index) => readDeclaration(index, records, tokenLists);
      const templates = defSites.map(read);
      const placements = useSites.map(read);

      // Bind only names whose template definition and reference occur in
      // the same document; grid names are case-sensitive.
      const areas = new Set();
      const lineNames = new Set();
      for (const { tokens } of templates) {
        bindTemplateSymbols(tokens, encoder, symbolTable, areas, lineNames);
      }

      // Collect names spelled outside the grammar, such as var() fallbacks;
      // leave them unrenamed.
      const opaque = new Set(custom.idents);
      for (const text of custom.strings) {
        for (const word of stringWords(text)) opaque.add(word);
      }
      for (const { tokens } of templates) collectOpaqueIdents(tokens, opaque);
      const placed = new Set();
      for (const { tokens } of placements) {
        collectOpaqueIdents(tokens, opaque);
        walkTokens(tokens, (token, position) => {
          if (token[0] === TokenType.Ident && position === 'bare') {
            placed.add(token[4].value);
          }
        });
      }
      keepSharedLines(lineNames, areas, placed, opaque);

      const liveSymbols = new Set();
      /** @type {{declaration: ReadDeclaration, buffer: ValueBuffer | undefined}[]} */
      const rewrites = [];
      for (const declaration of placements) {
        const buffer = editDeclaration(declaration, (token, position) => {
          if (token[0] !== TokenType.Ident) return;
          if (position !== 'bare') return;
          const name = token[4].value;
          if (opaque.has(name)) return;
          if (areas.has(name) || lineNames.has(name)) {
            liveSymbols.add(name);
            return encodedName(symbolTable, name);
          }
          // Rename an implicit <area>-start/<area>-end line with its area.
          const area = implicitAreaName(name);
          if (area === undefined || !areas.has(area) || opaque.has(area)) {
            return undefined;
          }
          liveSymbols.add(area);
          return encodedIdent(
            /** @type {string} */ (symbolTable.get(area)) +
              name.slice(area.length)
          );
        });
        rewrites.push({ declaration, buffer });
      }

      const seen = new Set(areas);
      for (const names of [lineNames, placed, opaque]) {
        for (const name of names) seen.add(name);
      }
      addImplicitAreas(seen, liveSymbols);
      if (takesKeptName(liveSymbols, symbolTable, seen)) {
        liveSymbols.clear();
      } else {
        for (const { declaration, buffer } of rewrites) {
          writeChanged(records, context, declaration, buffer);
        }
      }

      // Rename only live names; normalize dots and whitespace.
      for (const declaration of templates) {
        const buffer = editDeclaration(declaration, (token, position) => {
          if (token[0] === TokenType.Whitespace) return whitespace();
          if (token[0] === TokenType.String) {
            const text = stringWords(token[4].value)
              .map((word) => {
                const normalized = /^\.+$/v.test(word) ? '.' : word;
                const symbol = liveSymbols.has(word)
                  ? symbolTable.get(word)
                  : undefined;
                return symbol ?? normalized;
              })
              .join(' ');
            return stringToken(serializeString(text, token[1][0]), text);
          }
          return token[0] === TokenType.Ident &&
            position === 'bracketed' &&
            liveSymbols.has(token[4].value)
            ? encodedName(symbolTable, token[4].value)
            : undefined;
        });
        writeChanged(records, context, declaration, buffer);
      }

      defSites = [];
      useSites = [];
    },
  };
}

/**
 * Serialize decoded CSS string content with its quote style.
 * @param {string} value
 * @param {string} quote
 * @return {string}
 */
function serializeString(value, quote) {
  const pieces = [quote];
  for (const character of value) {
    const codePoint = character.codePointAt(0) ?? 0;
    if (character === quote || character === '\\') {
      pieces.push(`\\${character}`);
    } else if (codePoint < 0x20 || codePoint === 0x7f) {
      pieces.push(`\\${codePoint.toString(16)} `);
    } else {
      pieces.push(character);
    }
  }
  pieces.push(quote);
  return pieces.join('');
}
