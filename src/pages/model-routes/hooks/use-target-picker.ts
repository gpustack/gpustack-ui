import { createStyles } from 'antd-style';
import { useMemo } from 'react';
import type { SourcePath } from '../utils/target-roles';

const useStyles = createStyles(({ css }) => ({
  popup: css`
    &.ant-cascader-dropdown {
      width: min(584px, calc(100vw - 32px));
      max-width: calc(100vw - 32px);
    }

    &.gpu-selector .ant-cascader-menu {
      min-width: 0;

      &:first-child:not(:only-child) {
        flex: 0 0 min(29%, 168px);
      }

      &:last-child {
        flex: 1 1 0;
      }

      .ant-cascader-menu-item-content {
        min-width: 0;
        padding-inline-end: 0;
      }
    }
  `
}));

// Body placement lets the full model menu extend past a narrow cell without
// being clipped by the target table or the decision-service editor.
export default function useTargetPicker(
  sources: readonly { children?: readonly unknown[] }[],
  [source, model]: SourcePath
) {
  const { styles } = useStyles();
  // Cascader restores the saved branch on a new value reference. A form
  // re-render must not interrupt browsing a different provider.
  const value = useMemo(
    () => (source != null && model != null ? [source, model] : []),
    [source, model]
  );
  // An upward-opening menu is anchored at the bottom. Reserve the tallest
  // column from the first click so switching sources never moves a row.
  const rows = sources.reduce(
    (max, source) => Math.max(max, source.children?.length ?? 0),
    sources.length
  );
  return {
    value,
    // Crossing a neighbouring provider on the way to a model must not
    // replace the column the user just opened.
    expandTrigger: 'click' as const,
    classNames: {
      popup: { root: `cascader-popup-floating gpu-selector ${styles.popup}` }
    },
    styles: {
      popup: {
        list: {
          height: rows
            ? `min(42vh, calc(${rows} * (1lh + 10px) + 2 * var(--ant-padding-xxs)))`
            : undefined
        },
        listItem: {
          padding: '5px 10px',
          width: '100%',
          maxWidth: 'none',
          boxSizing: 'border-box' as const
        }
      }
    }
  };
}
