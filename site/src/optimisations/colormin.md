Converts between hexadecimal (hex), hue-saturation-lightness (hsl), red-green-blue (rgb) and CSS (Cascading Style Sheets) keywords, in order to produce the
smallest equivalent color value.

## Options

Set options under `colormin` in the cssnano configuration.

The `hex`, `alphaHex`, `rgb`, `hsl`, `name` and `transparent` options select which forms cssnano prefers. A color whose allowed forms are all longer keeps its form, lowercased. If no allowed form fits the color, cssnano still writes hex.

### hex

Type: `boolean`. Default: `true`.

Allows hexadecimal output, such as `#f00`.

### alphaHex

Type: `boolean`. Default: whether all browser targets support it.

Allows 4 and 8 digit hexadecimal output for translucent colors.

### rgb

Type: `boolean`. Default: `true`.

Allows `rgb()` and `rgba()` output.

### hsl

Type: `boolean`. Default: `true`.

Allows `hsl()` and `hsla()` output.

### name

Type: `boolean`. Default: `true`.

Allows named colors, such as `red`.

### transparent

Type: `boolean`. Default: `true`, or `false` when the browser targets are unknown.

Allows the `transparent` keyword for a fully transparent color. Unknown browser targets keep `rgba()`.

### transformCustomProperties

Type: `boolean`. Default: `true`.

Minifies colors in custom property (`--*`) values. Pass `false` to leave them unchanged. A custom property that a `style()` query in the same stylesheet tests keeps its colors as written, because the query compares its value token by token.
