const callbacks = new Map();
let sharedObserver;

function getSharedObserver() {
  if (sharedObserver || typeof IntersectionObserver === 'undefined') return sharedObserver;

  sharedObserver = new IntersectionObserver(
    entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;

        const callback = callbacks.get(entry.target);
        if (!callback) continue;

        callbacks.delete(entry.target);
        sharedObserver.unobserve(entry.target);
        callback();
      }
    },
    { rootMargin: '100px' }
  );

  return sharedObserver;
}

/**
 * Register an image with the process-wide observer instead of creating one per card.
 * shortcut: one shared observer, enough for the current paged list; use a virtual list before rendering thousands of cards.
 */
export function observeLazyImage(node, onVisible) {
  const observer = getSharedObserver();

  if (!observer) {
    onVisible();
    return () => {};
  }

  callbacks.set(node, onVisible);
  observer.observe(node);

  return () => {
    callbacks.delete(node);
    observer.unobserve(node);
  };
}
