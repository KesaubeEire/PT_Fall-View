import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source = fs.readFileSync(new URL('../src/lib/mteamSiteConfig.js', import.meta.url), 'utf8');
const action = source.slice(source.indexOf('const categoryThemeCache'), source.indexOf('const parseJSON')).replace('export function', 'function');
let reads = 0;
const context = vm.createContext({
  getComputedStyle(node) { reads++; return node.colors; }
});
vm.runInContext(action, context);
const apply = vm.runInContext('applyCategoryTheme', context);
function tag(background, color) {
  const properties = {};
  return {
    colors: { backgroundColor: background, color }, properties,
    closest() { return { style: { setProperty(key, value) { properties[key] = value; } } }; }
  };
}
const category = { id: 402, parent: 105 };
const presentation = { scope: 'css-test css-var-r1', dark: false };
const first = tag('rgb(5, 128, 203)', 'rgb(255, 255, 255)');
const result = apply(first, { category, presentation });
assert.equal(first.properties['--pt-category-bg'], first.colors.backgroundColor);
assert.equal(first.properties['--pt-category-color'], first.colors.color);
const second = tag('rgb(0, 0, 0)', 'rgb(0, 0, 0)');
apply(second, { category, presentation });
assert.equal(reads, 1, 'cards in one category share a computed-style read');
assert.equal(second.properties['--pt-category-bg'], first.colors.backgroundColor);
first.colors = { backgroundColor: 'rgb(20, 30, 40)', color: 'rgb(230, 229, 230)' };
result.update({ category, presentation: { ...presentation, dark: true } });
assert.equal(reads, 2);
assert.equal(first.properties['--pt-category-bg'], 'rgb(20, 30, 40)');
const transparent = tag('rgba(0, 0, 0, 0)', 'black');
apply(transparent, { category: { id: 999 }, presentation });
assert.equal(transparent.properties['--pt-category-bg'], undefined, 'unavailable site styles retain card fallback');
assert.doesNotThrow(() => apply(first, { category: null, presentation }));
console.log('Category color inheritance, shared caching, theme updates and fallback passed');
