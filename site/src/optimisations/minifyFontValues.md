Normalizes font & font-family declarations, and can convert font weight
keywords to numeric values.

## Options

Set options under `minifyFontValues` in the cssnano configuration.

### removeAfterKeyword

Type: `boolean`. Default: `false`.

Pass `true` to remove font families after the plugin encounters a font keyword, for example `sans-serif`.

### removeDuplicates

Type: `boolean`. Default: `true`.

Pass `false` to keep duplicated font families.

### removeQuotes

Type: `boolean` or `(prop: string) => '' | 'font' | 'font-family' | 'font-weight'`. Default: `true`.

Pass `false` to keep quotes around font families. Removing them is often a *safe optimisation*, and cssnano does it only where it is safe. For more details, see [Mathias Bynens' article](https://mathiasbynens.be/notes/unquoted-font-family).

Pass a function that receives a custom property name (`--*`) and returns `font`, `font-family` or `font-weight` to choose how that custom property's value is minified. Returning an empty string leaves the custom property unchanged.
