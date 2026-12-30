Collapses longhand properties into the shorthand representation, and where
possible will also collapse top/right/bottom/left values. Supports `margin`,
`padding`, `inset`, `scroll-margin`, `scroll-padding`, `border`, `columns`,
`column-rule`, `gap`, `flex`, `flex-flow`, `overflow`, `overscroll-behavior` and
the box alignment `place-*` shorthands.

## Shorthands you wrote

A shorthand in your stylesheet is shortened by the same rule as one merged from longhands: `flex-flow`, `list-style`, `outline`, `column-rule`, `row-rule`, `text-emphasis` and the logical border sides such as `border-block-start` drop components that repeat the initial value, so `flex-flow:row wrap` becomes `flex-flow:wrap`. A value with anything the plugin does not recognise, such as `var()`, is left as written.

`flex` is shortened too: `0 0 auto` becomes `none`, `1 1 auto` becomes `auto` and `2 1 10px` becomes `2 10px`. A basis is never added or removed, because an omitted one is `0` or `0%`, depending on the specification version and browser. A unitless `0` basis in a `flex` you wrote is kept, and a merged one is written `0px`, because IE 11 ignores the unitless form.

## `initial`

Beside other values, a longhand set to `initial` merges as its initial value, so `column-rule-color:initial` does not stop a `column-rule` merge. This needs every target to support `initial`, and `outline-color:initial` stays apart because its initial value differs between browsers.

## Browser support

A browser that does not know `place-content`, `place-items` or `place-self` ignores the whole declaration and loses both axes. The plugin therefore merges alignment longhands into these shorthands only when every browser in your [Browserslist](https://github.com/browserslist/browserslist) targets is known to support all three. A target without compatibility data, such as Opera Mini, counts as unsupported, so a query that includes it keeps the longhands. A query that matches no browser keeps them too.

The targets come from the cssnano `browserslist` options `query`, `stats` and `env`, shared by every plugin. The PostCSS `from` option sets where the project config is looked up. Without them or a project config, cssnano targets Baseline widely available on 2026-11-30, with downstream browsers.

Values that a target may not parse, such as `safe`, `unsafe`, `last baseline`, `left`, `right`, `legacy`, `anchor-center` and `safe normal`, merge only with a value that depends on the same keywords. A browser that lacks one of them drops the whole shorthand, where it would drop only one longhand.

The same holds for `inset`, the `-block` and `-inline` shorthands of `margin`, `padding`, `inset`, `scroll-margin` and `scroll-padding`, and the `scroll-margin` and `scroll-padding` shorthands, which arrived long after their longhands. The plugin creates or grows one only when every target supports it, and otherwise keeps the longhands. It still shortens a shorthand that is already there.

## Writing modes

A flow-relative property such as `margin-block-start` sets a different physical side depending on the `writing-mode` and `direction` of the element, which any other rule may set. The plugin therefore never assumes either. It moves a declaration, or drops one that a later declaration overrides, only when the result is the same for every combination of the two. A physical declaration (`margin-top`) between a flow-relative one and its shorthand stops the move, and so does the legacy `scroll-snap-margin-*` spelling.
