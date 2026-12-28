---
'cssnano': patch
---

fix(cssnano): lowercase units

Units compare case-insensitively, so `10PX` is now written as `10px` in values and `@media` queries, and rules that differ only in unit case can be merged. The `E` of an exponent is lowercased too. Custom properties, the `initial-value` of `@property`, the `result` of `@function` and unknown or escaped units stay as written.
