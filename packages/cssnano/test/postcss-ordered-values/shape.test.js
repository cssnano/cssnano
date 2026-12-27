import { describe, test } from 'node:test';
import {
  oneStagePlugin,
  processCSSFactory,
} from '../../../../util/testHelpers.js';
import orderedValues from '../../src/plugins/postcss-ordered-values/index.js';

const plugin = oneStagePlugin(orderedValues);

const { processCSS, passthroughCSS } = processCSSFactory(plugin);

describe('clip-path order', () => {
  test(
    'orders geometry-box after basic-shape for clip-path',
    processCSS(
      'a{clip-path:border-box circle(50%);clip-path:view-box inset(10px);clip-path:fill-box polygon(0 0,100% 0,100% 100%);clip-path:stroke-box ellipse(40% 50% at left)}',
      'a{clip-path:circle(50%) border-box;clip-path:inset(10px) view-box;clip-path:polygon(0 0,100% 0,100% 100%) fill-box;clip-path:ellipse(40% 50% at left) stroke-box}'
    )
  );

  test(
    'orders -webkit-clip-path and preserves case and escapes',
    processCSS(
      'a{-webkit-clip-path:CONTENT-BOX xywh(0 5px 100% 75%);CLIP-PATH:PADDING-BOX \\63 ircle(20px)}',
      'a{-webkit-clip-path:xywh(0 5px 100% 75%) CONTENT-BOX;CLIP-PATH:\\63 ircle(20px) PADDING-BOX}'
    )
  );

  test(
    'passes through single terms, invalid box or shape combinations, empty shape functions, and var()',
    passthroughCSS(
      'a{clip-path:none;clip-path:border-box;clip-path:url(#clip) border-box;clip-path:none border-box;clip-path:border-box fill-box;clip-path:circle(50%) inset(0);clip-path:border-box circle();clip-path:border-box paint(foo);clip-path:border-box var(--shape)}'
    )
  );
});

describe('shape-outside order', () => {
  test(
    'orders shape-box after basic-shape for shape-outside',
    processCSS(
      'a{shape-outside:margin-box circle(50%);-webkit-shape-outside:padding-box rect(5px 5px 160px 145px)}',
      'a{shape-outside:circle(50%) margin-box;-webkit-shape-outside:rect(5px 5px 160px 145px) padding-box}'
    )
  );

  test(
    'passes through SVG-only geometry-box keywords, images, duplicates, and var() for shape-outside',
    passthroughCSS(
      'a{shape-outside:fill-box circle(50%);shape-outside:stroke-box inset(10px);shape-outside:view-box ellipse(1px 2px);shape-outside:url(mask.png) margin-box;shape-outside:linear-gradient(red,blue) border-box;shape-outside:border-box margin-box;shape-outside:circle(50%) var(--box)}'
    )
  );
});
