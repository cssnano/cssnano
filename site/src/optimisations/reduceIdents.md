Renames at-rules such as `@keyframes`. This can be potentially unsafe if other
JavaScript (JS) and CSS (Cascading Style Sheets) files need to read this definition.

## Options

Set options under `reduceIdents` in the cssnano configuration.

### counter

Type: `boolean`. Default: `true`.

Pass `false` to keep the counter names in `content`, `counter-reset` and `counter-increment`.

### counterStyle

Type: `boolean`. Default: `true`.

Pass `false` to keep `@counter-style` names and their references.

### keyframes

Type: `boolean`. Default: `true`.

Pass `false` to keep `@keyframes` names and their references.

### gridTemplate

Type: `boolean`. Default: `true`.

Pass `false` to keep grid area names.

### encoder

Type: `(name: string, index: number) => string`. Default: short identifiers (`a`, `b`, …).

Returns the new name for `name`. cssnano does not escape the result, so it must be a valid CSS identifier. `index` counts the names of the same kind already renamed, across every stylesheet that the same processor minifies.
