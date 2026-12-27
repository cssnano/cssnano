/**
 * Derives the keyword groups of properties whose value is `slot1 || slot2 ||
 * ...` from the grammars of `@webref/css`. A group is a set of mutually
 * exclusive keywords. A value may list its groups in any order; the data keeps
 * them in grammar order. Kept free of I/O so that it can be unit tested.
 */
import {
  grammarsByName,
  serializeJson,
} from '../../../../../util/webref/webref.js';

/**
 * The properties whose keyword groups are generated. The grammar cannot say
 * whether order has meaning, so this list is typed by hand.
 */
const generatedProperties = [
  'font-synthesis',
  'font-variant-east-asian',
  'font-variant-ligatures',
  'font-variant-numeric',
  'grid-auto-flow',
  'hanging-punctuation',
];

/**
 * @typedef {Record<string, string[][]>} KeywordGroups
 * @typedef {Parameters<typeof grammarsByName>[0]} WebrefData
 */

/**
 * Matches a combinator, a bracket, a type reference or a word. Any other
 * character is a token of its own, so that it cannot be dropped silently.
 */
const TOKEN = /\|\||\||\[|\]|&&|<[^>]*>|[a-zA-Z][a-zA-Z0-9\-]*|\S/gv;

/**
 * @param {string} token
 * @return {boolean}
 */
const isKeyword = (token) => /^[a-zA-Z][a-zA-Z0-9\-]*$/v.test(token);

/**
 * Splits tokens at a combinator that is not nested in brackets.
 *
 * @param {string[]} tokens
 * @param {string} separator
 * @return {string[][]}
 */
function splitTop(tokens, separator) {
  /** @type {string[][]} */
  const parts = [[]];
  let depth = 0;
  for (const token of tokens) {
    if (token === '[') depth++;
    if (token === ']') depth--;
    if (depth < 0) throw new Error('Unbalanced ] in a grammar');
    if (depth === 0 && token === separator) {
      parts.push([]);
    } else {
      /** @type {string[]} */ (parts.at(-1)).push(token);
    }
  }
  if (depth !== 0) throw new Error('Unbalanced [ in a grammar');
  return parts;
}

/**
 * The inner tokens of a single bracketed group, or null when the tokens are
 * not one group.
 *
 * @param {string[]} tokens
 * @return {string[] | null}
 */
function bracketed(tokens) {
  if (tokens[0] !== '[' || tokens.at(-1) !== ']') return null;
  let depth = 0;
  for (const [index, token] of tokens.entries()) {
    if (token === '[') depth++;
    if (token === ']') depth--;
    if (depth === 0 && index < tokens.length - 1) return null;
  }
  return tokens.slice(1, -1);
}

/**
 * The keywords of `a | b | c`, each alternative a single keyword.
 *
 * @param {string[]} tokens
 * @return {string[]}
 */
function keywordAlternatives(tokens) {
  return splitTop(tokens, '|').map((part) => {
    if (part.length !== 1 || !isKeyword(part[0])) {
      throw new Error(`Expected a keyword, found ${part.join(' ')}`);
    }
    return part[0];
  });
}

/**
 * The keywords of a group written as one keyword or as `[ a | b ]`, or null
 * for any other shape.
 *
 * @param {string[]} tokens
 * @return {string[] | null}
 */
function keywordGroup(tokens) {
  if (tokens.length === 1 && isKeyword(tokens[0])) return [tokens[0]];
  const inner = bracketed(tokens);
  return inner === null ? null : keywordAlternatives(inner);
}

/**
 * @param {string[]} tokens
 * @param {Map<string, string>} grammars
 * @return {string[]}
 */
function groupOf(tokens, grammars) {
  if (tokens.length === 1 && tokens[0].startsWith('<')) {
    const name = tokens[0].slice(1, -1);
    const grammar = grammars.get(name);
    if (grammar === undefined) {
      throw new Error(`webref does not define <${name}>`);
    }
    const words = keywordGroup(tokenize(grammar));
    if (words === null) {
      throw new Error(`<${name}> is not a keyword group`);
    }
    return words;
  }
  const words = keywordGroup(tokens);
  if (words === null) {
    throw new Error(`Unsupported keyword group: ${tokens.join(' ')}`);
  }
  return words;
}

/**
 * @param {string} syntax
 * @return {string[]}
 */
function tokenize(syntax) {
  return syntax.match(TOKEN) ?? [];
}

/**
 * The keyword groups of one grammar, in grammar order. Leading keywords such
 * as `normal` or `none` stand alone and are dropped; any other shape throws.
 *
 * @param {string} syntax
 * @param {Map<string, string>} grammars As returned by `grammarsByName`.
 * @return {string[][]}
 */
export function keywordGroupsOf(syntax, grammars) {
  const tokens = tokenize(syntax);
  const alternatives = splitTop(tokens, '|');
  let sequence = tokens;
  if (alternatives.length > 1) {
    const last = /** @type {string[]} */ (alternatives.pop());
    for (const leading of alternatives) {
      if (leading.length !== 1 || !isKeyword(leading[0])) {
        throw new Error(`Unsupported leading alternative in ${syntax}`);
      }
    }
    sequence = bracketed(last) ?? [];
    if (sequence.length === 0) {
      throw new Error(`Expected a bracketed sequence in ${syntax}`);
    }
  }
  return splitTop(sequence, '||').map((tokensOfGroup) =>
    groupOf(tokensOfGroup, grammars)
  );
}

/**
 * The keyword groups of every generated property.
 *
 * @param {WebrefData} data
 * @return {KeywordGroups}
 */
export function buildKeywordGroups(data) {
  const grammars = grammarsByName(data);
  /** @type {KeywordGroups} */
  const groups = {};
  for (const property of generatedProperties) {
    const syntax = grammars.get(`'${property}'`);
    if (syntax === undefined) {
      throw new Error(`webref does not define ${property}`);
    }
    groups[property] = keywordGroupsOf(syntax, grammars);
  }
  return groups;
}

/**
 * A property with a single group has nothing to order, and a word in two
 * groups would match two slots, so either makes the data unusable.
 *
 * @param {KeywordGroups} data
 * @return {void}
 */
export function validate(data) {
  for (const [property, groups] of Object.entries(data)) {
    if (groups.length < 2) {
      throw new Error(`${property} needs at least two keyword groups`);
    }
    /** @type {Set<string>} */
    const seen = new Set();
    for (const word of groups.flat()) {
      if (seen.has(word)) {
        throw new Error(`${property} lists ${word} in two groups`);
      }
      seen.add(word);
    }
  }
}

/**
 * @param {KeywordGroups} data
 * @return {string}
 */
export function serialize(data) {
  return serializeJson(data);
}
