import { describe, test } from 'node:test';
import { processCSSFactory } from '../../../util/testHelpers.js';
import plugin from '../src/index.js';

const { processCSS, passthroughCSS } = processCSSFactory(plugin);

const filter =
  "<svg xmlns='http://www.w3.org/2000/svg'><filter id='gray'><feColorMatrix type='saturate' values='0'/></filter></svg>";

// SVGO cannot see the fragment, so it would drop the element or its id.
describe('SVG whose fragment names one of its elements', () => {
  test(
    'should keep a filter that the fragment references',
    passthroughCSS(`h1{filter:url("data:image/svg+xml,${filter}#gray")}`)
  );

  test(
    'should keep a view that the fragment references',
    passthroughCSS(
      `h1{background:url("data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 20 10'><view id='right' viewBox='10 0 10 10'/><path d='M0 0h10v10z'/></svg>#right")}`
    )
  );

  test(
    'should keep the referenced element of a percent-encoded SVG',
    passthroughCSS(
      `h1{filter:url("data:image/svg+xml,${encodeURIComponent(filter)}#gray")}`
    )
  );

  test(
    'should keep the referenced element of a base64 SVG',
    passthroughCSS(
      `h1{filter:url(data:image/svg+xml;base64,${btoa(filter)}#gray)}`
    )
  );

  test(
    'should keep the element that a percent-encoded fragment references',
    passthroughCSS(
      `h1{filter:url("data:image/svg+xml,${filter.replace('gray', 'gr\u00e4y')}#gr%C3%A4y")}`
    )
  );

  test(
    'should optimise an SVG when the fragment names none of its ids',
    processCSS(
      `h1{background:url("data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg'><path id='a' d='M0 0h10v10z'/></svg>#svgView(viewBox(0,0,5,5))")}`,
      `h1{background:url('data:image/svg+xml;charset=utf-8,<svg xmlns="http://www.w3.org/2000/svg"><path d="M0 0h10v10z"/></svg>#svgView(viewBox(0,0,5,5))')}`
    )
  );
});
