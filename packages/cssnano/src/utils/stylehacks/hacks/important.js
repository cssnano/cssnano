/**
 * `!ie` or any other word after `!`, which IE 7 and older read as `!important`.
 * @param {string} value
 * @return {boolean}
 */
export default function important(value) {
  if (!value.includes('!')) return false;
  const match = value.match(/!\w/v);
  return Boolean(match?.index);
}
