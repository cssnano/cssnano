import asciiLowerCase from './asciiLowerCase.js';

/**
 * A property, at-rule or function name in lowercase, when CSS compares it
 * case-insensitively. A custom name is case-sensitive, and any other character
 * may be an escape, a hack or preprocessor syntax, so such a name is returned
 * as written.
 *
 * @param {string} name
 * @return {string}
 */
export default function lowercasedName(name) {
  return /^(?!--)[\-A-Za-z][\-0-9A-Za-z]*$/v.test(name)
    ? asciiLowerCase(name)
    : name;
}
