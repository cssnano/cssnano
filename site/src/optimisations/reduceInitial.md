Replaces the CSS (Cascading Style Sheets) `initial` keyword with the *actual* value, when the
resulting output is smaller

Values are converted back to `initial` only when every browser target supports the `initial` keyword, which Internet Explorer does not.

## Options

Set options under `reduceInitial` in the cssnano configuration.

### ignore

Type: `string[]`. Default: none.

Properties that keep their value rather than being reduced to `initial`, such as `min-height`.
