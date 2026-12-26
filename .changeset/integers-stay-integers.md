---
'cssnano': patch
---

fix(cssnano): keep a number such as `1.0` or `5.5` where a property, descriptor or function takes only integers, as in `z-index`, `columns`, `initial-letter`, `@counter-style`, the `initial-value` of an `@property`, `repeat()` and `steps()`, and keep `0%` as the `initial-value` of every `@property`, instead of rewriting invalid CSS into a valid declaration. A `zindex.startIndex` that is not a positive integer up to `2147483647` now throws, and `zindex` leaves every value unchanged when the layers would pass that limit, since browsers would clamp them together. `zindex` now ranks a `calc()` of one number by its rounded value.
