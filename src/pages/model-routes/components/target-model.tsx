import ProviderLogo from '@/pages/maas-provider/components/provider-logo';
import { AutoTooltip, Cascader } from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { Flex } from 'antd';
import type { RouteTargetFormItem } from '../config/types';
import TargetPerformance from '../forms/target-performance';
import useTargetPicker from '../hooks/use-target-picker';
import type useTargetSourceModels from '../hooks/use-target-source-models';
import { sourcePath } from '../utils/target-roles';
import ReplicaCount from './replica-count';

type Sources = ReturnType<typeof useTargetSourceModels>['sourceModels'];

export function targetDetails(target: RouteTargetFormItem, sources: Sources) {
  const [sourceId, value] = sourcePath(target);
  const source = sources.find((item) => item.value === sourceId);
  const model = source?.children?.find((item) => item.value === value);
  const replicas = model?.replicaCounts;
  return {
    provider: String(
      source?.label ??
        (target.provider_id != null ? `#${target.provider_id}` : '')
    ),
    name: String(target.overridden_model_name || model?.label || ''),
    providerType: source?.providerType,
    model,
    ready: replicas ? replicas.ready > 0 : undefined
  };
}

interface PickerProps {
  sources: Sources;
  targets: RouteTargetFormItem[];
  current?: RouteTargetFormItem;
  onPick: (target: RouteTargetFormItem) => void;
  editing?: boolean;
}

function Option({ data }: { data: Sources[number] }) {
  return (
    <Flex align="center" gap={4} style={{ minWidth: 0 }}>
      {data.providerType && <ProviderLogo provider={data.providerType} />}
      <AutoTooltip ghost minWidth={0} style={{ flex: 1 }}>
        {data.label}
      </AutoTooltip>
      {data.isLora && (
        <span
          style={{
            color: 'var(--ant-color-text-tertiary)',
            fontSize: 'var(--ant-font-size-sm)'
          }}
        >
          [LoRA]
        </span>
      )}
      {data.data?.model_id != null && (
        <ReplicaCount counts={data.replicaCounts} />
      )}
    </Flex>
  );
}

function displayPath(labels: string[]) {
  return (
    <AutoTooltip ghost minWidth={0}>
      {labels.join(' / ')}
    </AutoTooltip>
  );
}

export function TargetModelPicker({
  sources,
  targets,
  current,
  onPick,
  editing
}: PickerProps) {
  const intl = useIntl();
  const selected = sourcePath(current);
  const used = new Set(
    targets.map((target) => JSON.stringify(sourcePath(target)))
  );
  used.delete(JSON.stringify(selected));
  const options = sources
    .map((source) => ({
      ...source,
      children: source.children?.filter(
        (child) => !used.has(JSON.stringify([source.value, child.value]))
      )
    }))
    .filter((source) => source.children?.length);
  const picker = useTargetPicker(options, selected);
  const providerType = sources.find(
    (source) => source.value === selected[0]
  )?.providerType;
  const placeholder = intl.formatMessage({
    id: 'routes.form.target.searchModel'
  });
  return (
    <Cascader
      {...picker}
      size="small"
      style={{ width: '100%' }}
      alwaysFocus
      aria-label={placeholder}
      showSearch
      allowClear={false}
      autoFocus={editing}
      defaultOpen={editing}
      placeholder={placeholder}
      prefix={
        providerType ? <ProviderLogo provider={providerType} /> : undefined
      }
      options={options}
      onChange={(_value, path: any[]) => {
        const data = path?.[1]?.data;
        if (!data) return;
        onPick({
          model_id: data.model_id,
          provider_id: data.provider_id,
          overridden_model_name: data.overridden_model_name ?? null
        });
      }}
      displayRender={displayPath}
      optionNode={Option}
    />
  );
}

export function TargetModel({
  target,
  details,
  className,
  onEdit
}: {
  target: RouteTargetFormItem;
  details: ReturnType<typeof targetDetails>;
  className: string;
  onEdit: () => void;
}) {
  const { model, provider, providerType, name } = details;
  const label = [provider, name || `#${target.model_id}`]
    .filter(Boolean)
    .join(' / ');
  return (
    <Flex align="center" gap={8} style={{ minWidth: 0 }}>
      {providerType && <ProviderLogo provider={providerType} />}
      <AutoTooltip ghost minWidth={0} title={label}>
        <button
          type="button"
          onClick={onEdit}
          style={{
            background: 'none',
            border: 0,
            cursor: 'pointer',
            padding: 0,
            color: 'inherit',
            maxWidth: '100%',
            whiteSpace: 'nowrap',
            textOverflow: 'ellipsis',
            overflow: 'hidden',
            font: 'inherit'
          }}
        >
          {label}
        </button>
      </AutoTooltip>
      {target.model_id != null && (
        <Flex gap={2} align="center" style={{ flexShrink: 0 }}>
          <ReplicaCount counts={model?.replicaCounts} />
          {model && (
            <TargetPerformance
              key={model.value}
              modelId={target.model_id}
              isPD={!!model.isPD}
              className={className}
            />
          )}
        </Flex>
      )}
    </Flex>
  );
}
