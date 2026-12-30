---
'cssnano': patch
---

fix(cssnano): keep empty `@keyframes`, `@position-try` and `@function` rules

An empty rule of these kinds overrides an earlier one with the same name. Removing `@keyframes spin{}` from `@media (prefers-reduced-motion:reduce)` made an animation run that the stylesheet had turned off. These rules are now kept when they have a name.
