import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const source = fs.readFileSync(new URL('../src/component/Masonry.svelte', import.meta.url), 'utf8');

const script = source.match(/<script>([\s\S]*?)<\/script>/)[1]
  .replace(/import .*?from 'svelte';/, '')
  .replaceAll('export let', 'let');
const frames = new Map();
const observed = new Set();
let mount;
let afterUpdate;
let onResize;
let frameId = 0;
let disconnected = false;
const root = { style: {}, children: [], getBoundingClientRect() { return { width: 220 }; } };
const context = vm.createContext({
  afterUpdate(callback) { afterUpdate = callback; },
  onMount(callback) { mount = callback; },
  requestAnimationFrame(callback) {
    frames.set(++frameId, callback);
    return frameId;
  },
  cancelAnimationFrame(id) { frames.delete(id); },
  ResizeObserver: class {
    constructor(callback) { onResize = callback; }
    observe(node) { observed.add(node); }
    unobserve(node) { observed.delete(node); }
    disconnect() { disconnected = true; observed.clear(); }
  },
  root
});
vm.runInContext(script, context);
vm.runInContext('masonry = root; minColWidth = 100; maxColWidth = 200; gap = 10;', context);

function card(height) {
  return { style: {}, height, getBoundingClientRect() { return { height: this.height }; } };
}

function flush() {
  const pending = [...frames.values()];
  frames.clear();
  pending.forEach(callback => callback());
}

function resize(width) {
  onResize([{ target: root, contentRect: { width } }]);
  flush();
}

root.children = [card(100), card(200), card(50), card(80)];
vm.runInContext('items = [{id: 1}, {id: 2}, {id: 3}, {id: 4}];', context);
const destroy = mount();
resize(220);
assert.equal(root.children[0].style.width, '105px');
assert.equal(root.children[2].style.transform, 'translate3d(0px, 110px, 0)');
assert.equal(root.children[3].style.transform, 'translate3d(0px, 170px, 0)');
assert.equal(root.style.height, '250px');

// Image loads share one frame, then downstream cards follow the new real height.
root.children[0].height = 300;
onResize([{ target: root.children[0] }]);
onResize([{ target: root.children[1] }]);
afterUpdate();
assert.equal(frames.size, 1);
flush();
assert.equal(root.children[2].style.transform, 'translate3d(115px, 210px, 0)');
assert.equal(root.children[3].style.transform, 'translate3d(115px, 270px, 0)');

// A root height notification must not schedule a second layout.
onResize([{ target: root, contentRect: { width: 220 } }]);
assert.equal(frames.size, 0);
resize(0);
resize(100);
assert.equal(root.children[1].style.transform, 'translate3d(0px, 310px, 0)');

const removed = root.children.pop();
vm.runInContext('items = items.slice(0, 3);', context);
afterUpdate();
flush();
assert.equal(observed.has(removed), false);
root.children = [];
vm.runInContext('items = [];', context);
afterUpdate();
flush();
assert.equal(root.style.height, '0px');
afterUpdate();
destroy();
assert.equal(frames.size, 0);
assert.equal(disconnected, true);
assert.doesNotMatch(source, /new Image\(\)/, 'layout must preserve lazy image loading');
console.log('✅ shortest-column layout, image resize, frame batching, hide/show, empty list and cleanup passed');
