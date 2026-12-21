import assert from 'node:assert/strict';

const observed = new Set();
let instanceCount = 0;
let observerCallback;

global.IntersectionObserver = class {
  constructor(callback, options) {
    instanceCount += 1;
    observerCallback = callback;
    assert.equal(options.rootMargin, '100px');
  }
  observe(node) { observed.add(node); }
  unobserve(node) { observed.delete(node); }
};

const { observeLazyImage } = await import('../src/lib/lazyImage.js');
const first = {};
const second = {};
let firstLoads = 0;
let secondLoads = 0;

const stopFirst = observeLazyImage(first, () => { firstLoads += 1; });
const stopSecond = observeLazyImage(second, () => { secondLoads += 1; });

assert.equal(instanceCount, 1, 'cards must share one IntersectionObserver');
assert.equal(observed.size, 2);

observerCallback([
  { target: first, isIntersecting: true },
  { target: second, isIntersecting: false }
]);

assert.equal(firstLoads, 1);
assert.equal(secondLoads, 0);
assert.equal(observed.has(first), false);
assert.equal(observed.has(second), true);

stopFirst();
stopSecond();
assert.equal(observed.size, 0);

console.log('✅ shared lazy-image observer tests passed');
