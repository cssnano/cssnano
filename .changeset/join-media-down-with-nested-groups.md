---
"cssnano": patch
---

fix(cssnano): move a rule up past an equal `@media` block whose nested declarations apply only to another element

A declaration nested in a conditional group inside a rule, such as `div{@media print{color:red}}`, now counts only for that rule's elements when cssnano checks whether a rule can move past a block. Previously it blocked moves for every element, so some rules stayed apart from a rule they could join.
