import { useIntl } from '@umijs/max';
import { Form } from 'antd';
import React from 'react';
import { backendLabelMap } from '../../config';
import { useFormContext } from '../../config/form-context';
import { backendOptionsMap } from '../../constants/backend-parameters';
import { officialVLLMRouter } from '../../utils/pd-role-backends';
import BackendFields from '../backend';
import CustomBackend from '../custom-backend';

interface RoleBackendProps {
  index: number;
  routerFamilies?: readonly string[];
  resolvedLabel?: string;
  resolvedRouterBackend?: string | null;
}

const RoleBackend: React.FC<RoleBackendProps> = ({
  index,
  routerFamilies,
  resolvedLabel,
  resolvedRouterBackend
}) => {
  const intl = useIntl();
  const form = Form.useFormInstance();
  const { flatBackendOptions = [] } = useFormContext();
  const backend = Form.useWatch('backend', { form, preserve: true });
  const version = Form.useWatch('backend_version', { form, preserve: true });
  const image = Form.useWatch('image_name', { form, preserve: true });
  const mode = Form.useWatch(['disaggregation', 'mode'], {
    form,
    preserve: true
  });
  const prefix = ['roles', index];
  const source =
    image ||
    (backend !== backendOptionsMap.custom
      ? version || intl.formatMessage({ id: 'common.options.auto' })
      : null);
  const inherit = intl.formatMessage({
    id: 'models.form.roles.backend.inherit'
  });
  const inheritLabel = resolvedLabel
    ? `${inherit} · ${resolvedLabel}`
    : [
        inherit,
        flatBackendOptions.find((option) => option.value === backend)?.title ||
          backendLabelMap[backend] ||
          backend ||
          '-',
        source
      ]
        .filter(Boolean)
        .join(' · ');

  return (
    <>
      <BackendFields
        namePrefix={prefix}
        inheritLabel={inheritLabel}
        routerFamilies={routerFamilies}
        resolvedRouterBackend={resolvedRouterBackend}
        offerOfficialRouter={
          routerFamilies?.includes(officialVLLMRouter.backend) &&
          ['vllm-nixl', 'vllm-mooncake', 'vllm-ascend-mooncake'].includes(mode)
        }
      />
      <CustomBackend namePrefix={prefix} />
    </>
  );
};

export default RoleBackend;
