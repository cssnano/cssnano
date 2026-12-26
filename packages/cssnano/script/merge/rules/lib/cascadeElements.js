// The elements the cascade oracle styles, and the selectors that match them.

/**
 * @typedef {{tag: string, classes: string[], id: boolean, inDiv: boolean, pseudo: boolean, name: string}} Element
 * @typedef {{matches: (element: Element) => boolean, specificity: number}} CompiledSelector
 */

const classSets = [
  [],
  ['a'],
  ['b'],
  ['c'],
  ['a', 'b'],
  ['a', 'c'],
  ['b', 'c'],
  ['a', 'b', 'c'],
];
// Each element has the id `i` or not, occurs inside a `div` ancestor or not,
// and as its `::before` pseudo-element or not: every combination of the three.
/** @type {{id: boolean, inDiv: boolean, pseudo: boolean}[]} */
const flagSets = [false, true].flatMap((id) =>
  [false, true].flatMap((inDiv) =>
    [false, true].map((pseudo) => ({ id, inDiv, pseudo }))
  )
);
/** @type {Element[]} */
export const elements = [];
for (const tag of ['div', 'span', 'p']) {
  for (const classes of classSets) {
    for (const { id, inDiv, pseudo } of flagSets) {
      const name = [
        inDiv ? 'div>' : '',
        tag,
        ...classes.map((className) => `.${className}`),
        id ? '#i' : '',
        pseudo ? '::before' : '',
      ].join('');
      elements.push({ tag, classes, id, inDiv, pseudo, name });
    }
  }
}

/**
 * An optional `div` ancestor, then a compound selector of an optional type,
 * classes and the id `i`, then an optional `::before`.
 *
 * @param {string} selector
 * @return {CompiledSelector}
 */
export function compileSelector(selector) {
  const match =
    /^(?:(?<ancestor>div) )?(?<tag>[a-z]+)?(?<rest>(?:[.#][a-z]+)*)(?<pseudo>::?before)?$/v.exec(
      selector
    );
  if (!match?.groups) {
    throw new Error(`selector outside the generated grammar: ${selector}`);
  }
  const { ancestor, tag, pseudo } = match.groups;
  const parts = [...match.groups.rest.matchAll(/[.#][a-z]+/gv)].map(
    ([part]) => part
  );
  const classes = parts
    .filter((part) => part[0] === '.')
    .map((part) => part.slice(1));
  const ids = parts
    .filter((part) => part[0] === '#')
    .map((part) => part.slice(1));
  return {
    matches: (element) =>
      (!tag || element.tag === tag) &&
      (!ancestor || element.inDiv) &&
      element.pseudo === Boolean(pseudo) &&
      classes.every((name) => element.classes.includes(name)) &&
      ids.every((name) => element.id && name === 'i'),
    specificity:
      ids.length * 10000 +
      classes.length * 100 +
      (tag ? 1 : 0) +
      (ancestor ? 1 : 0) +
      (pseudo ? 1 : 0),
  };
}
