# postcss-normalize-charset

Remove extra `@charset` rules, or add a necessary one, with PostCSS

## Install

This transform is part of `cssnano` and is not a published package. It runs in the `cssnano` presets; see the [presets documentation](https://cssnano.github.io/cssnano/docs/presets/) to configure it.

## Example

If the stylesheet contains non-ASCII text, the first `@charset` moves to the
top and the others are removed. If it contains only ASCII text, every
`@charset` is removed.

### Input

```css
.box {
    content: "©";
}
@charset "utf-8";
@charset "utf-8";
```

### Output

```css
@charset "utf-8";
.box {
    content: "©";
}
```

## Options

Set options under `normalizeCharset` in the cssnano configuration:

```js
// cssnano.config.js
import defaultPreset from 'cssnano/presets/default';

export default {
  preset: defaultPreset,
  options: {
    normalizeCharset: { add: true },
  },
};
```

### add

Type: `boolean`  
Default: `false`

Pass `true` to add `@charset "utf-8";` to a stylesheet that has non-ASCII text and no `@charset`.


## Contributors

See [CONTRIBUTORS.md](https://github.com/cssnano/cssnano/blob/main/CONTRIBUTORS.md).

## License

MIT © [Bogdan Chadkin](mailto:trysound@yandex.ru)
