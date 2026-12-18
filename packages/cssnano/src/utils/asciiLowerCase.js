/* CSS keyword matching is ASCII-case-insensitive. Native toLowerCase() folds
 * U+212A (Kelvin sign) to k, which would turn an unknown name into a known one,
 * so it runs only on pure ASCII text. */
const asciiUpperCase = /[A-Z]/v;
const nonAscii = /\P{ASCII}/v;

/** @param {string} value @return {string} */
export default function asciiLowerCase(value) {
  if (!asciiUpperCase.test(value)) return value;
  if (!nonAscii.test(value)) return value.toLowerCase();
  return value.replaceAll(/[A-Z]/gv, (character) => character.toLowerCase());
}
