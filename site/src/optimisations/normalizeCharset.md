Ensures that only a single `@charset` is present in the CSS (Cascading Style Sheets) file, and moves it
to the top of the document. This prevents multiple, invalid declarations
occurring through naïve CSS concatenation. Note that *by default*, new
`@charset` rules will not be added to the CSS.

## Options

Set options under `normalizeCharset` in the cssnano configuration.

### add

Type: `boolean`. Default: `false`.

Pass `true` to add `@charset "utf-8";` to a stylesheet that has non-ASCII text and no `@charset`.
