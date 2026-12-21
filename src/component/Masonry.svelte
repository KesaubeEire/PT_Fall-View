<script>
  import { afterUpdate, onMount } from 'svelte';

  /**
   * Lightweight masonry layout used by the torrent cards.
   * The cards keep their own markup and image loading behavior. This component
   * only places them into the shortest column after their real height is known.
   */
  export let items = [];
  export let minColWidth = 330;
  export let maxColWidth = 500;
  export let gap = 20;
  export let animate = false;

  let masonry;
  let layoutFrame = 0;
  let mounted = false;
  let observedNodes = new Set();
  let resizeObserver;
  let containerWidth = 0;

  const itemKey = item => item?.id == null ? item : String(item.id);

  function getColumns(width) {
    return Math.max(1, Math.min(items.length || 1, Math.floor((width + gap) / (minColWidth + gap)) || 1));
  }

  function scheduleLayout() {
    if (!mounted || layoutFrame) return;

    layoutFrame = requestAnimationFrame(() => {
      layoutFrame = 0;
      layout();
    });
  }

  function layout() {
    const nodes = Array.from(masonry.children);
    observeNodes(nodes);
    const width = containerWidth;
    if (!width) return;

    const columns = getColumns(width);
    const availableWidth = width - gap * (columns - 1);
    const columnWidth = Math.min(maxColWidth, availableWidth / columns);
    const gridWidth = columnWidth * columns + gap * (columns - 1);
    const leftOffset = Math.max(0, (width - gridWidth) / 2);
    const heights = new Array(columns).fill(0);

    // Set every width before reading heights so the browser can resolve one layout.
    nodes.forEach(node => {
      const nextWidth = `${columnWidth}px`;
      if (node.style.width !== nextWidth) node.style.width = nextWidth;
    });

    // Read all heights after the width writes so reads do not alternate with writes.
    const cardHeights = nodes.map(node => node.getBoundingClientRect().height);
    let tallest = 0;
    nodes.forEach((node, itemIndex) => {
      let column = 0;
      for (let index = 1; index < columns; index += 1) {
        if (heights[index] < heights[column]) column = index;
      }

      const x = leftOffset + column * (columnWidth + gap);
      const y = heights[column];
      const height = cardHeights[itemIndex];

      const transform = `translate3d(${x}px, ${y}px, 0)`;
      if (node.style.transform !== transform) node.style.transform = transform;
      heights[column] += height + gap;
      tallest = Math.max(tallest, heights[column]);
    });

    const nextHeight = `${Math.max(0, tallest - gap)}px`;
    if (masonry.style.height !== nextHeight) masonry.style.height = nextHeight;
  }

  function observeNodes(nodes) {
    if (!resizeObserver) return;

    const liveNodes = new Set(nodes);
    observedNodes.forEach(node => {
      if (!liveNodes.has(node)) resizeObserver.unobserve(node);
    });
    nodes.forEach(node => {
      if (!observedNodes.has(node)) resizeObserver.observe(node);
    });
    observedNodes = liveNodes;
  }

  afterUpdate(() => {
    scheduleLayout();
  });

  onMount(() => {
    mounted = true;
    resizeObserver = new ResizeObserver(entries => {
      let changed = false;
      entries.forEach(entry => {
        if (entry.target === masonry) {
          const width = entry.contentRect.width;
          if (width === containerWidth) return;
          containerWidth = width;
        }
        changed = true;
      });
      if (changed) scheduleLayout();
    });
    resizeObserver.observe(masonry);
    // Place cards before IntersectionObserver can see every image at the origin.
    containerWidth = masonry.getBoundingClientRect().width;
    layout();

    return () => {
      mounted = false;
      cancelAnimationFrame(layoutFrame);
      resizeObserver.disconnect();
      observedNodes.clear();
    };
  });
</script>

<div bind:this={masonry} class:animate class="masonry">
  {#each items as item (itemKey(item))}
    <div class="masonry-item" data-masonry-item={itemKey(item)}>
      <slot {item} />
    </div>
  {/each}
</div>

<style>
  .masonry {
    position: relative;
    width: 100%;
    min-height: 1px;
    overflow: hidden;
  }

  .masonry-item {
    position: absolute;
    top: 0;
    left: 0;
    box-sizing: border-box;
    contain: layout style;
  }

  .masonry.animate .masonry-item {
    transition: transform 200ms ease;
  }

  @media (prefers-reduced-motion: reduce) {
    .masonry.animate .masonry-item {
      transition: none;
    }
  }
</style>
