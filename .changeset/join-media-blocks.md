---
"cssnano": patch
---

fix(cssnano): join `@media` blocks with the same condition in more cases

Blocks with the same condition now also join across a rule whose declarations have a different importance or are overridden by the later block, and across at-rules that do not change how style rules cascade, such as `@font-face`, `@keyframes`, `@property`, `@position-try`, `@view-transition`, `@-ms-viewport` and `@layer` statements, including when those at-rules sit inside the blocks.
