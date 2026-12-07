# [postcss][postcss]-colormin

> Minify colors in your CSS files with PostCSS.

## Install

This plugin is part of `cssnano` and is no longer published as a separate package. It runs in the `cssnano` presets; see the [presets documentation](https://cssnano.github.io/cssnano/docs/presets/) to configure it.

## Example

```js
import postcss from 'postcss';
import cssnano from 'cssnano';

const css = 'h1 {color: rgba(255, 0, 0, 1)}';
const result = await postcss([cssnano()]).process(css, { from: undefined });
console.log(result.css);

// => 'h1{color:red}'
```

For more examples see the [tests](../../test/postcss-colormin/).


## Usage

See the [PostCSS documentation](https://github.com/postcss/postcss#usage) for
examples for your environment.


## Options

Set options under `colormin` in the cssnano configuration:

```js
// cssnano.config.js
import defaultPreset from 'cssnano/presets/default';

export default {
  preset: defaultPreset,
  options: {
    colormin: { transformCustomProperties: false },
  },
};
```

The `hex`, `alphaHex`, `rgb`, `hsl`, `name` and `transparent` options select which forms cssnano prefers. A color whose allowed forms are all longer keeps its form, lowercased. If no allowed form fits the color, cssnano still writes hex.

### hex

Type: `boolean`  
Default: `true`

Allows hexadecimal output, such as `#f00`.

### alphaHex

Type: `boolean`  
Default: whether all browser targets support it

Allows 4 and 8 digit hexadecimal output for translucent colors.

### rgb

Type: `boolean`  
Default: `true`

Allows `rgb()` and `rgba()` output.

### hsl

Type: `boolean`  
Default: `true`

Allows `hsl()` and `hsla()` output.

### name

Type: `boolean`  
Default: `true`

Allows named colors, such as `red`.

### transparent

Type: `boolean`  
Default: `true`, or `false` when the browser targets are unknown

Allows the `transparent` keyword for fully transparent black.

### transformCustomProperties

Type: `boolean`  
Default: `true`

Minifies colors in custom property (`--*`) values. Pass `false` to leave them unchanged.

## Contributors

See [CONTRIBUTORS.md](https://github.com/cssnano/cssnano/blob/main/CONTRIBUTORS.md).


## License

MIT © [Ben Briggs](https://beneb.info)


[postcss]:  https://github.com/postcss/postcss
