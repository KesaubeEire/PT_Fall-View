import assert from 'node:assert/strict';
import fs from 'node:fs';

const source = fs.readFileSync(new URL('../src/views/Entry_Mteam.svelte', import.meta.url), 'utf8');

assert.match(source, /let shield = contentNode\.querySelector\('#_shield'\)/, 'must reuse the existing shield after SPA updates');
assert.match(source, /let fallHolder = contentNode\.querySelector\('#_fallHolder'\)/, 'must reuse the existing waterfall holder');
assert.match(source, /Fall_DOM\.parentNode !== fallHolder/, 'must reattach the waterfall DOM to the current route container');
assert.match(source, /child\.id !== '_shield' && child\.id !== '_fallHolder'/, 'plugin nodes must never be hidden as original table content');

console.log('✅ route/category refresh regression tests passed');
