import { PageAction } from '@/config';
import { PageActionType } from '@/config/types';
import { PlusOutlined } from '@ant-design/icons';
import { Select as SealSelect, useAppUtils } from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { Button, Flex, Form, message } from 'antd';
import { createStyles } from 'antd-style';
import _ from 'lodash';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import styled from 'styled-components';
import { createCredential } from '../apis';
import { ProviderLabelMap, ProviderType } from '../config';
import { providerHasRegions } from '../config/cloud-providers';
import { useStepsContext } from '../config/steps-context';
import {
  CredentialFormData,
  CredentialListItem,
  CredentialOption,
  ClusterFormData as FormData
} from '../config/types';
import { useProviderRegions } from '../hooks/use-provider-regions';
import {
  buildCredentialPayload,
  filterCredentialsByScope,
  isCredentialCompatible
} from '../utils/credentials';
import AddCredential from './add-credential';
import ServerUrlField from './server-url-field';

const OptionItem = styled.div`
  display: flex;
  align-items: center;
  .label {
    font-weight: 500;
  }
  .dot {
    width: 4px;
    height: 4px;
    border-radius: 50%;
    background: var(--ant-color-text);
    margin: 0 8px;
  }
  .datacenter,
  .value {
    color: var(--ant-color-text-secondary);
  }
  .icon {
    margin-right: 8px;
  }
`;

const useStyles = createStyles(({ css }) => ({
  addCredentialBtn: css`
    height: 54px;
    flex-shrink: 0;
    border-radius: var(--border-radius-lg);
  `
}));

interface CloudProviderProps {
  // A cloud provider from `CloudProviderList` (DigitalOcean / Shuihua) — it
  // selects the adapter that resolves regions and instance types.
  provider: ProviderType;
  credentialList: CredentialOption[];
  credentialsLoaded?: boolean;
  action: PageActionType;
  credentialID?: number;
  onCredentialCreated?: (credential: CredentialListItem) => void;
}

const optionRender = (option: any): React.ReactNode => {
  const { value } = option;
  const data = option.data!;

  return (
    <OptionItem className="flex-center">
      <span className="icon">{data.icon}</span>
      <span className="label">{data.label}</span> <span className="dot"></span>
      <span className="datacenter">{data.datacenter}</span>{' '}
      <span className="dot"></span>{' '}
      <span className="value">{_.toUpper(value)}</span>
    </OptionItem>
  );
};

const CloudProvider: React.FC<CloudProviderProps> = (props) => {
  const {
    credentialList,
    credentialsLoaded = true,
    action,
    credentialID,
    provider,
    onCredentialCreated
  } = props;
  const hasRegions = providerHasRegions(provider);
  const intl = useIntl();
  const { styles } = useStyles();
  const { systemConfig } = useStepsContext();
  const form = Form.useFormInstance<FormData>();
  const regionRequestSeqRef = useRef(0);
  const [addCredentialOpen, setAddCredentialOpen] = useState(false);

  // `organization_id` is owned by the enterprise CreateOrgScopeField slot
  // (platform admin "All organizations" view). Undefined outside that mode.
  const scopeOrgId = Form.useWatch('organization_id' as any, form) as
    | number
    | null
    | undefined;

  const {
    getRegions,
    getOSImages,
    updateOSImages,
    updateInstanceTypes,
    getInstanceTypes,
    resetProviderOptions,
    setLoading,
    loading,
    regions
  } = useProviderRegions(provider);

  const { getRuleMessage } = useAppUtils();

  const scopedCredentialList = useMemo(() => {
    if (action !== PageAction.CREATE) {
      return credentialList;
    }
    return filterCredentialsByScope(credentialList, {
      provider,
      organizationId: scopeOrgId
    });
  }, [action, credentialList, provider, scopeOrgId]);

  // Clear an incompatible credential (and any dependent region/options) when
  // the cluster's target organization or provider changes.
  useEffect(() => {
    if (action !== PageAction.CREATE || !credentialsLoaded) {
      return;
    }
    const selectedId = form.getFieldValue('credential_id');
    if (
      selectedId != null &&
      !isCredentialCompatible(selectedId, credentialList, {
        provider,
        organizationId: scopeOrgId
      })
    ) {
      regionRequestSeqRef.current += 1;
      form.setFieldsValue({
        credential_id: undefined,
        region: undefined
      });
      resetProviderOptions();
    }
  }, [action, credentialsLoaded, provider, scopeOrgId, credentialList, form]);

  const handleCredentialChange = async (value?: number) => {
    const seq = ++regionRequestSeqRef.current;
    if (!value) {
      form.setFieldValue('region', undefined);
      resetProviderOptions();
      setLoading(false);
      return;
    }
    setLoading(true);
    const [images, instanceTypes] = await Promise.all([
      getOSImages(value),
      getInstanceTypes(value)
    ]);
    if (seq !== regionRequestSeqRef.current) {
      return;
    }
    if (!hasRegions) {
      // No region step to narrow them down: what the credential returns is
      // what the node-pool form offers.
      updateInstanceTypes('', instanceTypes);
      updateOSImages('', images);
      setLoading(false);
      return;
    }
    await getRegions(value);
  };

  const handleRegionChange = (value: string) => {
    updateInstanceTypes(value);
    updateOSImages(value);
  };

  const handleOpenAddCredential = () => {
    setAddCredentialOpen(true);
  };

  const handleCreateCredential = async (values: CredentialFormData) => {
    const payload = buildCredentialPayload(values, {
      action: PageAction.CREATE,
      provider,
      ownerPrincipalId: scopeOrgId ?? undefined
    });
    const created = await createCredential({ data: payload });
    const createdWithScope: CredentialListItem = {
      ...created,
      provider: created.provider ?? provider,
      owner_principal_id: created.owner_principal_id ?? scopeOrgId ?? null
    };
    onCredentialCreated?.(createdWithScope);
    form.setFieldsValue({
      credential_id: createdWithScope.id,
      region: undefined
    });
    setAddCredentialOpen(false);
    message.success(intl.formatMessage({ id: 'common.message.success' }));
    await handleCredentialChange(createdWithScope.id);
  };

  useEffect(() => {
    if (credentialID && action !== PageAction.CREATE && hasRegions) {
      getRegions(credentialID);
    }
  }, [credentialID]);

  useEffect(() => {
    form.setFieldValue('server_url', systemConfig?.server_external_url || '');
  }, [systemConfig]);

  const labelRender = (props: {
    label: React.ReactNode;
    value: string | number;
  }): React.ReactNode => {
    const data = regions.find((item) => item.value === props.value);
    if (!data) return props.label;
    return (
      <OptionItem className="flex-center">
        <span className="icon">{data?.icon}</span>
        <span className="label">{data?.label}</span>{' '}
        <span className="dot"></span>
        <span className="datacenter">{data?.datacenter}</span>{' '}
        <span className="dot"></span>
        <span className="value">{_.toUpper(data?.value)}</span>
      </OptionItem>
    );
  };

  const filterRegionOption = (inputValue: string, option: any) => {
    return (
      option.label.toLowerCase().includes(inputValue.toLowerCase()) ||
      option.datacenter.toLowerCase().includes(inputValue.toLowerCase()) ||
      option.value.toLowerCase().includes(inputValue.toLowerCase())
    );
  };

  return (
    <>
      <Flex gap={8} align="flex-start">
        <Form.Item<FormData>
          name="credential_id"
          style={{ flex: 1, minWidth: 0 }}
          rules={[
            {
              required: true,
              message: getRuleMessage('input', 'clusters.credential.title')
            }
          ]}
        >
          <SealSelect
            notFoundContent={
              action === PageAction.CREATE ? (
                <Button
                  type="link"
                  size="small"
                  icon={<PlusOutlined />}
                  onClick={handleOpenAddCredential}
                >
                  {intl.formatMessage({ id: 'clusters.button.addCredential' })}
                </Button>
              ) : undefined
            }
            disabled={action === PageAction.EDIT}
            label={intl.formatMessage({ id: 'clusters.credential.title' })}
            required
            options={scopedCredentialList}
            onChange={handleCredentialChange}
          />
        </Form.Item>
        {action === PageAction.CREATE && (
          <Button
            icon={<PlusOutlined />}
            onClick={handleOpenAddCredential}
            className={styles.addCredentialBtn}
          >
            {intl.formatMessage({ id: 'clusters.button.addCredential' })}
          </Button>
        )}
      </Flex>
      {hasRegions && (
        <Form.Item<FormData>
          name="region"
          rules={[
            {
              required: true,
              message: getRuleMessage('input', 'clusters.workerpool.region')
            }
          ]}
        >
          <SealSelect
            showSearch={{
              filterOption: filterRegionOption
            }}
            disabled={action === PageAction.EDIT}
            label={intl.formatMessage({ id: 'clusters.workerpool.region' })}
            required
            options={regions}
            loading={loading}
            labelRender={labelRender}
            optionRender={optionRender}
            onChange={handleRegionChange}
            notFoundContent={intl.formatMessage({
              id: 'clusters.create.noRegions'
            })}
          />
        </Form.Item>
      )}
      <ServerUrlField provider={provider} required />
      {action === PageAction.CREATE && (
        <AddCredential
          open={addCredentialOpen}
          action={PageAction.CREATE}
          provider={provider}
          showOrgScope={false}
          title={intl.formatMessage(
            { id: 'clusters.button.add.credential' },
            {
              provider: ProviderLabelMap[provider as string] || provider
            }
          )}
          onOk={handleCreateCredential}
          onCancel={() => setAddCredentialOpen(false)}
        />
      )}
    </>
  );
};

export default CloudProvider;
