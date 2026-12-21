function findActionButtons(torrentId) {
  if (!/^\d+$/.test(String(torrentId))) return { row: null, buttons: [] };
  const path = `/detail/${torrentId}`;
  const links = document.querySelectorAll(`a[href*="${path}"]`);
  for (const link of links) {
    const url = new URL(link.href);
    if (url.pathname !== path || url.origin !== location.origin) continue;
    const row = link.closest('tr');
    if (!row) continue;
    return {
      row,
      buttons: Array.from(row.querySelectorAll('button')).filter(button => button.querySelector('.ant-btn-icon'))
    };
  }
  return { row: null, buttons: [] };
}

/** Copy the controls while leaving their site-owned nodes and handlers in the list. */
export function mountTorrentActions(torrentId, holder, onUnavailable) {
  let observedRow;
  let previousMarkup;
  const observer = new MutationObserver(refresh);

  function refresh() {
    const { row, buttons } = findActionButtons(torrentId);
    if (row !== observedRow) {
      observer.disconnect();
      observedRow = row;
      if (row) observer.observe(row, { subtree: true, childList: true, attributes: true, characterData: true });
    }

    if (!buttons.length) return false;
    const markup = buttons.map(button => button.outerHTML).join('');
    if (markup === previousMarkup) return buttons.length > 0;
    previousMarkup = markup;
    const copies = buttons.map((button, index) => {
      const copy = button.cloneNode(true);
      copy.removeAttribute('id');
      copy.querySelectorAll('[id]').forEach(element => element.removeAttribute('id'));
      copy.type = 'button';
      if (index === 0) copy.style.margin = '0';
      copy.addEventListener('mousedown', event => event.stopPropagation());
      copy.addEventListener('click', event => {
        event.preventDefault();
        event.stopPropagation();
        // Resolve again because the site can replace a row during a request or page change.
        const source = findActionButtons(torrentId).buttons[index];
        if (!source) {
          onUnavailable();
        } else if (!source.disabled && source.getAttribute('aria-disabled') !== 'true') {
          source.click();
        }
        refresh();
      });
      return copy;
    });
    holder.replaceChildren(...copies);
    return buttons.length > 0;
  }

  if (!refresh()) {
    observer.disconnect();
    onUnavailable();
    return null;
  }
  return () => observer.disconnect();
}
