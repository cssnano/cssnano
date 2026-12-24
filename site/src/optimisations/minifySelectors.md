Removes unnecessary qualified universal selectors, unquotes attribute selectors,
trims & normalizes selector strings, and sorts selector lists.

Pseudo-class and pseudo-element names are lowercased, so `a:HOVER` becomes
`a:hover`. Their arguments, type selectors, custom selector names such as
`:--Heading` and names written with escapes keep their spelling.
Unknown functional pseudos and invalid selectors are left as written.

## Options

Set options under `minifySelectors` in the cssnano configuration.

### sort

Type: `boolean`. Default: `true`.

Alphabetically sorts selectors within a comma-separated list.

### convertToIs

Type: `boolean`. Default: `true`.

Factors a shared prefix and/or suffix in a comma-separated selector list into a single `:is(...)` group when the result is strictly shorter and safe with respect to the cascade. The rewrite only applies when every variable part has the same CSS specificity, so the cascade is not altered, and contains no pseudo-elements. It is skipped when the configured Browserslist target does not support `:is()`.

```css
section h1, article h1, aside h1, nav h1 { font-size: 25px }
```

becomes

```css
:is(article,aside,nav,section) h1 { font-size: 25px }
```

## Browserslist

The plugin reads the `browserslist` configuration from the host project by default. When the project has none, it targets Baseline widely available on 2026-11-30, with downstream browsers. The cssnano `browserslist` options `query`, `stats` and `env` override it for every plugin at once, and the PostCSS `from` option sets where the project config is looked up.
