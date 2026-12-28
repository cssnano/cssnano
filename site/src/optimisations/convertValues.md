Converts between equivalent length, time & angle values. Note that *by default*,
length values are not converted.

This plugin reduces CSS size by converting values to use different units where possible; for example, `500ms` can be represented as `.5s`. Read more about these units in [this article](https://css-tricks.com/the-lengths-of-css/).

Conversions cover durations, frequencies, angles and absolute lengths. For colors, use [colormin](../colormin/).

Units compare case-insensitively, so known units are written in lowercase, as `10PX` to `10px`. Units that are never converted, such as `FR` and `DPI`, are lowercased too, and so is the `E` of an exponent. Custom properties, the `initial-value` of `@property` and the `result` of `@function` keep the units as written.

## Options

Set options under `convertValues` in the cssnano configuration.

### length

Type: `boolean`. Default: `false`.

Pass `false` to disable conversion among `px`, `pt`, `pc` & `in`. `cm` & `mm` always convert, and `q` is converted from but never to, because it has lower browser support than `cm` and `mm`.

### time

Type: `boolean`. Default: `true`.

Pass `false` to disable conversion from `ms` to `s` & vice versa.

### angle

Type: `boolean`. Default: `true`.

Pass `false` to disable conversion from `deg` to `turn` & vice versa.

### frequency

Type: `boolean`. Default: `true`.

Pass `false` to disable conversion from `Hz` to `kHz` & vice versa.

### precision

Type: `false | number`. Default: `false`.

Specify a number to round dimensions (such as `px`, `em` or `s` values) to that many decimal places. For example, `2` rounds `6.66667px` to `6.67px`, and `0` rounds it to `7px`. `false` leaves these values as they are. It is recommended for most use cases to set this option to `2`.

### transformCustomProperties

Type: `boolean`. Default: `false`.

Pass `true` to also convert values in custom properties (`--*`), in the `initial-value` of an `@property` and in the `result` of an `@function`. They are left as written by default, because their value is only interpreted where it is substituted.
