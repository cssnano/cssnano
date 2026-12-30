import { describe, test } from 'node:test';
import {
  processCSSFactory,
  withTargets,
} from '../../../../../util/testHelpers.js';
import { onlyTransform } from '../onlyTransform.js';
const plugin = onlyTransform(['mergeLonghand']);

const { passthroughCSS, processCSS } = processCSSFactory([
  plugin(withTargets('chrome 120, firefox 120, safari 17')),
]);

describe('list-style longhand merging', () => {
  test(
    'merges type, position and image into one value, in that order',
    processCSS(
      'a{list-style-type:square;list-style-position:inside;list-style-image:url(a.png)}',
      'a{list-style:square inside url(a.png)}'
    )
  );

  test(
    'omits the initial outside position, the none image and the disc type',
    processCSS(
      'a{list-style-type:disc;list-style-position:outside;list-style-image:none}',
      'a{list-style:disc}'
    )
  );

  test(
    'keeps only the position when the type and image are initial',
    processCSS(
      'a{list-style-type:disc;list-style-position:inside;list-style-image:none}',
      'a{list-style:inside}'
    )
  );

  test(
    'merges none for all three longhands, because list-style none sets the type and image to none',
    processCSS(
      'a{list-style-type:none;list-style-position:outside;list-style-image:none}',
      'a{list-style:none}'
    )
  );

  test(
    'merges a none type, an inside position and a none image, since a lone none sets both the type and the image',
    processCSS(
      'a{list-style-type:none;list-style-position:inside;list-style-image:none}',
      'a{list-style:none inside}'
    )
  );

  test(
    'merges a none type with a url image, which leaves the none to be read as the type',
    processCSS(
      'a{list-style-type:none;list-style-position:outside;list-style-image:url(a.png)}',
      'a{list-style:none url(a.png)}'
    )
  );

  test(
    'merges a counter-style name as the type',
    processCSS(
      'a{list-style-type:lower-roman;list-style-position:outside;list-style-image:none}',
      'a{list-style:lower-roman}'
    )
  );

  test(
    'merges a string type as the type',
    processCSS(
      'a{list-style-type:"-";list-style-position:outside;list-style-image:none}',
      'a{list-style:"-"}'
    )
  );

  test(
    'keeps a type named inside as written, because the shorthand would read it as a position',
    passthroughCSS(
      'a{list-style-type:inside;list-style-position:outside;list-style-image:none}'
    )
  );

  test(
    'keeps an auto type as written because it is not a counter-style name the merge knows',
    passthroughCSS(
      'a{list-style-type:auto;list-style-position:outside;list-style-image:none}'
    )
  );

  test(
    'keeps an image function other than url as written',
    passthroughCSS(
      'a{list-style-type:disc;list-style-position:outside;list-style-image:linear-gradient(red,blue)}'
    )
  );

  test(
    'keeps an identifier image as written, because an image is none or a url',
    passthroughCSS(
      'a{list-style-type:disc;list-style-position:outside;list-style-image:foo}'
    )
  );

  test(
    'merges equal CSS-wide keywords',
    processCSS(
      'a{list-style-type:inherit;list-style-position:inherit;list-style-image:inherit}',
      'a{list-style:inherit}'
    )
  );

  test(
    'keeps mixed CSS-wide keywords because a shorthand takes one for all',
    passthroughCSS(
      'a{list-style-type:inherit;list-style-position:inside;list-style-image:none}'
    )
  );

  test(
    'keeps two of the three longhands because the shorthand would reset the third',
    passthroughCSS('a{list-style-type:square;list-style-position:inside}')
  );

  test(
    'keeps a var() type because its type is unknown',
    passthroughCSS(
      'a{list-style-type:var(--t);list-style-position:outside;list-style-image:none}'
    )
  );

  test(
    'keeps the longhands around a list-style shorthand that resets them',
    passthroughCSS(
      'a{list-style-type:square;list-style:inside;list-style-position:outside;list-style-image:none}'
    )
  );

  test(
    'merges the normal and the important longhands separately',
    processCSS(
      'a{list-style-type:square!important;list-style-position:inside!important;list-style-image:none!important;list-style-type:circle;list-style-position:outside;list-style-image:none}',
      'a{list-style:square inside!important;list-style:circle}'
    )
  );

  test(
    'keeps a type that unescapes to the outside keyword, which would be read as the position',
    passthroughCSS(
      'a{list-style-type:\\6futside;list-style-position:inside;list-style-image:none}'
    )
  );

  test(
    'keeps a type that unescapes to a CSS-wide keyword',
    passthroughCSS(
      'a{list-style-type:\\69nherit;list-style-position:inside;list-style-image:none}'
    )
  );

  test(
    'keeps longhands where one is revert-rule, because a CSS-wide keyword cannot be part of a shorthand',
    passthroughCSS(
      'a{list-style-type:revert-rule;list-style-position:inside;list-style-image:none}'
    )
  );
});
