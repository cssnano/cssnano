---
'cssnano': patch
---

fix(cssnano): preserve the other values a shorthand resets when merging longhands

A shorthand can also reset properties that its merged longhands do not set. For example, `border` resets `border-image`, `columns` resets `column-wrap` and `inset` resets `inset-back`. When the stylesheet declares such a property, or sets the shorthand or `all` to a value that can set one, such as `inherit` or a `var()`, cssnano now:

- does not merge longhands into `columns`, `inset`, `place-items` or `place-self`
- keeps a `border` or `inset` whose other values are all overridden by later declarations
