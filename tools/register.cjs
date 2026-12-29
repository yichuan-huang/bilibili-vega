// Exercise the same modules in Node before and after each migration batch.
const path = require('node:path');
const fs = require('node:fs');
const babel = require('@babel/core');
const root = path.resolve(__dirname, '..') + path.sep;
const original = require.extensions['.js'];
function compile(mod, filename) {
  if (!filename.startsWith(root) || filename.includes('/node_modules/'))
    return original(mod, filename);
  const result = babel.transformFileSync(filename, {
    configFile: false,
    babelrc: false,
    presets: [['@babel/preset-typescript', { allExtensions: true, isTSX: true }]],
    plugins: ['@babel/plugin-transform-react-jsx', '@babel/plugin-transform-modules-commonjs'],
  });
  mod._compile(result.code, filename);
}
for (const ext of ['.js', '.ts', '.tsx']) require.extensions[ext] = compile;
for (const folder of ['', 'cast', 'src/media', 'src/i18n', 'upstream']) {
  const names = fs.readdirSync(path.join(root, folder));
  for (const name of names) {
    if (
      /\.js$/.test(name) &&
      names.some((v) => v === name.slice(0, -3) + '.ts' || v === name.slice(0, -3) + '.tsx')
    ) {
      throw Error('Ambiguous module ' + path.join(folder, name));
    }
  }
}
