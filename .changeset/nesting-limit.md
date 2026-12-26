---
'cssnano': patch
---

fix(cssnano): reject CSS nested more than 512 levels deep with a `CssSyntaxError`. Deeper nesting used to overflow the stack at a depth that depended on the stack size, so some input past the limit that was minified before is now rejected. Also stop reading very deeply nested math functions and `@property` syntax strings, which could overflow the stack too
