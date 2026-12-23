import { CardRadioGroup } from '@gpustack/core-ui';
import { useIntl } from '@umijs/max';
import { Checkbox, Col, Flex, Form, Row, Typography } from 'antd';
import { createStyles } from 'antd-style';
import { useState } from 'react';
import DecisionServiceFields from '../components/lb-policy/decision-service-fields';
import PolicyPluginSection from '../components/lb-policy/policy-plugin-section';
import SessionAffinityFields from '../components/lb-policy/session-affinity-fields';
import { LB_FORM_MODE, LB_POLICY_PLUGINS } from '../config';
import type { FormData } from '../config/types';

const useStyles = createStyles(({ css }) => ({
  modes: css`
    [role='radio']:focus-visible {
      outline: 2px solid var(--ant-color-primary);
      outline-offset: 2px;
    }
  `,
  hint: css`
    color: var(--ant-color-text-secondary);
    font-size: var(--ant-font-size-sm);
    flex: 1;
  `,
  checkbox: css`
    color: var(--ant-color-text-secondary);
    font-size: var(--ant-font-size-sm);
    margin-inline-start: auto;
  `
}));

const plugins = Object.keys(
  LB_POLICY_PLUGINS
) as (keyof typeof LB_POLICY_PLUGINS)[];

export function ModeSummary() {
  const intl = useIntl();
  const mode = Form.useWatch(
    'lb_policy_mode',
    Form.useFormInstance<FormData>()
  );
  return (
    <Typography.Text type="secondary" style={{ fontWeight: 400 }}>
      ·{' '}
      {intl.formatMessage({
        id:
          mode === LB_FORM_MODE.policy
            ? 'routes.lb.form.mode.policy'
            : 'routes.lb.form.mode.weighted'
      })}
    </Typography.Text>
  );
}

// Both modes use the same matching rules. The route decides how to pick
// among the remaining candidates only after matching the request.
const LbPolicySection = ({
  onModeChange,
  getTargetModelNames
}: {
  onModeChange: (mode: string) => void;
  getTargetModelNames: () => string[];
}) => {
  const intl = useIntl();
  const { styles } = useStyles();
  const form = Form.useFormInstance<FormData>();
  const mode = Form.useWatch('lb_policy_mode', form) ?? LB_FORM_MODE.weighted;
  const isPolicy = mode === LB_FORM_MODE.policy;
  const active = Form.useWatch(
    (values: FormData) =>
      plugins.some((name) => values.plugins?.[name]?.enabled),
    { form, preserve: true }
  );
  const [showWeight, setShowWeight] = useState(false);
  const title = intl.formatMessage({ id: 'routes.lb.routeBy' });
  const hint = !active
    ? 'routes.lb.routeBy.rr.tips'
    : showWeight
      ? 'routes.lb.showWeight.tips'
      : null;
  const options = [
    {
      label: intl.formatMessage({ id: 'routes.lb.form.mode.weighted' }),
      value: LB_FORM_MODE.weighted,
      description: intl.formatMessage({
        id: 'routes.lb.form.mode.weighted.tips'
      })
    },
    {
      label: intl.formatMessage({ id: 'routes.lb.form.mode.policy' }),
      value: LB_FORM_MODE.policy,
      description: intl.formatMessage({ id: 'routes.lb.form.mode.policy.tips' })
    }
  ];

  return (
    <Flex vertical gap="var(--ant-margin-xs)" data-field="lb_policy_mode">
      <Form.Item name="lb_policy_mode" hidden noStyle>
        <input />
      </Form.Item>
      <div
        role="group"
        aria-label={title}
        className={styles.modes}
        onKeyDown={(event) => {
          if (
            !['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(
              event.key
            )
          )
            return;
          event.preventDefault();
          const next = isPolicy ? 0 : 1;
          onModeChange(options[next].value);
          event.currentTarget
            .querySelectorAll<HTMLElement>('[role="radio"]')
            [next]?.focus();
        }}
      >
        <CardRadioGroup
          ghost
          columns={2}
          options={options}
          value={mode}
          onChange={onModeChange}
          styles={{ title: { fontSize: 'var(--font-size-base)' } }}
        />
      </div>
      {isPolicy && (
        <Flex align="center" gap="small" wrap>
          <span className={styles.hint} aria-live="polite">
            {hint && intl.formatMessage({ id: hint })}
          </span>
          <Checkbox
            className={styles.checkbox}
            checked={showWeight}
            onChange={(e) => setShowWeight(e.target.checked)}
          >
            {intl.formatMessage({ id: 'routes.lb.showWeight' })}
          </Checkbox>
        </Flex>
      )}
      {isPolicy && (
        <Row gutter={[12, 12]}>
          <Col xs={24} md={8}>
            <SessionAffinityFields showWeight={showWeight} />
          </Col>
          <Col xs={24} md={8}>
            <PolicyPluginSection plugin="least-load" showWeight={showWeight} />
          </Col>
          <Col xs={24} md={8}>
            <DecisionServiceFields
              getTargetModelNames={getTargetModelNames}
              showWeight={showWeight}
            />
          </Col>
        </Row>
      )}
    </Flex>
  );
};

export default LbPolicySection;
