/** @import {ChildNode, Container, Rule} from 'postcss' */

/**
 * Puts a semicolon at the start of a rule's selector.
 *
 * @param {Rule} rule
 * @return {void}
 */
function prefixSelector(rule) {
  const { selector } = rule.raws;
  const raw = selector?.value === rule.selector ? selector.raw : undefined;
  rule.selector = `;${rule.selector}`;
  if (raw === undefined) delete rule.raws.selector;
  else rule.raws.selector = { value: rule.selector, raw: `;${raw}` };
}

/**
 * Moves each stray semicolon between the children of a container to the node
 * that browsers read it as part of. Outside style rules a semicolon starts the
 * next rule, so browsers drop that rule for its invalid selector. PostCSS keeps
 * the semicolon in the raws of either neighbor, where a merge could put it
 * before a valid rule, or give the dropped rule a valid selector.
 *
 * A semicolon that no rule or at-rule follows does nothing and is removed.
 *
 * @param {Container} container the stylesheet, or an at-rule that no style rule encloses
 * @return {void}
 */
export function attachStraySemicolons(container) {
  /** @type {Rule | undefined} the last rule with a semicolon of its own */
  let owner;
  for (const child of /** @type {ChildNode[]} */ (container.nodes ?? [])) {
    if (child.type === 'comment') continue;
    const before = child.raws.before ?? '';
    if (child.type === 'rule' && (owner || before.includes(';'))) {
      child.raws.before = before.replaceAll(';', '');
      prefixSelector(child);
    } else if (child.type === 'atrule' && owner) {
      child.raws.before = `;${before}`;
    }
    if (owner) delete owner.raws.ownSemicolon;
    owner =
      child.type === 'rule' && child.raws.ownSemicolon ? child : undefined;
  }
  if (owner) delete owner.raws.ownSemicolon;
}
