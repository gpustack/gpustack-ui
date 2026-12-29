import { PlusOutlined } from '@ant-design/icons';
import { ScrollerModal } from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { Button } from 'antd';
import _ from 'lodash';
import { useMemo } from 'react';
import { BackendSourceValueMap } from '../config';
import { ListItem, VersionListItem } from '../config/types';
import VersionInfo from '../forms/version-info';

interface VersionInfoModalProps {
  open?: boolean;
  currentData?: ListItem;
  addVersion?: () => void;
  onClose?: () => void;
}

const VersionInfoModal: React.FC<VersionInfoModalProps> = ({
  open,
  currentData,
  addVersion,
  onClose
}) => {
  const intl = useIntl();

  const versionConfigs = useMemo<VersionListItem[]>(() => {
    if (!open || !currentData) {
      return [];
    }

    const isBuiltInSource = Boolean(
      currentData.backend_source === BackendSourceValueMap.BUILTIN &&
      currentData.is_built_in
    );
    const builtInVersions = Object.fromEntries(
      Object.entries(currentData.built_in_version_configs || {}).map(
        ([key, value]) => [key, { ...value, is_built_in: isBuiltInSource }]
      )
    );

    const versions = {
      ...builtInVersions,
      ...currentData.version_configs
    };
    return Object.entries(versions).map(([key, value]: [string, any]) => ({
      version_no: key,
      ..._.pick(value, [
        'image_name',
        'run_command',
        'entrypoint',
        'env',
        'backend_source'
      ]),
      is_default: key === currentData.default_version,
      availableFrameworks: [
        ...(value.built_in_frameworks || []),
        ...(value.custom_framework ? [value.custom_framework] : [])
      ],
      is_built_in: value.is_built_in || false
    }));
  }, [open, currentData]);

  return (
    <ScrollerModal
      open={open}
      title={
        <div className="flex-center gap-16">
          <span style={{ fontSize: 14 }}>
            {intl.formatMessage({ id: 'backend.versions' })}
          </span>
          {currentData?.backend_family && (
            <span className="font-size-13 font-400 text-secondary">
              {intl.formatMessage({ id: 'backend.form.family' })}:{' '}
              {currentData.backend_family}
            </span>
          )}
          <Button
            onClick={addVersion}
            type="link"
            size="small"
            icon={<PlusOutlined />}
          >
            {intl.formatMessage({ id: 'backend.addVersion' })}
          </Button>
        </div>
      }
      width={600}
      centered
      destroyOnHidden
      closable={true}
      mask={{
        closable: false
      }}
      onOk={onClose}
      onCancel={onClose}
      footer={null}
    >
      <VersionInfo versionConfigs={versionConfigs} />
    </ScrollerModal>
  );
};

export default VersionInfoModal;
