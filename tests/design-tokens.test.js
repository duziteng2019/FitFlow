const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const projectRoot = path.join(__dirname, '..');

function walk(directory) {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      if (['node_modules', 'dataset-ref', 'wger-preview', 'docs', 'tests'].includes(entry.name)) {
        return [];
      }
      return walk(fullPath);
    }
    return [fullPath];
  });
}

const styleFiles = walk(projectRoot).filter(file => file.endsWith('.wxss'));
const pageStyles = styleFiles.filter(file => path.basename(file) !== 'app.wxss' &&
  path.basename(file) !== 'icons.wxss' &&
  !file.endsWith(path.join('custom-tab-bar', 'index.wxss')) &&
  !file.endsWith(path.join('components', 'app-header', 'app-header.wxss')));

test('global styles expose semantic design tokens', () => {
  const source = fs.readFileSync(path.join(projectRoot, 'app.wxss'), 'utf8');
  [
    '--ff-color-background',
    '--ff-color-surface',
    '--ff-color-text',
    '--ff-color-text-secondary',
    '--ff-color-brand',
    '--ff-color-on-brand',
    '--ff-color-accent',
    '--ff-color-border'
  ].forEach(token => assert.match(source, new RegExp(token + ':')));
});

test('shipped styles contain no gradients, glass effects, or text shadows', () => {
  styleFiles.forEach(file => {
    const source = fs.readFileSync(file, 'utf8');
    assert.doesNotMatch(source, /gradient\(/i, file);
    assert.doesNotMatch(source, /backdrop-filter/i, file);
    assert.doesNotMatch(source, /text-shadow/i, file);
  });
});

test('page styles consume tokens instead of defining raw colors', () => {
  pageStyles.forEach(file => {
    const source = fs.readFileSync(file, 'utf8');
    assert.doesNotMatch(source, /#[0-9a-f]{3,8}\b/i, file);
    assert.doesNotMatch(source, /rgba?\(/i, file);
  });
});

test('page templates do not request gradient or hue variants', () => {
  const templates = walk(projectRoot).filter(file => file.endsWith('.wxml'));
  templates.forEach(file => {
    const source = fs.readFileSync(file, 'utf8');
    assert.doesNotMatch(source, /ff-gradient|ff-grad-|\{\{[^}]*\.hue[^}]*\}\}/, file);
  });
});

test('custom tab bar has an explicit fixed height and opaque background', () => {
  const source = fs.readFileSync(path.join(projectRoot, 'custom-tab-bar/index.wxss'), 'utf8');
  assert.match(source, /height:\s*112rpx/);
  assert.match(source, /background-color:\s*var\(--ff-color-surface,\s*#FFFFFF\)/i);
  assert.match(source, /border-top:\s*2rpx solid var\(--ff-color-border,\s*#DCE2DE\)/i);
});

test('all pages use the shared custom header without a native divider', () => {
  const appConfig = JSON.parse(fs.readFileSync(path.join(projectRoot, 'app.json'), 'utf8'));
  assert.equal(appConfig.window.navigationStyle, 'custom');
  assert.equal(appConfig.usingComponents['app-header'], '/components/app-header/app-header');

  const pageTemplates = walk(projectRoot).filter(file => {
    return file.endsWith('.wxml') &&
      (file.includes(path.join('pages', '')) || file.includes(path.join('packageNutrition', 'pages')));
  });
  pageTemplates.forEach(file => {
    assert.match(fs.readFileSync(file, 'utf8'), /<app-header\b/, file);
  });

  const headerStyle = fs.readFileSync(
    path.join(projectRoot, 'components/app-header/app-header.wxss'),
    'utf8'
  );
  const headerBlock = headerStyle.match(/\.app-header\s*\{([\s\S]*?)\}/);
  assert.ok(headerBlock);
  assert.match(headerBlock[1], /background-color:\s*var\(--ff-color-brand,\s*#0F6B50\)/i);
  assert.doesNotMatch(headerBlock[1], /border-bottom/i);
});

test('page styles use the shared spacing and radius scales', () => {
  pageStyles.forEach(file => {
    const source = fs.readFileSync(file, 'utf8');
    const smallFonts = [...source.matchAll(/font-size:\s*(\d+)rpx/g)]
      .map(match => Number(match[1]))
      .filter(size => size < 24);
    assert.deepEqual(smallFonts, [], file);

    const largeRadii = [...source.matchAll(/border-radius:\s*(\d+)rpx/g)]
      .map(match => Number(match[1]))
      .filter(size => size > 20);
    assert.deepEqual(largeRadii, [], file);
  });
});

test('tab pages share the global gutter and bottom navigation clearance', () => {
  ['pages/index/index.wxss', 'pages/plans/plans.wxss', 'pages/favorites/favorites.wxss', 'pages/profile/profile.wxss']
    .forEach(file => {
      const source = fs.readFileSync(path.join(projectRoot, file), 'utf8');
      assert.match(source, /padding:\s*0 var\(--ff-page-gutter\)/);
      assert.match(source, /\.safe-bottom\s*\{\s*height:\s*var\(--ff-tabbar-clearance\)/);
    });
});
