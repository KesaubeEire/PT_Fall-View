<script>
  import { mtLabelConfig, mtTagPresentation, applyCategoryTheme } from '@/lib/mteamSiteConfig';
  import { labelColors } from '@/lib/mteamLabels';

  export let tag = '';
  export let category = null;
  $: colors = labelColors($mtLabelConfig[tag], $mtTagPresentation.dark);
</script>

<span
  use:applyCategoryTheme={{ category, presentation: $mtTagPresentation }}
  class="ant-tag ant-tag-filled mt-default font-semibold {$mtTagPresentation.scope} {category ? `cat-parent-${category.parent} cat-${category.id} ant-tag-selected` : ''}"
  class:uppercase={!category && tag !== 'DoVi' && tag !== 'HDRVi'}
  style:background-color={category ? null : colors.background || null}
  style:color={category ? null : colors.color || null}
>{tag}</span>
