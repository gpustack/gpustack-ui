import { displayMetricValue } from '@/pages/llmodels/detail/utils/metrics';
import {
  CardWrapper,
  SectionTitle,
  StatusDot,
  ThemeTag
} from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { Col, Descriptions, Flex, Row } from 'antd';
import type { ReactNode } from 'react';
import styles from '../components/detail.module.less';
import { useResource } from '../config/context';
import { useResourceIntl } from '../hooks/use-resource-intl';
import { deviceHardware } from '../utils/device-hardware';

const descriptionStyles = {
  label: {
    alignItems: 'center',
    minHeight: 28,
    maxWidth: '45%',
    overflowWrap: 'anywhere' as const
  },
  content: {
    alignItems: 'center',
    justifyContent: 'flex-end',
    minWidth: 0,
    overflowWrap: 'anywhere' as const,
    textAlign: 'end' as const,
    fontVariantNumeric: 'tabular-nums'
  }
};

const monoStyle = { fontFamily: 'var(--ant-font-family-code)' };

export default function ConfigurationTab() {
  const { detail, target } = useResource();
  const intl = useIntl();
  const t = useResourceIntl(),
    data = detail.data!,
    w = data.worker;
  const device = data.devices.find((d) => d.id === data.selected_device_id);
  const raw = deviceHardware(device, w.status?.gpu_devices);
  const item = (
    key: string,
    label: string,
    value: unknown,
    opts?: { mono?: boolean }
  ) => {
    const empty = value == null || value === '';
    const text = empty ? '—' : String(value);
    return {
      key,
      label,
      children:
        !empty && opts?.mono ? <span style={monoStyle}>{text}</span> : text
    };
  };
  const customItem = (key: string, label: string, children: ReactNode) => ({
    key,
    label,
    children
  });

  if (target.kind === 'gpu') {
    const items = [
      item('name', t('gpuName'), device?.name),
      item('index', t('gpuIndex'), device?.index),
      item('vendor', t('vendor'), raw?.vendor),
      item('type', t('runtime'), raw?.type),
      item('uuid', t('uuid'), raw?.uuid, { mono: true }),
      item('driver', t('driver'), raw?.driver_version, { mono: true }),
      item('runtimeVersion', t('runtimeVersion'), raw?.runtime_version, {
        mono: true
      }),
      item(
        'memory',
        t('physicalTotal'),
        displayMetricValue(device?.current?.gpu_memory_total, 'bytes')
      ),
      item('worker', intl.formatMessage({ id: 'resources.worker' }), w.name),
      item('cluster', t('cluster'), data.cluster_name)
    ];
    return (
      <CardWrapper style={{ paddingBlock: 16 }}>
        <Flex vertical gap={16}>
          <SectionTitle>{t('hardware')}</SectionTitle>
          <Row gutter={[32, 8]}>
            {[items.slice(0, 5), items.slice(5)].map((group) => (
              <Col xs={24} xl={12} key={group[0].key}>
                <Descriptions
                  size="small"
                  column={1}
                  colon={false}
                  styles={descriptionStyles}
                  items={group}
                />
              </Col>
            ))}
          </Row>
        </Flex>
      </CardWrapper>
    );
  }
  const maintenanceEnabled = Boolean(w.maintenance?.enabled);
  return (
    <Row gutter={[16, 16]}>
      <Col xs={24} lg={12} className={styles.cardCol}>
        <CardWrapper style={{ paddingBlock: 16, height: '100%' }}>
          <Flex vertical gap={16}>
            <SectionTitle>{t('basic')}</SectionTitle>
            <Descriptions
              size="small"
              column={1}
              colon={false}
              styles={descriptionStyles}
              items={[
                item('name', t('name'), w.name),
                item('cluster', t('cluster'), data.cluster_name),
                item(
                  'ip',
                  intl.formatMessage({ id: 'resources.table.ip' }),
                  w.ip,
                  { mono: true }
                ),
                item('version', t('workerVersion'), w.worker_version, {
                  mono: true
                }),
                item(
                  'os',
                  t('os'),
                  [w.status?.os?.name, w.status?.os?.version]
                    .filter(Boolean)
                    .join(' ')
                ),
                item('kernel', t('kernel'), w.status?.kernel?.release, {
                  mono: true
                }),
                item('arch', t('architecture'), w.status?.kernel?.architecture),
                item(
                  'uptime',
                  t('uptime'),
                  w.status?.uptime?.uptime == null
                    ? null
                    : t('uptimeHours', {
                        count: Math.floor(w.status.uptime.uptime / 3600)
                      })
                )
              ]}
            />
          </Flex>
        </CardWrapper>
      </Col>
      <Col xs={24} lg={12} className={styles.cardCol}>
        <CardWrapper style={{ paddingBlock: 16, height: '100%' }}>
          <Flex vertical gap={16}>
            <SectionTitle>{t('hardware')}</SectionTitle>
            <Descriptions
              size="small"
              column={1}
              colon={false}
              styles={descriptionStyles}
              items={[
                item('cpu', t('cpuCores'), w.status?.cpu?.total),
                item(
                  'memory',
                  t('hostMemory'),
                  displayMetricValue(w.status?.memory?.total, 'bytes')
                ),
                item(
                  'gpu',
                  intl.formatMessage({ id: 'resources.table.gpu' }),
                  data.devices.length
                ),
                item(
                  'reservedRam',
                  t('reservedMemory'),
                  displayMetricValue(w.system_reserved?.ram, 'bytes')
                ),
                item(
                  'reservedVram',
                  t('reservedGPU'),
                  displayMetricValue(w.system_reserved?.vram, 'bytes')
                ),
                customItem(
                  'maintenance',
                  t('maintenance'),
                  <StatusDot
                    statusValue={{
                      status: maintenanceEnabled ? 'warning' : 'inactive',
                      text: t(maintenanceEnabled ? 'enabled' : 'disabled')
                    }}
                    styles={{
                      root: { flexShrink: 0 },
                      text: {
                        color: maintenanceEnabled
                          ? 'var(--ant-color-text)'
                          : 'var(--ant-color-text-tertiary)'
                      }
                    }}
                  />
                )
              ]}
            />
          </Flex>
        </CardWrapper>
      </Col>
      <Col span={24}>
        <CardWrapper style={{ paddingBlock: 16 }}>
          <Flex vertical gap={16}>
            <SectionTitle>{t('labels')}</SectionTitle>
            <Flex gap={8} wrap>
              {Object.entries(w.labels || {}).map(([key, value]) => (
                <ThemeTag key={key}>
                  {key} = {value}
                </ThemeTag>
              ))}
              {!Object.keys(w.labels || {}).length && '—'}
            </Flex>
          </Flex>
        </CardWrapper>
      </Col>
    </Row>
  );
}
