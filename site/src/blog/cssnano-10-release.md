---
title: cssnano 10
author: Ludovico Fischer
excerpt: cssnano 10.0 should be mostly backward compatible if you are running the supported Node.js versions already. You will need to make adjustments to your configuration only if you use some of the standalone cssnano configuration files instead of configuring cssnano through your PostCSS configuration.
publishedAt: 2026-08-27
slug: cssnano-10-release
---

Although a major version, this is likely to be acopatibility requirement.


Main change: reviewed Browser compatibility

The highlight of this release for end users is the browser compatibility setting. We streamlined the settings so it is hopefully cleares which browsers cssnano is trying to target.
The release has removed code that explicitly supported for very old browsers such as Firefox 2 and Internet Explorer 8. It is unlikely that cssnano output CSS really supported these browsers anyway and it has become difficult to test them. The usage share of browsers is also low.

The browser list has been updated to a more recent default. IN previous releases, it was unclear what browsers supported and what compatibility cssnano was targeting.



Browserslist configuration is used to set the target browsers.
To strike a balance between better minification and  build reproducibility, the default browserslist query without any configuration is widely available with downstream at 30 November 2026. Since the query is fixed at a specific date, the same input CSS with the same cssnano and dependencies versions should always produce the same output. On the other hand, we do not attempt to support too many browsers, which could reduce the minification.

Browser support impacts minification, by changing for example which declarations can be merged, as depending on which values and properties are supported, one declaration might or might not override another.


Users are encouraged to set their own Browserslist query to the browsers they are targeting.

The release has removed code that explicitly supported for very old browsers such as Firefox 2 and Internet Explorer 8. It is unlikely that cssnano would have been able to output code compatible with these browsers anyway and it has become difficult to test on those.


## Option refactoring

We also took advantage of the major release to check the API and to remove multiple ways to achieve the same result. Undocumented options have been removed. The option to pass PostCSS plugins to the cssnano constructor has been removed.

We do not think it likely many are using these options as they do not provide any advantage. PostCSS plugins can be passed to PostCSS directly, since cssnano itself runs as a PostCSS plugin.




Related to that a different option has for setting the browserslist query has been removed, you need to pass them directly to the cssnano constructor. The other option was not documented. This in the interest of simplifying the code paths.

## Merge options

Some plugins options have been restructured. Because rule and declaration merging are tightly intertwined (as merging a rule might unlock declaration merges and vice-versa), a single option has been created to either turn them on or off.

The new options are

## Passing PostCSS plugins to the cssnano constructor does not work

In the spirit of removing redundant and confusing options, passing PostCSS plugins to the cssnano constructor has been removed. You can pass the PostCSS plugins to PostCSS directly instead. It is likely that few users were making use of these features as running cssnano requires instantiating PostCSS anyway.


## Internal refactor

The code used to make a lot of passes of the tree, one for every transform. With the help of LLM, this has been changed to first building an intermediate representation, then processing the new intermediate representation in just three passes.

Unfortunately, the speed gains were not as large as expected, and of the order of around 10%-20% as measured on the CSS samples in the cssnano repository. Nevertheless, 


Related to this
