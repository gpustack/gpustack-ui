import { GPUDriverMap } from '@/pages/resources/config/gpu-driver';
import { ExclamationCircleFilled } from '@ant-design/icons';
import {
  AlertBlockInfo as AlertInfoBlock,
  HighlightCode,
  SwitchCard
} from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { Input, Radio, Switch, Typography } from 'antd';
import React, { useEffect } from 'react';
import styled from 'styled-components';
import { useAddWorkerContext } from './add-worker-context';
import { AddWorkerStepProps, StepNamesMap } from './config';
import { NotesWrapper, SwitchWrapper, Title } from './constainers';
import StepCollapse from './step-collapse';

const ButtonWrapper = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
`;

const rdmaPortCommand =
  "grep -lw ACTIVE /sys/class/infiniband/*/ports/*/state 2>/dev/null | sed 's|.*/infiniband/||; s|/ports/|:|; s|/state||' | paste -sd, -";

const SwitchSetting: React.FC<{
  label: React.ReactNode;
  checked: boolean;
  value?: string;
  placeholder?: string;
  tips?: React.ReactNode;
  errorMessage?: React.ReactNode;
  inputRequired?: boolean;
  extra?: React.ReactNode;
  showSwitch?: boolean;
  onInputChange?: (value: string) => void;
  onChange: (checked: boolean) => void;
}> = ({
  showSwitch = true,
  label,
  checked,
  onChange,
  value,
  placeholder,
  tips,
  extra,
  errorMessage,
  onInputChange,
  inputRequired
}) => {
  const labelText = typeof label === 'string' ? label : undefined;
  return (
    <SwitchWrapper>
      <ButtonWrapper>
        <span style={{ color: 'var(--ant-color-text)', fontWeight: 500 }}>
          <span>{label}</span>
          {inputRequired && checked && (
            <Typography.Text type="danger" aria-hidden="true">
              {' *'}
            </Typography.Text>
          )}
        </span>
        {showSwitch && (
          <Switch
            aria-label={labelText}
            checked={checked}
            onChange={onChange}
          />
        )}
      </ButtonWrapper>
      {tips && (
        <Typography.Text type="secondary">
          <div
            dangerouslySetInnerHTML={{
              __html: tips
            }}
          ></div>
        </Typography.Text>
      )}
      {checked && (
        <div>
          <Input
            style={{ width: '100%' }}
            value={value}
            placeholder={placeholder}
            aria-label={labelText}
            aria-required={inputRequired}
            status={errorMessage ? 'error' : undefined}
            onChange={(e) => onInputChange?.(e.target.value)}
          />
          {errorMessage && (
            <Typography.Text type="danger">{errorMessage}</Typography.Text>
          )}
        </div>
      )}
      {extra}
    </SwitchWrapper>
  );
};

const SpecifyArguments: React.FC<AddWorkerStepProps> = ({ disabled }) => {
  const intl = useIntl();
  const { stepList, summary, updateField, registerField } =
    useAddWorkerContext();
  const stepIndex = stepList.indexOf(StepNamesMap.SpecifyArgs) + 1;

  const workerIPConfig = summary.get('workerIPConfig') || {
    enable: false,
    ip: '',
    required: false
  };

  const externalWorkerIPConfig = summary.get('externalWorkerIPConfig') || {
    enable: false,
    ip: '',
    required: false
  };

  const modelDirConfig = summary.get('modelDirConfig') || {
    enable: false,
    path: ''
  };

  const cacheDirConfig = summary.get('cacheDirConfig') || {
    enable: false,
    path: ''
  };

  const containerNameConfig = summary.get('containerNameConfig') || {
    enable: true,
    name: 'gpustack-worker'
  };

  const gpustackDataVolumeConfig = summary.get('gpustackDataVolumeConfig') || {
    enable: true,
    path: 'gpustack-data'
  };

  const kvTransferIfnameConfig = summary.get('kvTransferIfnameConfig') || {
    enable: false,
    value: ''
  };
  const kvTransferIfname = kvTransferIfnameConfig.value ?? '';

  const selectedGPUs = summary.get('selectedGPUs') || [];

  const dtkVersion = summary.get('dtkVersion') || '25.04';

  // The DTK version selector only applies to Hygon DCUs, so only surface it
  // when Hygon ('dtk') is among the selected vendors.
  const showDtkVersion = selectedGPUs.includes(GPUDriverMap.HYGON);

  const showKvTransferInterface = selectedGPUs.includes(GPUDriverMap.NVIDIA);
  const kvInterfaceEnabled =
    showKvTransferInterface && !!kvTransferIfnameConfig.enable;
  const kvInterfaceMissing = kvInterfaceEnabled && !kvTransferIfname.trim();

  const setWorkerIPConfig = (config: {
    enable: boolean;
    ip?: string;
    required?: boolean;
  }) => {
    updateField('workerIPConfig', {
      ...workerIPConfig,
      ...config
    });
  };

  const setModelDirConfig = (config: { enable: boolean; path?: string }) => {
    updateField('modelDirConfig', {
      ...modelDirConfig,
      ...config
    });
  };

  const setCacheDirConfig = (config: { enable: boolean; path?: string }) => {
    updateField('cacheDirConfig', {
      ...cacheDirConfig,
      ...config
    });
  };

  const beforeNext = async () => {
    if (workerIPConfig.enable && !workerIPConfig.ip) {
      setWorkerIPConfig({
        ...workerIPConfig,
        required: true
      });

      return false;
    }

    if (externalWorkerIPConfig.enable && !externalWorkerIPConfig.ip) {
      updateField('externalWorkerIPConfig', {
        ...externalWorkerIPConfig,
        required: true
      });

      return false;
    }

    return true;
  };

  useEffect(() => {
    const unregisterWorkerIP = registerField('workerIPConfig');
    const unregisterModelDir = registerField('modelDirConfig');
    const unregisterCacheDir = registerField('cacheDirConfig');
    const unregisterContainerName = registerField('containerNameConfig');
    const unregisterGpustackDataVolume = registerField(
      'gpustackDataVolumeConfig'
    );
    const unregisterVersion = registerField('dtkVersion');
    const unregisterKvTransferIfname = registerField('kvTransferIfnameConfig');
    return () => {
      unregisterKvTransferIfname();
      unregisterWorkerIP();
      unregisterModelDir();
      unregisterCacheDir();
      unregisterContainerName();
      unregisterGpustackDataVolume();
      unregisterVersion();
    };
  }, []);

  useEffect(() => {
    updateField('workerIPConfig', {
      enable: true,
      ip: '',
      required: false
    });

    updateField('modelDirConfig', {
      enable: false,
      path: ''
    });

    updateField('cacheDirConfig', {
      enable: false,
      path: ''
    });

    updateField('containerNameConfig', {
      enable: true,
      name: 'gpustack-worker'
    });

    updateField('gpustackDataVolumeConfig', {
      enable: true,
      path: 'gpustack-data'
    });

    updateField('externalWorkerIPConfig', {
      enable: false,
      ip: '',
      required: false
    });
    updateField('dtkVersion', '25.04');
  }, []);

  return (
    <StepCollapse
      disabled={disabled}
      nextDisabled={kvInterfaceMissing}
      beforeNext={beforeNext}
      name={StepNamesMap.SpecifyArgs}
      title={
        <Title>
          {stepIndex}.{' '}
          {intl.formatMessage({ id: 'clusters.addworker.specifyArgs' })}
        </Title>
      }
    >
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '12px',
          marginBottom: 8
        }}
      >
        {showDtkVersion && (
          <SwitchCard
            label={intl.formatMessage({
              id: 'clusters.addworker.dtkVersion'
            })}
            defaultValue={true}
            showSwitch={false}
            styles={{
              wrapper: {
                borderRadius: 4
              }
            }}
          >
            <Radio.Group
              defaultValue={dtkVersion}
              value={dtkVersion}
              onChange={(e) => updateField('dtkVersion', e.target.value)}
              style={{ marginTop: 8, display: 'flex', gap: 12 }}
            >
              <Radio value="25.04">25.04</Radio>
              <Radio value="26.04">26.04+</Radio>
            </Radio.Group>
          </SwitchCard>
        )}
        {/* worker IP config */}
        <SwitchSetting
          label={
            <span
              dangerouslySetInnerHTML={{
                __html: workerIPConfig.enable
                  ? intl.formatMessage({
                      id: 'clusters.addworker.specifyWorkerIP'
                    })
                  : intl.formatMessage({
                      id: 'clusters.addworker.detectWorkerIP'
                    })
              }}
            ></span>
          }
          placeholder={intl.formatMessage({
            id: 'clusters.addworker.enterWorkerIP'
          })}
          value={workerIPConfig.ip}
          checked={workerIPConfig.enable}
          errorMessage={
            workerIPConfig.required &&
            !workerIPConfig.ip &&
            intl.formatMessage({
              id: 'clusters.addworker.enterWorkerIP.error'
            })
          }
          onChange={(checked) =>
            setWorkerIPConfig({
              ...workerIPConfig,
              enable: checked,
              required: false
            })
          }
          onInputChange={(value) =>
            setWorkerIPConfig({
              ...workerIPConfig,
              ip: value
            })
          }
          extra={
            !workerIPConfig.enable && (
              <AlertInfoBlock
                maxHeight={200}
                contentStyle={{
                  paddingLeft: 0
                }}
                type="warning"
                icon={<ExclamationCircleFilled />}
                message={
                  <NotesWrapper>
                    <li
                      style={{
                        marginLeft: '0 !important',
                        listStyleType: 'none'
                      }}
                      dangerouslySetInnerHTML={{
                        __html: intl.formatMessage({
                          id: 'clusters.addworker.nvidiaNotes-01'
                        })
                      }}
                    ></li>
                  </NotesWrapper>
                }
              ></AlertInfoBlock>
            )
          }
        ></SwitchSetting>
        {/* external worker ip config */}
        <SwitchSetting
          label={
            <span
              dangerouslySetInnerHTML={{
                __html: externalWorkerIPConfig.enable
                  ? intl.formatMessage({
                      id: 'clusters.addworker.specifyWorkerAddress'
                    })
                  : intl.formatMessage({
                      id: 'clusters.addworker.detectWorkerAddress'
                    })
              }}
            ></span>
          }
          tips={intl.formatMessage({
            id: 'clusters.addworker.detectWorkerAddress.tips'
          })}
          placeholder={intl.formatMessage({
            id: 'clusters.addworker.enterWorkerAddress'
          })}
          value={externalWorkerIPConfig.ip}
          checked={externalWorkerIPConfig.enable}
          errorMessage={
            externalWorkerIPConfig.required &&
            !externalWorkerIPConfig.ip &&
            intl.formatMessage({
              id: 'clusters.addworker.enterWorkerAddress.error'
            })
          }
          onChange={(checked) =>
            updateField('externalWorkerIPConfig', {
              ...externalWorkerIPConfig,
              enable: checked,
              required: false
            })
          }
          onInputChange={(value) =>
            updateField('externalWorkerIPConfig', {
              ...externalWorkerIPConfig,
              ip: value
            })
          }
          extra={
            externalWorkerIPConfig.enable && (
              <AlertInfoBlock
                maxHeight={200}
                contentStyle={{
                  paddingLeft: 0
                }}
                type="warning"
                icon={<ExclamationCircleFilled />}
                message={
                  <NotesWrapper>
                    <li
                      style={{
                        marginLeft: '0 !important',
                        listStyleType: 'none'
                      }}
                    >
                      {intl.formatMessage({
                        id: 'clusters.addworker.externalIP.tips'
                      })}
                    </li>
                  </NotesWrapper>
                }
              ></AlertInfoBlock>
            )
          }
        ></SwitchSetting>
        {/* cache directory config */}
        <SwitchSetting
          label={intl.formatMessage({ id: 'clusters.addworker.cacheVolume' })}
          tips={intl.formatMessage({
            id: 'clusters.addworker.cacheVolume.tips'
          })}
          placeholder={intl.formatMessage({
            id: 'clusters.addworker.cacheVolume.holder'
          })}
          checked={cacheDirConfig.enable}
          value={cacheDirConfig.path}
          onChange={(checked) =>
            setCacheDirConfig({ ...cacheDirConfig, enable: checked })
          }
          onInputChange={(value) =>
            setCacheDirConfig({
              ...cacheDirConfig,
              path: value
            })
          }
        ></SwitchSetting>
        {/* model directory config */}
        <SwitchSetting
          label={intl.formatMessage({ id: 'clusters.addworker.extraVolume' })}
          tips={intl.formatMessage({
            id: 'clusters.addworker.nvidiaNotes-02'
          })}
          placeholder={intl.formatMessage({
            id: 'clusters.addworker.extraVolume.holder'
          })}
          checked={modelDirConfig.enable}
          value={modelDirConfig.path}
          onChange={(checked) =>
            setModelDirConfig({ ...modelDirConfig, enable: checked })
          }
          onInputChange={(value) =>
            setModelDirConfig({
              ...modelDirConfig,
              path: value
            })
          }
        ></SwitchSetting>
        {showKvTransferInterface && (
          <SwitchSetting
            label={intl.formatMessage({
              id: 'resources.worker.kvTransferInterface'
            })}
            tips={intl.formatMessage({
              id: 'clusters.addworker.kvTransferInterface.tips'
            })}
            placeholder={intl.formatMessage({
              id: 'resources.worker.kvTransferInterface.placeholder'
            })}
            checked={kvInterfaceEnabled}
            value={kvTransferIfname}
            inputRequired
            onChange={(checked) =>
              updateField('kvTransferIfnameConfig', {
                ...kvTransferIfnameConfig,
                enable: checked
              })
            }
            onInputChange={(value) =>
              updateField('kvTransferIfnameConfig', {
                ...kvTransferIfnameConfig,
                value
              })
            }
            extra={
              kvInterfaceEnabled && (
                <details>
                  <summary>
                    {intl.formatMessage({
                      id: 'clusters.addworker.findRdmaPorts'
                    })}
                  </summary>
                  <Typography.Paragraph type="secondary">
                    {intl.formatMessage({
                      id: 'clusters.addworker.rdmaPorts.tips'
                    })}
                  </Typography.Paragraph>
                  <HighlightCode
                    theme="dark"
                    code={rdmaPortCommand}
                    copyValue={rdmaPortCommand}
                    lang="bash"
                    xScrollable
                  />
                </details>
              )
            }
          />
        )}

        {/* gpustack data volume config */}
        <SwitchSetting
          showSwitch={false}
          label={intl.formatMessage({ id: 'clusters.addworker.dataVolume' })}
          placeholder={intl.formatMessage(
            {
              id: 'common.help.default'
            },
            { content: 'gpustack-data' }
          )}
          checked={gpustackDataVolumeConfig.enable}
          value={gpustackDataVolumeConfig.path}
          onChange={(checked) =>
            updateField('gpustackDataVolumeConfig', {
              ...gpustackDataVolumeConfig,
              enable: checked
            })
          }
          onInputChange={(value) =>
            updateField('gpustackDataVolumeConfig', {
              ...gpustackDataVolumeConfig,
              path: value
            })
          }
        ></SwitchSetting>
        {/* container name config */}
        <SwitchSetting
          showSwitch={false}
          label={intl.formatMessage({ id: 'clusters.addworker.containerName' })}
          placeholder={intl.formatMessage(
            {
              id: 'common.help.default'
            },
            { content: 'gpustack-worker' }
          )}
          checked={containerNameConfig.enable}
          value={containerNameConfig.name}
          onChange={(checked) =>
            updateField('containerNameConfig', {
              ...containerNameConfig,
              enable: checked
            })
          }
          onInputChange={(value) =>
            updateField('containerNameConfig', {
              ...containerNameConfig,
              name: value
            })
          }
        ></SwitchSetting>
      </div>
    </StepCollapse>
  );
};

export default SpecifyArguments;
