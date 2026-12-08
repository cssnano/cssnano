import { describe, test } from 'node:test';
import {
  processCSSFactory,
  oneStagePlugin,
} from '../../../../util/testHelpers.js';
import minifyParams from '../../src/plugins/postcss-minify-params/index.js';

const plugin = oneStagePlugin(minifyParams);
const { processCSS, passthroughCSS } = processCSSFactory(plugin);

describe('Lowercase @media names', () => {
  test(
    'should lowercase a media type, since media types compare ASCII-case-insensitively',
    processCSS('@media SCREEN{h1{color:red}}', '@media screen{h1{color:red}}')
  );

  test(
    'should lowercase a media feature name, since feature names compare ASCII-case-insensitively',
    processCSS(
      '@media (MIN-WIDTH:640px){h1{color:red}}',
      '@media(min-width:640px){h1{color:red}}'
    )
  );

  test(
    'should leave a feature value as written, since only names are lowercased here',
    processCSS(
      '@media (orientation:LANDSCAPE){h1{color:red}}',
      '@media(orientation:LANDSCAPE){h1{color:red}}'
    )
  );

  test(
    'should leave a feature name in range syntax as written, since only a name that opens a top-level feature is lowercased',
    processCSS(
      '@media (600px<=WIDTH){h1{color:red}}',
      '@media(600px<=WIDTH){h1{color:red}}'
    )
  );

  test(
    'should leave a @container name as written, since container names are case-sensitive',
    passthroughCSS('@container SideBar (min-width:400px){h1{color:red}}')
  );
});
