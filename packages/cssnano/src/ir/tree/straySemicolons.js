/** @import {AtRule, ChildNode, Container, Rule} from 'postcss' */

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
 * after it. At the top level the semicolon starts the next rule, so browsers
 * drop that rule. In an at-rule's block CSS Syntax discards the semicolon, but
 * some browsers still drop the rule. The rule therefore stays as written:
 * merging it could apply a dropped rule or drop a valid one.
 *
 * A semicolon that no rule or at-rule follows does nothing and is removed.
 *
 * @param {Container} container the stylesheet, or an at-rule that no style rule encloses
 * @return {void}
 */
export function attachStraySemicolons(container) {
  /** @type {Rule | undefined} the last rule, when a semicolon of its own follows it */
  let owner;
  /** Whether a semicolon stands between the last rule or at-rule and the next. */
  let pending = false;
  for (const child of /** @type {ChildNode[]} */ (container.nodes ?? [])) {
    const before = child.raws.before ?? '';
    const semicolon = before.includes(';');
    if (child.type === 'comment') {
      if (semicolon) child.raws.before = before.replaceAll(';', '');
      pending ||= semicolon;
      continue;
    }
    if (child.type === 'rule' && (pending || semicolon)) {
      if (semicolon) child.raws.before = before.replaceAll(';', '');
      prefixSelector(child);
    } else if (child.type === 'atrule' && pending) {
      child.raws.before = `;${before}`;
    }
    // Before a declaration the semicolon stays as written.
    if (owner && child.type !== 'decl') delete owner.raws.ownSemicolon;
    owner =
      child.type === 'rule' && child.raws.ownSemicolon ? child : undefined;
    pending = owner !== undefined;
  }
  if (owner) {
    delete owner.raws.ownSemicolon;
    const { after } = container.raws;
    if (after) container.raws.after = after.replaceAll(';', '');
  }
}

/**
 * Removes the stray semicolon before an at-rule that a style rule encloses,
 * where browsers ignore it.
 *
 * @param {AtRule} atRule
 * @return {void}
 */
export function dropSemicolonBefore(atRule) {
  const { before } = atRule.raws;
  if (before?.includes(';')) atRule.raws.before = before.replaceAll(';', '');
}
