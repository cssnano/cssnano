---
title: cssnano 10.0
author: Ludovico Fischer
excerpt: cssnano 9.0 should be mostly backward compatible if you are running the supported Node.js versions already. You will need to make adjustments to your configuration only if you use some of the standalone cssnano configuration files instead of configuring cssnano through your PostCSS configuration.
publishedAt: 2026-11-27
slug: cssnano-10-release
---

The highlight of this release for end users is the css compatibility setting. We tried to streamline the settings so it is cleares which browsers cssnano is trying to target.
Very old browsers like Firefox 2 and Internet Explorer 8 has been removed from the code. It is unlikely the output CSS really supported these browsers, and it has become difficult to test them. Usage share is also low.

Browser support impacts minification, as 

To strike a balance between better minification

We also took advantage of the occasion to check the API and to remove multiple ways to achieve the same result. Undocumented options have been removed. The option to pass PostCSS plugins to the cssnano constructor has been removed.

We do not think it likely many are using these options as they do not prived any advantage. PostCSS plugins can be passed to PostCSS directly, since cssnano itself runs as a PostCSS plugin.


