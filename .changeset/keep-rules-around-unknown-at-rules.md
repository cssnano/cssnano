---
"cssnano": patch
---

fix(cssnano): stop joining rules across at-rules whose position may matter

Rules no longer join across an at-rule cssnano does not know, such as `@custom-media` or an unknown block that holds no rule, across `@import`, `@namespace` or `@charset`, or across a declaration placed directly in an at-rule, as in `@scope (.a) { color: blue }`. An at-rule counts as `@keyframes` only when its name is `keyframes`, with or without a vendor prefix. Some stylesheets now repeat a selector on each side of such an at-rule.
