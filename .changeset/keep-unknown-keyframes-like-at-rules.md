---
"cssnano": patch
---

fix(cssnano): recognize `@keyframes` and `@counter-style` by their exact names

discardUnused, reduceIdents and mergeIdents no longer treat an unknown at-rule whose name merely contains `keyframes` or `counter-style`, such as `@my-keyframes` or `@my-counter-style`, as defining keyframes or a counter style, so discardUnused no longer removes it. A vendor-prefixed name such as `@-khtml-keyframes` still counts. minifySelectors now converts keyframe selectors inside `@keyframes` with any vendor prefix, such as `@-ms-keyframes`, not only `-webkit-`, `-moz-` and `-o-`.
