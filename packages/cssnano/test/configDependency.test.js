'use strict';
const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const postcss = require('postcss');
const cssnano = require('../src/index.js');

describe('config file dependency', () => {
  it('emits a dependency message for an explicit config file', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cssnano-config-'));
    const configFile = path.join(dir, 'cssnano.config.js');
    fs.writeFileSync(configFile, 'module.exports = { preset: "default" };');
    const result = await postcss([cssnano({ configFile })]).process(
      'a { color: #ffffff; }',
      { from: path.join(dir, 'input.css') }
    );
    const dependency = result.messages.find(
      (message) => message.type === 'dependency'
    );
    assert.ok(dependency, 'expected a dependency message');
    assert.equal(dependency.file, configFile);
  });
});
