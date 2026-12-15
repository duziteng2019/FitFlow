const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');

test('release build enables JavaScript and template compression', () => {
  const config = JSON.parse(fs.readFileSync(path.join(root, 'project.config.json'), 'utf8'));
  assert.equal(config.setting.minified, true);
  assert.equal(config.setting.minifyWXML, true);
  assert.equal(config.setting.minifyWXSS, true);
});

test('mini program enables required-component lazy injection', () => {
  const app = JSON.parse(fs.readFileSync(path.join(root, 'app.json'), 'utf8'));
  assert.equal(app.lazyCodeLoading, 'requiredComponents');
});

test('tab bar prioritizes training records over favorites', () => {
  const app = JSON.parse(fs.readFileSync(path.join(root, 'app.json'), 'utf8'));
  const paths = app.tabBar.list.map(item => item.pagePath);

  assert.equal(paths.length, 4);
  assert.ok(paths.includes('pages/records/records'));
  assert.ok(!paths.includes('pages/favorites/favorites'));
});

test('shipped page code avoids computed object literals requiring Babel runtime', () => {
  const pageFiles = [
    'pages/index/index.js',
    'pages/favorites/favorites.js',
    'pages/plan-detail/plan-detail.js'
  ];

  pageFiles.forEach(file => {
    const source = fs.readFileSync(path.join(root, file), 'utf8');
    assert.doesNotMatch(source, /setData\s*\(\s*\{\s*\[/);
  });
});
