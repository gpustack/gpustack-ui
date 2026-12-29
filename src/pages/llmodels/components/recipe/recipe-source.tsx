import { ExportOutlined } from '@ant-design/icons';
import { useIntl } from '@umijs/max';
import {
  RecipeOrigin,
  recipeSourceGroup,
  recipeSourceLabel
} from '../../config/recipes';

interface Props {
  origin: RecipeOrigin;
  linkOnly?: boolean;
  className?: string;
}

function sourceLink(url: RecipeOrigin['url']) {
  if (!url || !/^https?:\/\//i.test(url)) return;
  try {
    const link = new URL(url);
    return link.username || link.password ? undefined : link.href;
  } catch {
    return;
  }
}

export default function RecipeSource({ origin, linkOnly, className }: Props) {
  const intl = useIntl();
  const { source, contributor } = origin;
  const url = sourceLink(origin.url);
  const showName = contributor && /^[a-z0-9]+(-[a-z0-9]+)*$/i.test(contributor);
  if (source === 'gpustack-recipes' && (origin.community || showName)) {
    return (
      <span className={className}>
        {recipeSourceLabel('community', intl.formatMessage)}
        {showName && (
          <>
            {' '}
            <span
              style={{
                display: 'inline-block',
                maxWidth: '100%',
                overflowWrap: 'anywhere'
              }}
            >
              (
              <a
                href={url ?? `https://github.com/${contributor}`}
                target="_blank"
                rel="noreferrer"
              >
                @{contributor}
              </a>
              )
            </span>
          </>
        )}
      </span>
    );
  }

  if (linkOnly && !url) return null;
  const label = recipeSourceLabel(
    linkOnly ? source : recipeSourceGroup(source),
    intl.formatMessage
  );
  if (!linkOnly) return <span className={className}>{label}</span>;
  return (
    <a href={url} target="_blank" rel="noreferrer" className={className}>
      {intl.formatMessage({ id: 'models.recipe.from' }, { source: label })}{' '}
      <ExportOutlined />
    </a>
  );
}
