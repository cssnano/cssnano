---
'cssnano': patch
---

fix(cssnano): merge a rule with its neighbours when the last rule or at-rule nested in it, such as an overridden `@keyframes`, is removed
