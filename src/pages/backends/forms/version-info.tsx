import {
  AutoTooltip,
  BaseSelect,
  CopyButton,
  ThemeTag
} from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { Empty, Typography } from 'antd';
import { createStyles } from 'antd-style';
import { useState } from 'react';
import styled from 'styled-components';
import {
  BackendSourceLabelMap,
  BackendSourceValueMap,
  frameworks,
  getGpuColor,
  TagColorMap
} from '../config';
import { VersionListItem } from '../config/types';
const ItemWrapper = styled.div`
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 8px;
  width: 100%;
  border: 1px solid var(--ant-color-border);
  border-radius: var(--border-radius-lg);
  padding: 12px 16px;
  &:hover {
    background-color: var(--ant-color-fill-tertiary);
  }
  .title {
    width: 100%;
    justify-content: space-between;
    display: flex;
    align-items: center;
    font-weight: var(--font-weight-medium);
  }
`;

const RowWrapper = styled.div`
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 4px;
  .label {
    color: var(--ant-color-text-tertiary);
  }
  .drivers {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }
`;

const InfoItem = styled.div`
  display: grid;
  align-items: center;
  grid-template-columns: max-content minmax(0, 1fr);
  gap: 8px;
  .label {
    color: var(--ant-color-text-tertiary);
  }
`;

const useStyles = createStyles(({ token, css }) => ({
  withRoleImages: css`
    width: 100%;
  `,
  roleImages: css`
    min-width: 0;
    display: grid;
    gap: ${token.marginXXS}px;
    .image-variant {
      min-width: 0;
      display: grid;
    }
    .image-platforms {
      color: ${token.colorTextTertiary};
      font-size: ${token.fontSizeSM}px;
    }
  `
}));

const ListWrapper = styled.div`
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 16px;
  width: 100%;
`;

const FilterBox = styled.div`
  position: sticky;
  top: 0;
  width: 100%;
  z-index: 100;
  margin-block: 16px;
  background-color: var(--ant-color-bg-container);
`;

interface VersionItemProps {
  data: VersionListItem;
  routerOnly?: boolean;
}

export const VersionItem: React.FC<VersionItemProps> = ({
  data,
  routerOnly
}) => {
  const intl = useIntl();
  const { styles } = useStyles();
  const roleImages = new Map<string, Set<string>>();
  for (const { image, platform } of data.role_images ?? []) {
    const platforms = roleImages.get(image) ?? new Set<string>();
    platforms.add(platform);
    roleImages.set(image, platforms);
  }

  const renderSource = () => {
    const source = data.is_built_in
      ? BackendSourceLabelMap[BackendSourceValueMap.BUILTIN] || ''
      : BackendSourceLabelMap[data.backend_source || ''] || '';
    if (!source) {
      return null;
    }
    return (
      <ThemeTag
        color={
          TagColorMap[
            data.is_built_in
              ? BackendSourceValueMap.BUILTIN
              : data.backend_source || ''
          ]
        }
        className="font-400"
        variant="outlined"
        style={{
          borderRadius: 'var(--ant-border-radius)',
          margin: 0,
          width: 'max-content'
        }}
      >
        {intl.formatMessage({
          id: source
        })}
      </ThemeTag>
    );
  };
  return (
    <ItemWrapper>
      <div className="title">
        <span>{data.version_no}</span>
        {renderSource()}
        {!data.is_built_in && data.is_default && (
          <ThemeTag
            color="geekblue"
            className="font-400"
            style={{ marginRight: 0 }}
          >
            {intl.formatMessage({ id: 'backend.isDefault' })}
          </ThemeTag>
        )}
      </div>
      <RowWrapper
        className={roleImages.size ? styles.withRoleImages : undefined}
      >
        {roleImages.size > 0 && (
          <InfoItem style={{ width: '100%', alignItems: 'start' }}>
            <span className="label">
              {intl.formatMessage({ id: 'backend.imageName' })}:
            </span>
            <div className={styles.roleImages}>
              {[...roleImages].map(([image, platforms]) => (
                <div className="image-variant" key={image}>
                  <CopyButton text={image} type="link">
                    {image}
                  </CopyButton>
                  <span className="image-platforms">
                    {[...platforms].sort().join(' · ')}
                  </span>
                </div>
              ))}
            </div>
          </InfoItem>
        )}
        {data.image_name && roleImages.size === 0 && (
          <InfoItem>
            <span className="label">
              {intl.formatMessage({ id: 'backend.imageName' })}:
            </span>
            <CopyButton text={data.image_name} type="link">
              {data.is_built_in && !routerOnly && !data.kv_conductor
                ? intl.formatMessage({ id: 'backend.versionInfo.autoImage' })
                : data.image_name}
            </CopyButton>
          </InfoItem>
        )}
        {routerOnly && !data.image_name && roleImages.size === 0 && (
          <span>
            {intl.formatMessage({ id: 'backend.router.runnerImage' })}
          </span>
        )}
        {data.kv_conductor && (
          <InfoItem>
            <span className="label">
              {intl.formatMessage({ id: 'backend.kvConductor.platform' })}
            </span>
            <span>{data.kv_conductor.platform}</span>
          </InfoItem>
        )}
        {data.entrypoint && (
          <InfoItem>
            <span className="label">
              {intl.formatMessage({ id: 'backend.replaceEntrypoint' })}:
            </span>
            <AutoTooltip ghost minWidth={20}>
              {data.entrypoint}
            </AutoTooltip>
          </InfoItem>
        )}
        {data.run_command && (
          <InfoItem>
            <span className="label">
              {intl.formatMessage({ id: 'backend.runCommand' })}:
            </span>
            <Typography.Text ellipsis={{ tooltip: data.run_command }}>
              {data.run_command}
            </Typography.Text>
          </InfoItem>
        )}
        {(!routerOnly || !!data.availableFrameworks?.length) && (
          <InfoItem>
            <span className="label">
              {intl.formatMessage({ id: 'backend.framework' })}:
            </span>
            <span className="text drivers">
              {data.availableFrameworks?.map((item) => {
                return (
                  <ThemeTag
                    key={item}
                    style={{ marginRight: 0 }}
                    color={getGpuColor(item)}
                  >
                    {item}
                  </ThemeTag>
                );
              })}
            </span>
          </InfoItem>
        )}
      </RowWrapper>
    </ItemWrapper>
  );
};

const VersionList: React.FC<{
  versionConfigs: VersionListItem[];
  routerOnly?: boolean;
}> = ({ versionConfigs, routerOnly }) => {
  const intl = useIntl();
  const [framework, setFramework] = useState<string>();
  const visibleVersions = framework
    ? versionConfigs.filter((item) =>
        item.availableFrameworks?.includes(framework)
      )
    : versionConfigs;

  const optionRender = (option: any) => {
    const { data } = option;
    return (
      <span>
        {option.label}
        {data.tips ? (
          data.tipLocale ? (
            <span className="text-tertiary m-l-4">{` [${intl.formatMessage({ id: data.tips })}]`}</span>
          ) : (
            <span className="text-tertiary m-l-4">{` [${data.tips}]`}</span>
          )
        ) : null}
      </span>
    );
  };

  return (
    <div>
      <FilterBox>
        <BaseSelect
          allowClear
          placeholder={intl.formatMessage({ id: 'backend.filter.framework' })}
          options={frameworks}
          value={framework}
          style={{ width: '100%' }}
          optionRender={optionRender}
          onChange={setFramework}
        />
      </FilterBox>
      <ListWrapper>
        {visibleVersions.length ? (
          visibleVersions.map((version: VersionListItem, index: number) => {
            return (
              <VersionItem key={index} data={version} routerOnly={routerOnly} />
            );
          })
        ) : (
          <Empty
            style={{ width: '100%' }}
            image={Empty.PRESENTED_IMAGE_SIMPLE}
            description={intl.formatMessage({
              id:
                routerOnly && !versionConfigs.length
                  ? 'backend.router.noRunnerVersion'
                  : 'backend.noVersion'
            })}
          />
        )}
      </ListWrapper>
    </div>
  );
};

export default VersionList;
