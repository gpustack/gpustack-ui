import ProviderLogo from '@/pages/maas-provider/components/provider-logo';
import { DeleteOutlined, QuestionCircleOutlined } from '@ant-design/icons';
import {
  AutoTooltip,
  ChildGridOptions,
  DropdownButtons,
  ExpandedRowGrid,
  StatusDot,
  ThemeTag
} from '@gpustack/core-ui';
import { Link, useIntl } from '@umijs/max';
import { Flex, Tag, Tooltip } from 'antd';
import dayjs from 'dayjs';
import React from 'react';
import styled from 'styled-components';
import { TargetStatus } from '../config';
import type { RouteObservation } from '../config/observations';
import { RouteTarget } from '../config/types';
import { useObservationText } from '../hooks/use-observation-text';

import { poolReplicas } from '../services/replicas';
import { fallbackCodeLabel } from '../utils/fallback-target';
import ReplicaCount from './replica-count';

const FilesTag = styled(Tag)`
  cursor: pointer;
  display: flex;
  align-items: center;
  margin-inline: 4px 0;
  transform: scale(0.9);
  border-radius: 12px;
`;

type SharedGrid = Pick<
  ChildGridOptions,
  'gridTemplate' | 'prefixWidth' | 'columns'
> & { control?: RouteObservation['control'] };

interface ProviderModelProps extends SharedGrid {
  dataList: RouteTarget[];
  onSelect: (val: any, record: any) => void;
  sourceModels: any[];
  modelList?: Global.BaseOption<number>[];
}

interface TargetItemProps extends SharedGrid {
  onSelect: (val: any, record: any) => void;
  data: RouteTarget;
  sourceModels: any[];
  modelList?: Global.BaseOption<number>[];
}

export const childActionList = [
  {
    key: 'delete',
    label: 'common.button.delete',
    icon: <DeleteOutlined />,
    props: {
      danger: true
    }
  }
];

const RouteItem: React.FC<TargetItemProps> = ({
  onSelect,
  data,
  control,
  sourceModels,
  modelList,
  gridTemplate,
  prefixWidth = 0,
  columns
}) => {
  const intl = useIntl();

  const t = useObservationText();
  const role = data.fallback_status_codes?.length ? 'backup' : 'primary';
  const visible = columns?.map((c) => c.dataIndex) ?? [];
  const showTime = visible.at(-2) === 'created_at';
  const middle = visible.length - (showTime ? 3 : 2);
  const independent =
    middle < 3 || visible[0] !== 'name' || visible.at(-1) !== 'operations';
  const ready = data.state === 'active';
  const source = sourceModels.find(
    (item) => item.value === (data.model_id ? 'deployments' : data.provider_id)
  );
  const modelName =
    data.overridden_model_name ||
    modelList?.find((item) => item.value === data.model_id)?.label;
  const link = data.model_id
    ? `/models/deployments/detail?id=${data.model_id}`
    : `/gateway/providers?provider_id=${data.provider_id}`;
  const label = data.model_id
    ? modelName || t('model')
    : modelName || source?.label || t('provider');
  const providerName = data.provider_id && modelName ? source?.label : null;
  return (
    <ExpandedRowGrid
      gridTemplate={
        independent
          ? 'minmax(170px,5fr) minmax(190px,6fr) minmax(110px,4fr) minmax(95px,3fr) 100px'
          : gridTemplate
      }
      prefixWidth={prefixWidth}
      independentGrid={independent}
      style={{ color: 'var(--ant-color-text-secondary)' }}
    >
      <ExpandedRowGrid.Cell span={1}>
        <Flex vertical style={{ minWidth: 0, width: '100%' }}>
          <AutoTooltip ghost>{data.name}</AutoTooltip>
          <Flex align="center" gap="var(--ant-margin-xxs)">
            <ThemeTag>{t(role)}</ThemeTag>
            {!!data.overridden_model_name && !!data.model_id && (
              <FilesTag color="purple" variant="outlined">
                LoRA
              </FilesTag>
            )}
          </Flex>
        </Flex>
      </ExpandedRowGrid.Cell>
      <ExpandedRowGrid.Cell span={independent ? 1 : middle - 2}>
        <Flex align="center" gap="small" style={{ minWidth: 0, width: '100%' }}>
          {source && (
            <ProviderLogo
              provider={source.providerType}
              style={{ flexShrink: 0 }}
            />
          )}
          <Flex vertical style={{ minWidth: 0, flex: 1 }}>
            <Link
              to={link}
              aria-label={
                providerName ? `${providerName} / ${label}` : undefined
              }
            >
              <AutoTooltip ghost>{label}</AutoTooltip>
            </Link>
            {data.model_id != null && !data.provider_id && (
              <ReplicaCount
                counts={poolReplicas(
                  control?.[role].deployments,
                  data.model_id
                )}
              />
            )}
            {providerName && (
              <AutoTooltip
                ghost
                style={{ fontSize: 'var(--ant-font-size-sm)' }}
              >
                {providerName}
              </AutoTooltip>
            )}
          </Flex>
        </Flex>
      </ExpandedRowGrid.Cell>
      <ExpandedRowGrid.Cell span={1}>
        {role === 'backup' ? (
          <Tooltip
            title={t('fallbackHint', {
              codes: fallbackCodeLabel(intl.locale, data.fallback_status_codes)
            })}
          >
            <Flex component="span" align="center" gap={4} tabIndex={0}>
              {t('failover')}
              <QuestionCircleOutlined
                style={{
                  color: 'var(--ant-color-text-tertiary)',
                  fontSize: 12
                }}
              />
            </Flex>
          </Tooltip>
        ) : data.weight > 0 ? (
          intl.formatMessage({ id: 'routes.form.target.weight' }) +
          ' ' +
          data.weight
        ) : (
          '—'
        )}
      </ExpandedRowGrid.Cell>
      <ExpandedRowGrid.Cell span={1}>
        <Tooltip
          title={data.provider_id ? t('external_unverified') : undefined}
        >
          <span>
            <StatusDot
              statusValue={{
                status:
                  ready && data.provider_id
                    ? 'inactive'
                    : TargetStatus[data.state],
                text: t(
                  ready ? (data.provider_id ? 'enabled' : 'ready') : 'unready'
                )
              }}
            />
          </span>
        </Tooltip>
      </ExpandedRowGrid.Cell>
      {!independent && showTime && (
        <ExpandedRowGrid.Cell span={1}>
          <AutoTooltip ghost minWidth={20}>
            {dayjs(data.created_at).format('YYYY-MM-DD HH:mm:ss')}
          </AutoTooltip>
        </ExpandedRowGrid.Cell>
      )}
      <ExpandedRowGrid.Cell span={1} style={{ height: '100%' }}>
        <DropdownButtons
          items={childActionList}
          onSelect={(val) => onSelect(val, data)}
        ></DropdownButtons>
      </ExpandedRowGrid.Cell>
    </ExpandedRowGrid>
  );
};

const RouteTargets: React.FC<ProviderModelProps> = ({
  dataList,
  control,
  onSelect,
  modelList,
  sourceModels,
  gridTemplate,
  prefixWidth,
  columns
}) => {
  // Preserve the server order within each role, even when the newest
  // target is the standby and arrives first.
  const ordered = [...dataList].sort(
    (a, b) =>
      Number(!!a.fallback_status_codes?.length) -
      Number(!!b.fallback_status_codes?.length)
  );
  return (
    <div>
      {ordered.map((item) => (
        <RouteItem
          data={item}
          control={control}
          key={item.id}
          onSelect={onSelect}
          sourceModels={sourceModels}
          modelList={modelList}
          gridTemplate={gridTemplate}
          prefixWidth={prefixWidth}
          columns={columns}
        ></RouteItem>
      ))}
    </div>
  );
};

export default RouteTargets;
