---
"cssnano": minor
---

feat(cssnano): pack `@media` blocks with the same condition into one block in more cases ([#111](https://github.com/cssnano/cssnano/issues/111))

cssnano now joins two `@media` blocks with the same condition when the rules between them cannot change the result:

- a rule whose declarations are overridden by the later block, or whose `!important` declarations win in any order;
- at-rules that do not change how style rules cascade, such as `@font-face`, `@keyframes`, `@property`, `@position-try`, `@view-transition`, `@-ms-viewport` and `@layer` statements, including when those at-rules sit inside the blocks;
- a rule that matches other elements than a declaration nested in a conditional group, such as `div{@media print{color:red}}`.

Media types and feature names are now lowercased, so `@media SCREEN` and `@media screen` join. Feature names inside nested parentheses or after a value in range syntax, feature values, units and `@container` names keep their case.

Blocks still stay apart when one element could match rules on both sides and the joined order would change which declaration wins.
