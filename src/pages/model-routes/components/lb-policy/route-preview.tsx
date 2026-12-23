import { DeleteOutlined, PlusOutlined } from '@ant-design/icons';
import { useIntl } from '@umijs/max';
import {
  Button,
  Checkbox,
  Col,
  Flex,
  Input,
  InputNumber,
  Modal,
  Radio,
  Row,
  Select,
  Typography
} from 'antd';
import { useState } from 'react';
import { fallbackCodeLabel } from '../../utils/fallback-target';
import {
  conditionText,
  targetShare,
  tryRequest,
  type PreviewRule,
  type RequestSample
} from '../../utils/route-preview';
import type { RuleTarget } from '../../utils/rule-draft';

const presets: Record<string, RequestSample> = {
  text: { hasImage: false, tokens: 512, bytes: 2048, headers: [] },
  image: { hasImage: true, tokens: 512, bytes: 8192, headers: [] },
  long: { hasImage: false, tokens: 65536, bytes: 262144, headers: [] },
  both: { hasImage: true, tokens: 65536, bytes: 270336, headers: [] }
};

interface Props {
  rules: PreviewRule[];
  backup?: RuleTarget & { codes: string[] };
  weighted: boolean;
  policyLabel: string;
  close: () => void;
}

export default function RoutePreview({
  rules,
  backup,
  weighted,
  policyLabel,
  close
}: Props) {
  const intl = useIntl();
  const t = (key: string, values?: Record<string, string | number>) =>
    intl.formatMessage({ id: 'routes.lb.preview.' + key }, values);
  const [preset, setPreset] = useState('text');
  const [sample, setSample] = useState(presets.text);
  const [unavailable, setUnavailable] = useState(false);
  const change = (patch: Partial<RequestSample>) => {
    setPreset('custom');
    setSample({ ...sample, ...patch });
  };
  const { matched, index, ready } = tryRequest(rules, sample, unavailable);
  const isLast = index === rules.length - 1;
  const destination = ready
    .map((m) => m.label + (weighted ? '  ' + targetShare(m, ready) : ''))
    .join('  ·  ');
  const fallback = backup
    ? backup.label +
      (backup.ready === false
        ? ' · ' + intl.formatMessage({ id: 'routes.observe.unready' })
        : '')
    : t('noBackup');
  const result = matched?.members.length
    ? ready.length
      ? destination
      : t('toBackup', { target: fallback })
    : intl.formatMessage({ id: 'routes.lb.ruleEditor.needTarget' });
  return (
    <Modal
      open
      width={720}
      title={t('title')}
      onCancel={close}
      footer={
        <Button type="primary" onClick={close}>
          {intl.formatMessage({ id: 'common.button.close' })}
        </Button>
      }
    >
      <Flex vertical gap={16} style={{ paddingBlock: 8 }}>
        <Typography.Text type="secondary">{t('scope')}</Typography.Text>
        <Radio.Group
          size="middle"
          value={preset}
          optionType="button"
          options={[...Object.keys(presets), 'custom'].map((value) => ({
            value,
            label: t(value)
          }))}
          onChange={(e) => {
            const name = e.target.value;
            setPreset(name);
            if (presets[name]) setSample(presets[name]);
          }}
        />
        <Row gutter={[12, 12]} align="bottom">
          <Col xs={24} sm={8}>
            <Flex vertical gap={4}>
              {intl.formatMessage({ id: 'routes.lb.groups.image' })}
              <Select
                aria-label={intl.formatMessage({
                  id: 'routes.lb.groups.image'
                })}
                value={
                  sample.hasImage == null
                    ? 'unknown'
                    : sample.hasImage
                      ? 'yes'
                      : 'no'
                }
                options={['yes', 'no', 'unknown'].map((value) => ({
                  value,
                  label:
                    value === 'unknown'
                      ? t('unknown')
                      : intl.formatMessage({
                          id: 'routes.lb.groups.image.' + value
                        })
                }))}
                onChange={(v) =>
                  change({
                    hasImage: v === 'unknown' ? undefined : v === 'yes'
                  })
                }
              />
            </Flex>
          </Col>
          {(['tokens', 'bytes'] as const).map((name) => (
            <Col key={name} xs={24} sm={8}>
              <Flex vertical gap={4}>
                {intl.formatMessage({ id: 'routes.lb.ruleEditor.' + name })}
                <InputNumber
                  aria-label={intl.formatMessage({
                    id: 'routes.lb.ruleEditor.' + name
                  })}
                  style={{
                    width: '100%',
                    height: 'var(--ant-control-height-lg)',
                    fontSize: 'var(--ant-font-size)'
                  }}
                  min={0}
                  max={Number.MAX_SAFE_INTEGER}
                  precision={0}
                  placeholder={t('unknown')}
                  value={sample[name] ?? null}
                  onChange={(value) => change({ [name]: value ?? undefined })}
                />
              </Flex>
            </Col>
          ))}
        </Row>
        <Flex vertical gap={8}>
          {sample.headers.map((header, i) => (
            <Flex key={i} gap="small" align="center">
              {(['name', 'value'] as const).map((field) => (
                <Input
                  key={field}
                  style={{ flex: 1, minWidth: 0 }}
                  value={header[field]}
                  placeholder={intl.formatMessage({
                    id:
                      field === 'name'
                        ? 'routes.lb.groups.header.namePlaceholder'
                        : 'routes.lb.groups.header.valuePlaceholder'
                  })}
                  onChange={(event) =>
                    change({
                      headers: sample.headers.map((h, j) =>
                        j === i ? { ...h, [field]: event.target.value } : h
                      )
                    })
                  }
                />
              ))}
              <Button
                type="text"
                size="small"
                style={{ flexShrink: 0 }}
                icon={<DeleteOutlined />}
                aria-label={intl.formatMessage({
                  id: 'routes.lb.groups.header.remove'
                })}
                onClick={() =>
                  change({ headers: sample.headers.filter((_, j) => j !== i) })
                }
              />
            </Flex>
          ))}
          <Button
            size="small"
            style={{ alignSelf: 'start' }}
            type="link"
            icon={<PlusOutlined />}
            onClick={() =>
              change({ headers: [...sample.headers, { name: '', value: '' }] })
            }
          >
            {intl.formatMessage({ id: 'routes.lb.groups.header.add' })}
          </Button>
        </Flex>
        <Checkbox
          checked={unavailable}
          onChange={(e) => setUnavailable(e.target.checked)}
        >
          {t('unavailable')}
        </Checkbox>
        <Flex
          vertical
          gap={8}
          style={{
            background: 'var(--ant-color-fill-alter)',
            padding: 16,
            borderRadius: 8,
            overflowWrap: 'anywhere'
          }}
          aria-live="polite"
        >
          <Typography.Text type="secondary">
            {isLast
              ? t(rules.length === 1 ? 'all' : 'others')
              : t('hit', { n: index + 1 }) +
                ' · ' +
                conditionText(matched.group, intl)}
          </Typography.Text>
          <Typography.Text strong type={!ready.length ? 'warning' : undefined}>
            {result}
          </Typography.Text>
          {!ready.length && matched.members.length > 0 && (
            <Typography.Text type="secondary">{t('noRetry')}</Typography.Text>
          )}
          {ready.length > 0 && (
            <>
              <Typography.Text type="secondary">
                {weighted
                  ? t('weightHint')
                  : t('policyHint', { policy: policyLabel })}
              </Typography.Text>
              <Typography.Text type="secondary">
                {backup
                  ? t('errors', {
                      codes: fallbackCodeLabel(intl.locale, backup.codes),
                      target: fallback
                    })
                  : fallback}
              </Typography.Text>
            </>
          )}
        </Flex>
      </Flex>
    </Modal>
  );
}
