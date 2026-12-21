import { get, writable } from 'svelte/store';
import { _mt_label, _mt_categories } from '@/stores';
import { __JsonParse, Tool_Watch_Dom } from './tools';

export const mtTagPresentation = writable({ scope: '', dark: false, language: 'zh-CN' });
export const mtLabelConfig = writable({});

const categoryThemeCache = new Map();

/** Reuse the site's rendered category colors, once per category and theme. */
export function applyCategoryTheme(node, options) {
  function update({ category, presentation }) {
    if (!category) return;
    const card = node.closest('.card_holder');
    if (!card) return;
    const key = `${category.id}:${category.parent}:${presentation.scope}:${presentation.dark}`;
    let colors = categoryThemeCache.get(key);
    if (!colors) {
      const style = getComputedStyle(node);
      colors = { background: style.backgroundColor, color: style.color };
      if (colors.background === 'rgba(0, 0, 0, 0)' || colors.background === 'transparent') return;
      categoryThemeCache.set(key, colors);
    }
    card.style.setProperty('--pt-category-bg', colors.background);
    card.style.setProperty('--pt-category-color', colors.color);
  }
  update(options);
  return { update };
}

const parseJSON = value => {
  if (typeof value !== 'string') return value;
  try {
    return JSON.parse(value);
  } catch {
    return undefined;
  }
};

_mt_label.subscribe(value => {
  const entries = Object.values(parseJSON(value) || {});
  mtLabelConfig.set(Object.fromEntries(entries.filter(item => typeof item?.tag === 'string').map(item => [item.tag, item])));
});

function saveChanged(store, value) {
  if (value && typeof value === 'object' && JSON.stringify(get(store)) !== JSON.stringify(value)) store.set(value);
}

export function refreshTagPresentation() {
  const tag = document.querySelector('#root .ant-tag');
  const scope = tag ? [...tag.classList].filter(name => name.startsWith('css-')).join(' ') : get(mtTagPresentation).scope;
  const next = { scope, dark: document.documentElement.dataset.theme === 'dark', language: document.documentElement.lang };
  if (JSON.stringify(get(mtTagPresentation)) !== JSON.stringify(next)) mtTagPresentation.set(next);
}

export function refreshSiteConfig() {
  const persisted = parseJSON(localStorage.getItem('persist:persist'));
  const sysinfo = parseJSON(persisted?.sysinfo);
  const categories = __JsonParse(parseJSON(sysinfo?.categoryList)?.categorys);
  saveChanged(_mt_categories, categories);
  if (!Object.keys(get(mtLabelConfig)).length) saveChanged(_mt_label, parseJSON(parseJSON(sysinfo?.sysConf)?.TORRENT_LABEL_CONFIG));
  refreshTagPresentation();
}

/** Listen before installing the API interceptor so early config responses are captured. */
export function watchSiteConfig() {
  let frame = 0;
  const scheduleRefresh = () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(refreshSiteConfig);
  };
  const receive = event => {
    if (event.detail.status < 200 || event.detail.status >= 300) return;
    const response = parseJSON(event.detail.data);
    const config = response?.data ?? response;
    saveChanged(_mt_label, parseJSON(config?.TORRENT_LABEL_CONFIG));
    scheduleRefresh();
  };
  const events = ['res>POST->/system/getConf', 'res>POST->/system/sysConf'];
  events.forEach(name => window.addEventListener(name, receive));
  window.addEventListener('res>POST->/search', scheduleRefresh);
  const observer = new MutationObserver(refreshTagPresentation);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'lang', 'class'] });
  const stopWaiting = Tool_Watch_Dom('#root .ant-tag', refreshTagPresentation);
  refreshSiteConfig();
  return () => {
    cancelAnimationFrame(frame);
    observer.disconnect();
    stopWaiting();
    events.forEach(name => window.removeEventListener(name, receive));
    window.removeEventListener('res>POST->/search', scheduleRefresh);
  };
}
