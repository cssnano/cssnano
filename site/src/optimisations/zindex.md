Rebases z-index values. This is unsafe as it could potentially clash with other
stylesheets, or JavaScript injected styles. However, it is safe if your stacking
context has wholly been extracted into CSS.

Negative z-index values, such as `-1`, are left unchanged, since rebasing a mix of positive and negative values could break the stacking context.

## Options

Set options under `zindex` in the cssnano configuration.

### startIndex

Type: `number`. Default: `1`.

Set this to any other positive integer if you want to override z-indices from other sources outside your control. For example, if a third-party widget has a maximum z-index of `99`, set this to `100` to avoid stacking conflicts.

The largest value allowed is `2147483647`, since browsers clamp anything above it. If there are too many layers to fit between `startIndex` and that limit, all z-index values are left unchanged.
