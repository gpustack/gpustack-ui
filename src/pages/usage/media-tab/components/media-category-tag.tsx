import { categoryConfig } from '@/pages/_components/model-tag';
import { ThemeTag } from '@gpustack/core-ui';
import React from 'react';

interface MediaCategoryTagProps {
  categoryKey: string;
  transparent?: boolean;
  children?: React.ReactNode;
}

const MediaCategoryTag: React.FC<MediaCategoryTagProps> = ({
  categoryKey,
  transparent = false,
  children
}) => {
  const config = categoryConfig[categoryKey];
  if (!config && !children) return null;

  return (
    <ThemeTag
      opacity={1}
      variant="outlined"
      className="gap-4"
      icon={
        config?.icon ? (
          <span
            className="text-secondary"
            style={{ display: 'inline-flex', alignItems: 'center' }}
          >
            {config.icon}
          </span>
        ) : undefined
      }
      style={{
        margin: 0,
        paddingInline: 8,
        borderRadius: 12,
        display: 'inline-flex',
        alignItems: 'center',
        ...(transparent ? { backgroundColor: 'transparent' } : {})
      }}
    >
      {children ?? config?.label}
    </ThemeTag>
  );
};

export default MediaCategoryTag;
