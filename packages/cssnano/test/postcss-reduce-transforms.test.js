import { test } from 'node:test';
import processCss from './_processCss.js';

test(
  'keeps matrix3d() that describes a 2D matrix',
  processCss(
    'h1{transform:matrix3d(20, 20, 0, 0, 40, 40, 0, 0, 0, 0, 1, 0, 80, 80, 0, 1)}',
    'h1{transform:matrix3d(20,20,0,0,40,40,0,0,0,0,1,0,80,80,0,1)}'
  )
);

test(
  'keeps rotateZ()',
  processCss('h1{transform:rotateZ(180deg)}', 'h1{transform:rotatez(180deg)}')
);

test(
  'should shorten rotate3d(1, 0, 0, a) to rotateX(a)',
  processCss(
    'h1{transform:rotate3d(1, 0, 0, 20deg)}',
    'h1{transform:rotatex(20deg)}'
  )
);

test(
  'should shorten rotate3d(0, 1, 0, a) to rotateY(a)',
  processCss(
    'h1{transform:rotate3d(0, 1, 0, 20deg)}',
    'h1{transform:rotatey(20deg)}'
  )
);

test(
  'keeps z-axis rotate3d()',
  processCss(
    'h1{transform:rotate3d(0, 0, 1, 20deg)}',
    'h1{transform:rotate3d(0,0,1,20deg)}'
  )
);

test(
  'should shorten scale(sx, sy) to scale(sx)',
  processCss('h1{transform:scale(1.5, 1.5)}', 'h1{transform:scale(1.5)}')
);

test(
  'should shorten scale(sx, 1) to scaleX(sx)',
  processCss('h1{transform:scale(1.5, 1)}', 'h1{transform:scalex(1.5)}')
);

test(
  'should shorten scale(1, sy) to scaleY(sy)',
  processCss('h1{transform:scale(1, 1.5)}', 'h1{transform:scaley(1.5)}')
);

test(
  'should shorten scale3d(1, 1, sz) to scaleZ(sz)',
  processCss('h1{transform:scale3d(1, 1, 1.5)}', 'h1{transform:scalez(1.5)}')
);

test(
  'should not shorten translate(tx, ty) to translate(tx)',
  processCss('h1{transform:translate(5, 5)}', 'h1{transform:translate(5,5)}')
);

test(
  'should shorten translate(tx, 0) to translate(tx)',
  processCss('h1{transform:translate(5, 0)}', 'h1{transform:translate(5)}')
);

test(
  'should shorten translate(0, ty) to translateY(ty)',
  processCss('h1{transform:translate(0, 5)}', 'h1{transform:translatey(5)}')
);

test(
  'should shorten translate3d(0, 0, tz) to translateZ(tz)',
  processCss(
    'h1{transform:translate3d(0, 0, 2)}',
    'h1{transform:translatez(2)}'
  )
);

test(
  'should work with vendor prefixes',
  processCss(
    'h1{-webkit-transform:translate3d(0, 0, 0)}',
    'h1{-webkit-transform:translatez(0)}'
  )
);
