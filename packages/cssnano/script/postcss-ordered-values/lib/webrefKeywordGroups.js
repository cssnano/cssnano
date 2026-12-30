/**
 * Derives the keyword groups of properties whose value is `slot1 || slot2 ||
 * ...` from the grammars of `@webref/css`. A group is a set of mutually
 * exclusive keywords and functions, the latter written `name()`. A value may
 * list its groups in any order; the data keeps them in grammar order. Kept free
 * of I/O so that it can be unit tested.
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
  'clip-path',
  'contain',
  'font-synthesis',
  'font-variant-alternates',
  'font-variant-east-asian',
  'font-variant-ligatures',
  'font-variant-numeric',
  'grid-auto-flow',
  'shape-outside',
  'text-decoration-line',
  'text-emphasis-style',
  'text-underline-position',
  'text-wrap',
  'touch-action',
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
 * Splits tokens at a combinator that is not nested in brackets or parentheses.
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
    if (token === '[' || token === '(') depth++;
    if (token === ']' || token === ')') depth--;
    if (depth < 0) throw new Error('Unbalanced brackets in a grammar');
    if (depth === 0 && token === separator) {
      parts.push([]);
    } else {
      /** @type {string[]} */ (parts.at(-1)).push(token);
    }
  }
  if (depth !== 0) throw new Error('Unbalanced brackets in a grammar');
  return parts;
}

/**
 * The inner tokens of a single bracketed or parenthesized group, or null when
 * the tokens are not one group.
 *
 * @param {string[]} tokens
 * @param {string} open
 * @param {string} close
 * @return {string[] | null}
 */
function enclosed(tokens, open, close) {
  if (tokens[0] !== open || tokens.at(-1) !== close) return null;
  let depth = 0;
  for (const [index, token] of tokens.entries()) {
    if (token === open) depth++;
    if (token === close) depth--;
    if (depth === 0 && index < tokens.length - 1) return null;
  }
  return tokens.slice(1, -1);
}

/**
 * The keywords and functions that one group accepts.
 *
 * @param {string[]} tokens
 * @param {Map<string, string>} grammars
 * @return {string[]}
 */
function membersOf(tokens, grammars) {
  const alternatives = splitTop(tokens, '|');
  if (alternatives.length > 1) {
    return alternatives.flatMap((part) => membersOf(part, grammars));
  }
  const inner = enclosed(tokens, '[', ']');
  if (inner !== null) return membersOf(inner, grammars);
  const [first = ''] = tokens;
  if (isKeyword(first)) {
    if (tokens.length === 1) return [first];
    if (enclosed(tokens.slice(1), '(', ')') !== null) return [`${first}()`];
  } else if (tokens.length === 1 && first.startsWith('<')) {
    const name = first.slice(1, -1);
    if (name.endsWith('()')) return [name];
    const grammar = grammars.get(name);
    if (grammar === undefined) {
      throw new Error(`webref does not define <${name}>`);
    }
    return membersOf(tokenize(grammar), grammars);
  }
  throw new Error(`Unsupported keyword group: ${tokens.join(' ')}`);
}

/**
 * @param {string} syntax
 * @return {string[]}
 */
function tokenize(syntax) {
  return syntax.match(TOKEN) ?? [];
}

/**
 * The keyword groups of one grammar, in grammar order. Only one alternative may
 * be a `||` sequence. The others are left out, so a value that uses them
 * matches no group.
 *
 * @param {string} syntax
 * @param {Map<string, string>} grammars As returned by `grammarsByName`.
 * @return {string[][]}
 */
export function keywordGroupsOf(syntax, grammars) {
  const sequences = splitTop(tokenize(syntax), '|')
    .map((part) => splitTop(enclosed(part, '[', ']') ?? part, '||'))
    .filter((groups) => groups.length > 1);
  if (sequences.length !== 1) {
    throw new Error(`Expected one alternative with || in ${syntax}`);
  }
  return sequences[0].map((tokens) => membersOf(tokens, grammars));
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
