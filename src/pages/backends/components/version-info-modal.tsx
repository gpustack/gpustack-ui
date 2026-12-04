import { PlusOutlined } from '@ant-design/icons';
import { DropdownActions, ScrollerModal } from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { Button } from 'antd';
import _ from 'lodash';
import { useEffect, useState } from 'react';
import { BackendSourceValueMap } from '../config';
import { isBuiltInRouter } from '../config/backend-kind';
import { sglangRouterProgramLabel } from '../config/sglang-router';
import { ListItem, VersionListItem } from '../config/types';
import VersionInfo from '../forms/version-info';

interface VersionInfoModalProps {
  open?: boolean;
  currentData?: ListItem;
  addVersion: (program?: string) => void;
  onClose?: () => void;
}

const VersionInfoModal: React.FC<VersionInfoModalProps> = ({
  open,
  currentData,
  addVersion,
  onClose
}) => {
  const intl = useIntl();
  const routerOnly = isBuiltInRouter(currentData);
  const programs = currentData?.router_programs;
  const addVersionLabel = intl.formatMessage({ id: 'backend.addVersion' });
  const [versionConfigs, setVersionConfigs] = useState<VersionListItem[]>([]);

  useEffect(() => {
    if (open && currentData) {
      if (currentData.router_programs) {
        setVersionConfigs(
          currentData.router_programs.flatMap(({ backend_name, versions }) =>
            versions.map((version) => ({
              ...version,
              version_no: `${sglangRouterProgramLabel(backend_name)} ${version.version}`,
              env: version.env ?? {},
              is_default: false,
              availableFrameworks: [
                ...(version.built_in_frameworks || []),
                ...(version.custom_framework ? [version.custom_framework] : [])
              ],
              is_built_in: Boolean(version.built_in_frameworks?.length)
            }))
          )
        );
        return;
      }
      // add is_built_in field to built_in_version_configs
      const builtInVersions = currentData.built_in_version_configs || {};
      for (const key in builtInVersions) {
        if (builtInVersions?.hasOwnProperty(key)) {
          builtInVersions[key].is_built_in =
            currentData.backend_source === BackendSourceValueMap.BUILTIN &&
            currentData.is_built_in;
        }
      }

      const versions = {
        ...builtInVersions,
        ...currentData.version_configs
      };
      const versionList: VersionListItem[] = Object.entries(versions).map(
        ([key, value]: [string, any]) => ({
          version_no: key,
          ..._.pick(value, [
            'image_name',
            'run_command',
            'entrypoint',
            'env',
            'backend_source',
            'kv_conductor',
            'role_images'
          ]),
          is_default: key === currentData.default_version,
          availableFrameworks: [
            ...(value.built_in_frameworks || []),
            ...(value.custom_framework ? [value.custom_framework] : [])
          ],
          is_built_in: value.is_built_in || false
        })
      );

      setVersionConfigs(versionList);
    }
  }, [open, currentData]);

  return (
    <ScrollerModal
      open={open}
      title={
        <div className="flex-center gap-16">
          <span style={{ fontSize: 14 }}>
            {intl.formatMessage({ id: 'backend.versions' })}
          </span>
          {programs?.length ? (
            <DropdownActions
              trigger={['click']}
              placement="bottomLeft"
              menu={{
                items: programs.map(({ backend_name }) => ({
                  key: backend_name,
                  label: sglangRouterProgramLabel(backend_name)
                })),
                onClick: ({ key }) => addVersion(key)
              }}
            >
              <Button type="link" size="small" icon={<PlusOutlined />}>
                {addVersionLabel}
              </Button>
            </DropdownActions>
          ) : (
            <Button
              onClick={() => addVersion()}
              type="link"
              size="small"
              icon={<PlusOutlined />}
            >
              {addVersionLabel}
            </Button>
          )}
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
      <VersionInfo versionConfigs={versionConfigs} routerOnly={routerOnly} />
    </ScrollerModal>
  );
};

export default VersionInfoModal;
