import assert from 'node:assert/strict';
import { torrentLabels, labelColors, categoryName } from '../src/lib/mteamLabels.js';

assert.deepEqual(torrentLabels(['中字', '4k', 'AI破解', '4k'], '7'), ['中字', '4k', 'AI破解', 'DIY', '中配']);
assert.deepEqual(torrentLabels([], '4'), ['中字']);
const config = { color: '#111111', bgColor: '#222222', colorV2: '#333333', bgColorV2: '#444444', darkColorV2: '#eeeeee', darkBgColorV2: '#555555' };
assert.deepEqual(labelColors(config, false), { color: '#333333', background: '#444444' });
assert.deepEqual(labelColors(config, true), { color: '#eeeeee', background: '#555555' });
assert.deepEqual(labelColors({ color: '#111111', bgColor: '#222222' }, true), { color: '#111111', background: '#222222' });
assert.deepEqual(labelColors(), { color: '', background: '' });
const category = { nameChs: '动画/BluRay', nameCht: '動畫/BluRay', nameEng: 'Anime/BluRay' };
assert.equal(categoryName(category, 'zh-TW'), '動畫/BluRay');
assert.equal(categoryName(category, 'en-US'), 'Anime/BluRay');
assert.equal(categoryName(category, 'zh-CN'), '动画/BluRay');
console.log('M-Team label compatibility and theme tests passed');
