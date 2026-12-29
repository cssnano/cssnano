/** @import {ChildNode, Container, Rule} from 'postcss' */
import type { Container } from 'postcss';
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
export declare function attachStraySemicolons(container: Container): void;
//# sourceMappingURL=straySemicolons.d.ts.map