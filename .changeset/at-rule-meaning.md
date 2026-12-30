---
'cssnano': patch
---

fix(cssnano): keep at-rules that have an effect

- Keep an empty at-rule unless it only groups style rules. An empty `@keyframes`, `@position-try`, `@function` or `@view-transition` overrides an earlier one, and the animation of an empty `@keyframes` still fires events.
- Keep a `@keyframes` when the later one of the same name is inside a style rule or an unknown at-rule, or has no block.
- Keep a `@counter-style` before a later one of the same name, which may not define a style.
- Do not merge the rules of two unknown at-rules.
- Keep statement at-rules that have no prelude when cssnano does not know them, such as `@contents;`.
- Keep `@else` with the conditional group it follows: do not remove, deduplicate or join `@when`, `@else`, or the `@media`, `@supports` or `@container` before an `@else`. An unknown at-rule before an `@else` may be a preprocessor's conditional, and is kept the same way.
- Remove an `@else` that does not directly follow its conditional group, which makes it invalid, so that removing what separates them cannot make it valid.
- Remove an `@import` or `@namespace` that browsers ignore because a rule precedes it, so that removing that rule cannot make it apply.
- When cssnano cannot tell whether browsers ignore an `@import` or `@namespace`, keep every rule and warn.
- Remove an empty `@font-face` or `@page`.
