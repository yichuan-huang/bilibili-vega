// Run only after npm ci in the disposable source copy created by docker/build.sh.
// The lock and the full TypeScript source remain available to check both profiles.
const fs = require('node:fs');
const assert = require('node:assert/strict');

function stageViewer() {
  assert.equal(process.env.VEGA_PROFILE, 'viewer');
  assert.equal(fs.existsSync('.git'), false, 'Refusing to edit a checkout');
  const svg = '[[needs.module]]\nid = "/com.amazon.kepler.svg_3@ISVG_0"\n\n';
  const manifest = fs.readFileSync('manifest.toml', 'utf8');
  assert.equal(manifest.split(svg).length, 2, 'Expected one SVG dependency');
  const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
  // Omit optional modules from Vega autolinking. No lockfile changes or
  // package reinstalls are needed in the build container.
  for (const dep of [
    '@amazon-devices/react-native-svg',
    '@xmldom/xmldom',
    'events',
    'mp4box',
    'pako',
  ]) {
    assert.ok(pkg.dependencies[dep], dep);
    delete pkg.dependencies[dep];
  }
  fs.copyFileSync('src/profile.viewer.ts', 'src/profile.ts');
  fs.writeFileSync('manifest.toml', manifest.replace(svg, ''));
  fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n');
}

if (require.main === module) stageViewer();
