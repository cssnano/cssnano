/** @import {AtRule, ChildNode, Container, Rule} from 'postcss' */
import type { AtRule, Container } from 'postcss';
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
export declare function attachStraySemicolons(container: Container): void;
/**
 * Removes the stray semicolon before an at-rule that a style rule encloses,
 * where browsers ignore it.
 *
 * @param {AtRule} atRule
 * @return {void}
 */
export declare function dropSemicolonBefore(atRule: AtRule): void;
//# sourceMappingURL=straySemicolons.d.ts.map