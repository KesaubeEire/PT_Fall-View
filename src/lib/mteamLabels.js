/** Keep labels from both API generations, including tags added by the site. */
export function torrentLabels(labelsNew = [], flags = 0) {
  const labels = [...labelsNew];
  for (const [bit, tag] of [[1, 'DIY'], [2, '中配'], [4, '中字']]) {
    if ((Number(flags) & bit) && !labels.includes(tag)) labels.push(tag);
  }
  return [...new Set(labels)];
}

export function labelColors(config = {}, dark = false) {
  return {
    color: (dark ? config.darkColorV2 : config.colorV2) || config.colorV2 || config.color || '',
    background: (dark ? config.darkBgColorV2 : config.bgColorV2) || config.bgColorV2 || config.bgColor || ''
  };
}

export function categoryName(category, language) {
  if (!category) return '';
  if (/^en/i.test(language)) return category.nameEng || category.nameChs || '';
  if (/TW|HK|Hant/i.test(language)) return category.nameCht || category.nameChs || '';
  return category.nameChs || category.nameCht || '';
}
