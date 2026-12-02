---
title: cssnano 10
author: Ludovico Fischer
excerpt: cssnano 10.0 runs without changes if you call it without options. If you pass a preset by name, such as preset 'default', set browser targets with overrideBrowserslist, pass plugins or svgo options, or use a .cssnanorc.json file, you need to update your configuration, because presets are now imported, options have a new shape and the configuration file is now a JavaScript module.
publishedAt: 2026-12-02
slug: cssnano-10-release
---

cssnano 10.0 works out of the box if you call it without options and target recent browsers. If your configuration passes the preset as a string, such as `preset: 'default'`, cssnano now throws an error: see [Preset strings such as default now throw an error](#preset-strings-such-as-default-now-throw-an-error). The same goes for other removed options, such as `overrideBrowserslist`, `plugins` and `svgo`. You might need to adapt your configuration if you need to target older browsers like the ones that browserslist's `defaults` query includes. The setting to disable declaration and rule merging has also changed.

Removed and unknown options throw an error instead of being ignored, and the error message says where the setting moved, so most upgrades should be a matter of following the messages.

## Major Change: Reviewed Browser Compatibility

The highlight of this release for end users is the browser compatibility setting. By default, the cssnano output is meant to be compatible with widely available browsers as defined by Baseline, on 30 November 2026.
Just as before, the user Browserslist configuration overrides the target browsers.

Browser support impacts minification, by changing for example which declarations can be merged, as depending on which values and properties are supported, one declaration might or might not override another.
To strike a balance between minification and build reproducibility, the default browserslist query without any configuration is `baseline widely available on 2026-11-30 with downstream`. Since the query is fixed at a specific date, the same input CSS with the same cssnano and dependency versions should always produce the same output. Feature support still comes from the installed `caniuse-lite` and `baseline-browser-mapping` packages, so use a lockfile to pin them. At the same time, we don't limit minification options too much by trying to target browsers that are unlikely to be used.

Projects without a browserslist configuration previously got browserslist's `defaults` query. The new default allows more optimizations, such as merging alignment longhands into `place-*` shorthands, but the output may stop working in browsers that `defaults` includes and Baseline does not, such as Opera Mini, UC Browser, QQ Browser, KaiOS, Opera Mobile and Chrome 109. To keep the previous targets, add a browserslist configuration with `defaults`, or pass `browserslist: { query: 'defaults' }` to cssnano.

A query that matches no browser turns off every optimization that depends on browser support, and cssnano adds a warning.

This release has removed code that explicitly supported browsers older than Internet Explorer 11: the workarounds for Internet Explorer 5.5 to 10, Firefox 2 and Opera 9. It is unlikely that cssnano would really have been able to output CSS compatible with these browsers anyway, and it has become difficult to test them. Internet Explorer 11 keeps its workarounds for zero units, `media all` and `unicode-range`.

Users are encouraged to set their own Browserslist query to the browsers they are targeting. Pass it to cssnano as `browserslist: { query }`, or use a browserslist configuration in a separate file. The old `overrideBrowserslist` option now throws, and so does the top-level `path` option: use `browserslist: { path }` instead. cssnano no longer reads `env` and `stats` from the options of the PostCSS `process()` call: pass them as `browserslist: { env, stats }`.

```js
cssnano({ browserslist: { query: 'defaults' } });
```

Internally, we streamlined the way settings are read and propagate across the code, so that every plugin judges a file against the same browsers. For this reason, browser targets given to a single plugin, such as `options: { colormin: { overrideBrowserslist: 'ie 11' } }`, now throw.

## Configuration Options Reorganization

We took advantage of the major release to review the API and remove redundant ways to pass the same options.
cssnano now takes four options, `preset`, `disable`, `options` and `browserslist`, either inline or in a configuration file. Inline options replace the configuration file, which is then not read, `browserslist` included.

### Preset strings such as default now throw an error

A preset is now a function that you import from cssnano, not a name. Passing a name throws an error that says what to write instead. For `preset: 'default'`, as the cssnano 9 documentation showed, it is:

```
Option "preset" no longer takes a name; delete preset: 'default', because cssnano runs the default preset without it.
```

If you used `preset: 'default'`, delete the option: cssnano runs the default preset when no preset is given.

```js
// cssnano 9
cssnano({ preset: 'default' });

// cssnano 10
cssnano();
```

For any other preset, import it from `cssnano/presets/default`, `cssnano/presets/lite` or `cssnano/presets/advanced`. Plugin settings that you passed in the preset array move to the `disable` and `options` keys:

| cssnano 9 | cssnano 10 |
|---|---|
| `preset: 'default'` | omit `preset` |
| `preset: 'lite'` | `preset: lite`, imported from `cssnano/presets/lite` |
| `preset: ['default', { colormin: false }]` | `disable: ['colormin']` |
| `preset: ['default', { discardComments: { removeAll: true } }]` | `options: { discardComments: { removeAll: true } }` |
| `overrideBrowserslist: 'ie 11'` | `browserslist: { query: 'ie 11' }` |
| `path` | `browserslist: { path }` |
| `svgo: false` | omit it |
| `plugins: [...]` | add them to the PostCSS configuration |

### The configuration file is a JavaScript module

The configuration file has changed for the same reason: JSON cannot import a preset. cssnano no longer reads `.cssnanorc.json`, and throws if it finds one in the working directory. Write a `cssnano.config.js` module with a default export instead:

```js
import lite from 'cssnano/presets/lite';

export default { preset: lite };
```

### Merge options

Longhand merging, duplicate removal and rule merging are now a single transform, `merge`, because they are tightly intertwined: merging a rule might unlock declaration merges and vice versa.

- `disable: ['merge']` turns off all three.
- `options: { merge: { rules: false } }` turns off rule merging only.

Longhand merging and duplicate removal can no longer be disabled separately, so `disable: ['mergeLonghand']` and `disable: ['discardDuplicates']` become `disable: ['merge']`.

### Passing PostCSS plugins to the cssnano constructor has been removed

In the spirit of removing redundant and confusing options, the `plugins` option has been removed. Pass the PostCSS plugins to PostCSS directly instead. It is likely that few users were making use of this feature, as running cssnano requires instantiating PostCSS anyway.

### The removeAllButFirst option has been removed

discardComments no longer has a `removeAllButFirst` option. Unlike the other removed options, it does not throw: every comment marked as important (`/*!`) is now kept unless `removeAll` or `remove` asks to remove it. Important comments often carry license notices, which a bundle must keep for each library it includes. If you used this option, your output may get slightly larger.

## Other changes that might affect you

- A built-in preset now returns a single `cssnano-host` PostCSS plugin instead of one plugin per transform, and merging reports as `cssnano-merge`. Code that filters `result.messages` or the plugin list by the old plugin names, such as `postcss-merge-longhand` or `postcss-discard-empty`, needs to use the new names.
- Stylehacks is no longer a PostCSS plugin and is not part of the public package.
- `rgba(0,0,0,0)` now becomes `transparent`.
- `initial` is no longer rewritten for browsers without the `initial` keyword, such as Internet Explorer 11.
- An existing `@charset` is dropped when its only non-ASCII text was in a rule that cssnano removes as empty.

## New optimizations and fixes

cssnano now merges more longhands into their shorthands: `outline`, the logical borders (`border-block-*` and `border-inline-*`), `grid-row`, `grid-column`, `grid-area`, `list-style`, `text-emphasis` and `text-decoration`, where every target browser parses the shorthand.

This release also contains a long list of correctness fixes, where cssnano used to change the meaning of the CSS, and fixes for transforms that took more than linear time on large stylesheets. See the [changelog](https://github.com/cssnano/cssnano/blob/main/packages/cssnano/CHANGELOG.md) for the full list.

## Internal refactor

The code used to make a lot of passes over the tree, one for every transform. With the help of LLMs, this has been changed to first build an intermediate representation of the stylesheet, then process it in three phases: a walk down the tree that runs the value transforms, the merge, and a walk up the tree, before writing the result back to the PostCSS tree.

Unfortunately, the speed gains were not as large as expected, and of the order of around 10%-20% as measured on the CSS samples in the cssnano repository. Nevertheless, this constitutes a stepping stone for an eventual standalone version and a port to a native language.
