---
'cssnano': patch
---

fix(cssnano): keep an `@namespace` that `attr()`, `@scope` or `@supports selector()` uses

The advanced preset removed `@namespace svg url(…)` when only `@scope (svg|a)`, `@supports selector(svg|a)` or `attr(svg|name)` used the prefix. Browsers ignore a rule or a declaration with an undeclared prefix.
