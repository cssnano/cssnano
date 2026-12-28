---
'cssnano': minor
---

feat(cssnano): lowercase property, at-rule and function names

The default and advanced presets have a new `normalizeNames` option that writes names such as `COLOR`, `@MEDIA` and `CALC()` in lowercase, including camel-case function names: `translateX()` becomes `translatex()`. This reverses the earlier choice to keep the author's casing in longhands that are not merged. Custom properties, `@CHARSET`, browser hacks, escaped names and `@font-feature-values` names stay as written. The `lite` preset leaves all names alone.
