import { PageAction } from '@/config';
import {
  Input as CInput,
  MetadataList,
  Select as SealSelect,
  Switch as SealSwitch,
  useAppUtils
} from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { Form, Input, Segmented, Typography } from 'antd';
import React, { useMemo } from 'react';
import { useFormContext } from '../config/form-context';
import {
  DeploymentVolumeMount,
  DeploymentVolumeMountType
} from '../config/types';
import styles from './volume-mounts-list.module.less';
import {
  hasPathTraversal,
  isForbiddenContainerMountPath,
  isInvalidSubPath,
  isValidDns1123Subdomain,
  normalizePosixPathForCheck
} from './volume-mounts-utils';

const EMPTY_MOUNTS: DeploymentVolumeMount[] = [];

interface VolumeMountItemProps {
  item: DeploymentVolumeMount;
  validated: boolean;
  isKubernetes: boolean;
  duplicateTargets: Set<string>;
  typeOptions: {
    label: string;
    value: DeploymentVolumeMountType;
  }[];
  onChange: (partial: Partial<DeploymentVolumeMount>) => void;
  onTypeChange: (nextType: DeploymentVolumeMountType) => void;
}

const VolumeMountItem: React.FC<VolumeMountItemProps> = ({
  item,
  validated,
  isKubernetes,
  duplicateTargets,
  typeOptions,
  onChange,
  onTypeChange
}) => {
  const intl = useIntl();
  const mountType: DeploymentVolumeMountType =
    item.type === 'pvc' ? 'pvc' : 'host_path';

  const hostPath = (item.host_path || '').trim();
  const normalizedHostPath = normalizePosixPathForCheck(hostPath);
  const claimName = (item.claim_name || '').trim();
  const mountPath = (item.mount_path || '').trim();
  const normalizedTarget = normalizePosixPathForCheck(mountPath);

  const typeStatus =
    validated && mountType === 'pvc' && !isKubernetes
      ? ('error' as const)
      : ('success' as const);
  const hostPathStatus =
    validated &&
    (!hostPath ||
      !hostPath.startsWith('/') ||
      hasPathTraversal(hostPath) ||
      normalizedHostPath === '/')
      ? ('error' as const)
      : ('success' as const);
  const claimNameStatus =
    validated && (!claimName || !isValidDns1123Subdomain(claimName))
      ? ('error' as const)
      : ('success' as const);
  const subPathStatus =
    validated && isInvalidSubPath(item.sub_path)
      ? ('error' as const)
      : ('success' as const);
  const mountPathStatus =
    validated &&
    (!mountPath ||
      !mountPath.startsWith('/') ||
      hasPathTraversal(mountPath) ||
      isForbiddenContainerMountPath(mountPath) ||
      duplicateTargets.has(normalizedTarget))
      ? ('error' as const)
      : ('success' as const);

  return (
    <div className={styles.itemGrid}>
      <div className={styles.typeCell}>
        <SealSelect
          value={mountType}
          status={typeStatus}
          label={intl.formatMessage({
            id: 'models.form.volumeMounts.type'
          })}
          options={typeOptions}
          onChange={(val) => onTypeChange(val as DeploymentVolumeMountType)}
        />
      </div>

      {mountType === 'host_path' ? (
        <div className={styles.fullRightCell}>
          <CInput.Input
            required
            status={hostPathStatus}
            value={item.host_path ?? ''}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
              onChange({ host_path: e.target.value })
            }
            label={intl.formatMessage({
              id: 'models.form.volumeMounts.hostPath'
            })}
            placeholder="/mnt/data"
          />
        </div>
      ) : (
        <>
          <div className={styles.halfCell}>
            <CInput.Input
              required
              status={claimNameStatus}
              value={item.claim_name ?? ''}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                onChange({ claim_name: e.target.value })
              }
              label={intl.formatMessage({
                id: 'models.form.volumeMounts.claimName'
              })}
              placeholder="my-shared-pvc"
            />
          </div>
          <div className={styles.halfCell}>
            <CInput.Input
              status={subPathStatus}
              value={item.sub_path ?? ''}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                onChange({ sub_path: e.target.value })
              }
              label={intl.formatMessage({
                id: 'models.form.volumeMounts.subPath'
              })}
              placeholder="models/qwen"
            />
          </div>
        </>
      )}

      <div className={styles.readonlyCell}>
        <SealSwitch
          isInFormItems={false}
          checked={Boolean(item.read_only)}
          value={Boolean(item.read_only)}
          onChange={(checked) => onChange({ read_only: checked })}
          label={intl.formatMessage({
            id: 'models.form.volumeMounts.readOnly'
          })}
        />
      </div>
      <div className={styles.fullRightCell}>
        <CInput.Input
          required
          status={mountPathStatus}
          value={item.mount_path ?? ''}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
            onChange({ mount_path: e.target.value })
          }
          label={intl.formatMessage({
            id: 'models.form.volumeMounts.mountPath'
          })}
          placeholder="/data/output"
        />
      </div>
    </div>
  );
};

interface VolumeMountsListProps {
  namePrefix?: (string | number)[];
}

const VolumeMountsList: React.FC<VolumeMountsListProps> = ({ namePrefix }) => {
  const intl = useIntl();
  const form = Form.useFormInstance();
  const { getRuleMessage } = useAppUtils();
  const {
    action,
    clusterList = [],
    onValuesChange,
    submitAttempted
  } = useFormContext();
  const validated = !!submitAttempted;

  const namePrefixKey = namePrefix ? namePrefix.join('.') : '';
  const fieldPath = useMemo(
    () => (namePrefix ? [...namePrefix, 'volume_mounts'] : ['volume_mounts']),
    [namePrefixKey]
  );

  const clusterId = Form.useWatch('cluster_id', { form, preserve: true });
  const selectedCluster = useMemo(
    () => clusterList.find((item) => item.value === clusterId),
    [clusterList, clusterId]
  );
  const isKubernetes = selectedCluster?.provider === 'Kubernetes';

  const watchedMounts = Form.useWatch(fieldPath, { form, preserve: true });
  const mounts: DeploymentVolumeMount[] = Array.isArray(watchedMounts)
    ? watchedMounts
    : EMPTY_MOUNTS;

  const duplicateTargets = useMemo(() => {
    const counts = new Map<string, number>();
    mounts.forEach((m) => {
      const target = normalizePosixPathForCheck(m?.mount_path);
      if (target) {
        counts.set(target, (counts.get(target) || 0) + 1);
      }
    });
    const dupes = new Set<string>();
    counts.forEach((count, target) => {
      if (count > 1) dupes.add(target);
    });
    return dupes;
  }, [mounts]);

  const notifyEditChange = (next: DeploymentVolumeMount[]) => {
    if (action !== PageAction.EDIT) return;
    if (namePrefix && namePrefix[0] === 'roles') {
      const roleIndex = Number(namePrefix[1]);
      const rolesPatch: any[] = [];
      rolesPatch[roleIndex] = { volume_mounts: next };
      onValuesChange?.({ roles: rolesPatch }, form.getFieldsValue(true));
      return;
    }
    onValuesChange?.({ volume_mounts: next }, form.getFieldsValue(true));
  };

  const updateList = (next: DeploymentVolumeMount[]) => {
    form.setFieldValue(fieldPath, next);
    if (validated) {
      form.validateFields([fieldPath]).catch(() => {});
    }
    notifyEditChange(next);
  };

  const handleAdd = () => {
    updateList([
      ...mounts,
      {
        type: 'host_path',
        host_path: '',
        mount_path: '',
        read_only: false
      }
    ]);
  };

  const handleDelete = (index: number) => {
    updateList(mounts.filter((_, i) => i !== index));
  };

  const handleItemChange = (
    index: number,
    partial: Partial<DeploymentVolumeMount>
  ) => {
    const next = [...mounts];
    next[index] = { ...next[index], ...partial };
    updateList(next);
  };

  const handleTypeChange = (
    index: number,
    nextType: DeploymentVolumeMountType
  ) => {
    const existing = mounts[index] || ({} as DeploymentVolumeMount);
    const updated: DeploymentVolumeMount =
      nextType === 'pvc'
        ? {
            type: 'pvc',
            claim_name: existing.claim_name || '',
            sub_path: existing.sub_path || '',
            mount_path: existing.mount_path || '',
            read_only: Boolean(existing.read_only)
          }
        : {
            type: 'host_path',
            host_path: existing.host_path || '',
            mount_path: existing.mount_path || '',
            read_only: Boolean(existing.read_only)
          };
    const next = [...mounts];
    next[index] = updated;
    updateList(next);
  };

  const mountTypeOptions = (currentType?: DeploymentVolumeMountType) => {
    const opts: {
      label: string;
      value: DeploymentVolumeMountType;
    }[] = [
      {
        label: intl.formatMessage({
          id: 'models.form.volumeMounts.type.hostPath'
        }),
        value: 'host_path'
      }
    ];
    if (isKubernetes || currentType === 'pvc') {
      opts.push({
        label: intl.formatMessage({ id: 'models.form.volumeMounts.type.pvc' }),
        value: 'pvc'
      });
    }
    return opts;
  };

  const descriptionText = isKubernetes
    ? intl.formatMessage({ id: 'models.form.volumeMounts.tips.k8s' })
    : undefined;

  return (
    <div className={styles.listWrapper}>
      <Form.Item
        name={fieldPath}
        dependencies={['cluster_id']}
        rules={[
          {
            validator: async (_, value: DeploymentVolumeMount[]) => {
              if (!Array.isArray(value) || value.length === 0) return;
              const seenTargets = new Set<string>();
              for (const entry of value) {
                const mountType = entry?.type === 'pvc' ? 'pvc' : 'host_path';
                const mountPath = (entry?.mount_path || '').trim();
                if (!mountPath) {
                  throw new Error(
                    getRuleMessage(
                      'input',
                      'models.form.volumeMounts.mountPath'
                    )
                  );
                }
                if (!mountPath.startsWith('/')) {
                  throw new Error(
                    intl.formatMessage({
                      id: 'models.form.volumeMounts.path.absolute'
                    })
                  );
                }
                if (hasPathTraversal(mountPath)) {
                  throw new Error(
                    intl.formatMessage({
                      id: 'models.form.volumeMounts.path.traversal'
                    })
                  );
                }
                if (isForbiddenContainerMountPath(mountPath)) {
                  throw new Error(
                    intl.formatMessage({
                      id: 'models.form.volumeMounts.mountPath.reserved'
                    })
                  );
                }
                const normTarget = normalizePosixPathForCheck(mountPath);
                if (seenTargets.has(normTarget)) {
                  throw new Error(
                    intl.formatMessage({
                      id: 'models.form.volumeMounts.mountPath.duplicate'
                    })
                  );
                }
                seenTargets.add(normTarget);

                if (mountType === 'host_path') {
                  const hostPath = (entry?.host_path || '').trim();
                  if (!hostPath) {
                    throw new Error(
                      getRuleMessage(
                        'input',
                        'models.form.volumeMounts.hostPath'
                      )
                    );
                  }
                  if (!hostPath.startsWith('/')) {
                    throw new Error(
                      intl.formatMessage({
                        id: 'models.form.volumeMounts.path.absolute'
                      })
                    );
                  }
                  if (hasPathTraversal(hostPath)) {
                    throw new Error(
                      intl.formatMessage({
                        id: 'models.form.volumeMounts.path.traversal'
                      })
                    );
                  }
                  if (normalizePosixPathForCheck(hostPath) === '/') {
                    throw new Error(
                      intl.formatMessage({
                        id: 'models.form.volumeMounts.hostPath.rootNotAllowed'
                      })
                    );
                  }
                } else {
                  if (!isKubernetes) {
                    throw new Error(
                      intl.formatMessage({
                        id: 'models.form.volumeMounts.pvc.k8sOnly'
                      })
                    );
                  }
                  const claimName = (entry?.claim_name || '').trim();
                  if (!claimName) {
                    throw new Error(
                      getRuleMessage(
                        'input',
                        'models.form.volumeMounts.claimName'
                      )
                    );
                  }
                  if (!isValidDns1123Subdomain(claimName)) {
                    throw new Error(
                      intl.formatMessage({
                        id: 'models.form.volumeMounts.claimName.invalid'
                      })
                    );
                  }
                  if (isInvalidSubPath(entry?.sub_path)) {
                    throw new Error(
                      intl.formatMessage({
                        id: 'models.form.volumeMounts.subPath.invalid'
                      })
                    );
                  }
                }
              }
            }
          }
        ]}
      >
        <MetadataList
          label={intl.formatMessage({ id: 'models.form.volumeMounts' })}
          description={descriptionText}
          btnText={intl.formatMessage({ id: 'models.form.volumeMounts.add' })}
          dataList={mounts}
          onAdd={handleAdd}
          onDelete={handleDelete}
        >
          {(item: DeploymentVolumeMount, index: number) => (
            <VolumeMountItem
              key={index}
              item={item}
              validated={validated}
              isKubernetes={isKubernetes}
              duplicateTargets={duplicateTargets}
              typeOptions={mountTypeOptions(item?.type)}
              onChange={(partial) => handleItemChange(index, partial)}
              onTypeChange={(nextType) => handleTypeChange(index, nextType)}
            />
          )}
        </MetadataList>
      </Form.Item>
    </div>
  );
};

export const RoleVolumeMountsMode: React.FC<{ index: number }> = ({
  index
}) => {
  const intl = useIntl();
  const form = Form.useFormInstance();
  const { action, onValuesChange } = useFormContext();
  const overridePath = ['roles', index, 'volume_mounts_override'];
  const isOverride = Boolean(
    Form.useWatch(overridePath, { form, preserve: true }) ??
    form.getFieldValue(overridePath)
  );

  const handleModeChange = (mode: string) => {
    const nextOverride = mode === 'override';
    form.setFieldValue(overridePath, nextOverride);
    if (nextOverride) {
      const existing = form.getFieldValue(['roles', index, 'volume_mounts']);
      if (!Array.isArray(existing)) {
        const inherited = form.getFieldValue('volume_mounts');
        form.setFieldValue(
          ['roles', index, 'volume_mounts'],
          Array.isArray(inherited) ? inherited.map((item) => ({ ...item })) : []
        );
      }
    } else {
      form.setFieldValue(['roles', index, 'volume_mounts'], null);
    }
    if (action === PageAction.EDIT) {
      const rolesPatch: any[] = [];
      rolesPatch[index] = {
        volume_mounts_override: nextOverride,
        volume_mounts: form.getFieldValue(['roles', index, 'volume_mounts'])
      };
      onValuesChange?.({ roles: rolesPatch }, form.getFieldsValue(true));
    }
  };

  return (
    <>
      <Form.Item name={overridePath} hidden>
        <Input />
      </Form.Item>
      <Segmented
        size="small"
        shape="round"
        value={isOverride ? 'override' : 'inherit'}
        onChange={(val) => handleModeChange(String(val))}
        style={{ fontSize: 12 }}
        options={[
          {
            value: 'inherit',
            label: intl.formatMessage({
              id: 'models.form.volumeMounts.role.inherit'
            })
          },
          {
            value: 'override',
            label: intl.formatMessage({
              id: 'models.form.volumeMounts.role.override'
            })
          }
        ]}
      />
    </>
  );
};

export const RoleVolumeMounts: React.FC<{ index: number }> = ({ index }) => {
  const intl = useIntl();
  const form = Form.useFormInstance();
  const rolePrefix = useMemo(() => ['roles', index], [index]);
  const overridePath = useMemo(
    () => ['roles', index, 'volume_mounts_override'],
    [index]
  );
  const isOverride = Boolean(
    Form.useWatch(overridePath, { form, preserve: true }) ??
    form.getFieldValue(overridePath)
  );
  const watchedDeploymentMounts =
    Form.useWatch('volume_mounts', { form, preserve: true }) ??
    form.getFieldValue('volume_mounts');
  const deploymentMounts: DeploymentVolumeMount[] = Array.isArray(
    watchedDeploymentMounts
  )
    ? watchedDeploymentMounts
    : EMPTY_MOUNTS;

  if (!isOverride) {
    return (
      <Typography.Text type="secondary" style={{ fontSize: 12 }}>
        {deploymentMounts.length > 0
          ? intl.formatMessage(
              { id: 'models.form.volumeMounts.role.inheritingCount' },
              { count: deploymentMounts.length }
            )
          : intl.formatMessage({
              id: 'models.form.volumeMounts.role.inheritingNone'
            })}
      </Typography.Text>
    );
  }

  return <VolumeMountsList namePrefix={rolePrefix} />;
};

export default VolumeMountsList;
